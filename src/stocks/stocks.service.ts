import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as cheerio from 'cheerio';
import * as iconv from 'iconv-lite';
import { DateTime } from 'luxon';
import { firstValueFrom } from 'rxjs';
import numeral = require('numeral');
import {
  MarketBreadth,
  TwseMarketBreadthResponse,
} from './market-breadth';
import {
  MarketTrade,
  TwseMarketTradeRow,
  TwseMarketTradesResponse,
} from './market-trade';
import {
  InstitutionalTrades,
  TwseInstitutionalTradesResponse,
} from './institutional-trades';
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

  async fetchMarketTrades(options?: {
    date?: string;
  }): Promise<MarketTrade | null> {
    const date =
      options?.date ??
      DateTime.now().setZone('Asia/Taipei').toFormat('yyyy-MM-dd');
    const requestedDate = DateTime.fromFormat(date, 'yyyy-MM-dd');

    if (!requestedDate.isValid || requestedDate.toFormat('yyyy-MM-dd') !== date) {
      throw new BadRequestException('date must use the YYYY-MM-DD format');
    }

    const query = new URLSearchParams({
      date: requestedDate.toFormat('yyyyMMdd'),
      response: 'json',
    });
    const url = `https://www.twse.com.tw/rwd/zh/afterTrading/FMTQIK?${query.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<TwseMarketTradesResponse>(url),
      );

      if (response.data.stat !== 'OK' || !Array.isArray(response.data.data)) {
        return null;
      }

      return (
        response.data.data
          .map((row) => this.parseMarketTradeRow(row))
          .find((trade) => trade.date === date) ?? null
      );
    } catch (error) {
      this.throwServiceUnavailable('Unable to fetch TWSE market trades', error);
    }
  }

  private parseMarketTradeRow(row: TwseMarketTradeRow): MarketTrade {
    const [rocYear, month, day] = row[0].split('/');

    return {
      date: `${Number(rocYear) + 1911}-${month}-${day}`,
      tradeVolume: this.parseMarketNumber(row[1]),
      tradeValue: this.parseMarketNumber(row[2]),
      transaction: this.parseMarketNumber(row[3]),
      price: this.parseMarketNumber(row[4]),
      change: this.parseMarketNumber(row[5]),
    };
  }

  private parseMarketNumber(value: string): number {
    const parsedValue = Number(value.replace(/,/g, ''));

    if (!Number.isFinite(parsedValue)) {
      throw new ServiceUnavailableException(
        'TWSE returned invalid market trade data',
      );
    }

    return parsedValue;
  }

  async fetchMarketBreadth(options?: {
    date?: string;
  }): Promise<MarketBreadth | null> {
    const date =
      options?.date ??
      DateTime.now().setZone('Asia/Taipei').toFormat('yyyy-MM-dd');
    const requestedDate = DateTime.fromFormat(date, 'yyyy-MM-dd');

    if (!requestedDate.isValid || requestedDate.toFormat('yyyy-MM-dd') !== date) {
      throw new BadRequestException('date must use the YYYY-MM-DD format');
    }

    const query = new URLSearchParams({
      date: requestedDate.toFormat('yyyyMMdd'),
      response: 'json',
    });
    const url = `https://www.twse.com.tw/rwd/zh/afterTrading/MI_INDEX?${query.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<TwseMarketBreadthResponse>(url),
      );

      if (
        response.data.stat !== 'OK' ||
        !Array.isArray(response.data.tables)
      ) {
        return null;
      }

      const table = response.data.tables.find(
        ({ title }) => title === '漲跌證券數合計',
      );
      const rows = table?.data;

      if (!rows) {
        return null;
      }

      const up = rows.find(([label]) => label.startsWith('上漲'));
      const down = rows.find(([label]) => label.startsWith('下跌'));
      const unchanged = rows.find(([label]) => label === '持平');
      const unmatched = rows.find(([label]) => label === '未成交');
      const notApplicable = rows.find(([label]) => label === '無比價');

      if (!up || !down || !unchanged || !unmatched || !notApplicable) {
        return null;
      }

      const upCounts = this.parseMarketBreadthCount(up[2]);
      const downCounts = this.parseMarketBreadthCount(down[2]);

      return {
        date,
        up: upCounts.total,
        limitUp: upCounts.limit,
        down: downCounts.total,
        limitDown: downCounts.limit,
        unchanged: this.parseMarketBreadthNumber(unchanged[2]),
        unmatched:
          this.parseMarketBreadthNumber(unmatched[2]) +
          this.parseMarketBreadthNumber(notApplicable[2]),
      };
    } catch (error) {
      this.throwServiceUnavailable(
        'Unable to fetch TWSE market breadth',
        error,
      );
    }
  }

  private parseMarketBreadthCount(value: string): {
    total: number;
    limit: number;
  } {
    const match = value.trim().match(/^([\d,]+)(?:\(([\d,]+)\))?$/);

    if (!match) {
      throw new ServiceUnavailableException(
        'TWSE returned invalid market breadth data',
      );
    }

    return {
      total: this.parseMarketBreadthNumber(match[1]),
      limit: match[2] ? this.parseMarketBreadthNumber(match[2]) : 0,
    };
  }

  private parseMarketBreadthNumber(value: string): number {
    const parsedValue = Number(value.replace(/,/g, ''));

    if (!Number.isFinite(parsedValue)) {
      throw new ServiceUnavailableException(
        'TWSE returned invalid market breadth data',
      );
    }

    return parsedValue;
  }

  private throwServiceUnavailable(message: string, error: unknown): never {
    if (error instanceof ServiceUnavailableException) {
      throw error;
    }

    throw new ServiceUnavailableException(message, { cause: error });
  }

	async fetchInstInvestorsTrades(
		options?: { date?: string },
	): Promise<InstitutionalTrades | null> {
		const date = options?.date ?? DateTime.local().toISODate();
		const query = new URLSearchParams({
			dayDate: DateTime.fromISO(date).toFormat('yyyyMMdd'),
			type: 'day',
			response: 'json',
		});
		const url = `https://www.twse.com.tw/rwd/zh/fund/BFI82U?${query}`;

		const response = await firstValueFrom(
			this.httpService.get<TwseInstitutionalTradesResponse>(url),
		);
		const json = (response.data.stat === 'OK') && response.data;
		if (!json) return null;

		const data = json.data
			.map((row) => row.slice(1))
			.flat()
			.map((value) => this.parseInstitutionalTradeNumber(value));

		return {
			date,
			finiNetBuySell: data[11] + data[14],
			sitcNetBuySell: data[8],
			dealersNetBuySell: data[2] + data[5],
		};
	}

	private parseInstitutionalTradeNumber(value: string): number {
		const parsedValue = numeral(value).value();

		if (parsedValue === null || !Number.isFinite(parsedValue)) {
			throw new ServiceUnavailableException(
				'TWSE returned invalid institutional trade data',
			);
		}

		return parsedValue;
	}
}
