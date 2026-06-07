import { HttpService } from '@nestjs/axios';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import * as cheerio from 'cheerio';
import * as iconv from 'iconv-lite';
import { firstValueFrom } from 'rxjs';
import {
  STOCK_MARKET_URLS,
  StockInfo,
  StockMarketCode,
} from './stock-market';

@Injectable()
export class StocksService {
  private readonly cache = new Map<
    StockMarketCode,
    { expiresAt: number; stocks: StockInfo[] }
  >();

  constructor(private readonly httpService: HttpService) {}

  async findBySymbol(
    marketCode: StockMarketCode,
    symbol: string,
  ): Promise<StockInfo[]> {
    const normalizedSymbol = symbol.trim();

    if (!/^\d{4,6}$/.test(normalizedSymbol)) {
      return [];
    }

    const stocks = await this.getStocks(marketCode);
    return stocks.filter((stock) => stock.symbol === normalizedSymbol);
  }

  private async getStocks(marketCode: StockMarketCode): Promise<StockInfo[]> {
    const cached = this.cache.get(marketCode);
    const now = Date.now();

    if (cached && cached.expiresAt > now) {
      return cached.stocks;
    }

    const stocks = await this.fetchStocks(marketCode);
    this.cache.set(marketCode, {
      expiresAt: now + 1000 * 60 * 60,
      stocks,
    });

    return stocks;
  }

  private async fetchStocks(marketCode: StockMarketCode): Promise<StockInfo[]> {
    const url = STOCK_MARKET_URLS[marketCode];

    try {
      const response = await firstValueFrom(
        this.httpService.get<ArrayBuffer>(url, {
          headers: {
            'User-Agent': 'stock-scraper/0.0.1',
          },
          responseType: 'arraybuffer',
        }),
      );

      const html = iconv.decode(Buffer.from(response.data), 'big5');
      return this.parseStockTable(html);
    } catch (error) {
      throw new ServiceUnavailableException(
        `Unable to fetch ${marketCode} stock list`,
        { cause: error },
      );
    }
  }

  private parseStockTable(html: string): StockInfo[] {
    const $ = cheerio.load(html);
    const stocks: StockInfo[] = [];

    $('tr').each((_, row) => {
      const columns = $(row)
        .find('td')
        .map((__, cell) => this.cleanText($(cell).text()))
        .get();
      const stock = this.parseStockRow(columns);

      if (stock) {
        stocks.push(stock);
      }
    });

    return stocks;
  }

  private parseStockRow(columns: string[]): StockInfo | null {
    if (columns.length < 5) {
      return null;
    }

    return (
      this.parseCurrentFormatStockRow(columns) ??
      this.parseLegacyFormatStockRow(columns)
    );
  }

  private parseCurrentFormatStockRow(columns: string[]): StockInfo | null {
    if (columns.length < 7 || !/^\d{4,6}$/.test(columns[2])) {
      return null;
    }

    return {
      symbol: columns[2],
      name: columns[3],
      market: columns[4],
      industry: columns[6],
    };
  }

  private parseLegacyFormatStockRow(columns: string[]): StockInfo | null {
    const match = columns[0].match(/^(\d{4,6})\s+(.+)$/);

    if (!match) {
      return null;
    }

    return {
      symbol: match[1],
      name: match[2].trim(),
      market: columns[3],
      industry: columns[4],
    };
  }

  private cleanText(value: string): string {
    return value
      .replace(/\u00a0/g, ' ')
      .replace(/\u3000/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
