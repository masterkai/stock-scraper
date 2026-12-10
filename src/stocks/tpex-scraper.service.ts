import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DateTime } from 'luxon';
import { firstValueFrom } from 'rxjs';
import {
  TpexMarketTrade,
  TpexMarketTradeRow,
  TpexMarketTradesResponse,
} from './tpex-market-trade';

@Injectable()
export class TpexScraperService {
  constructor(private readonly httpService: HttpService) {}

  async fetchMarketTrades(options?: {
    date?: string;
  }): Promise<TpexMarketTrade | null> {
    const date =
      options?.date ??
      DateTime.now().setZone('Asia/Taipei').toFormat('yyyy-MM-dd');
    const requestedDate = DateTime.fromFormat(date, 'yyyy-MM-dd');

    if (!requestedDate.isValid || requestedDate.toFormat('yyyy-MM-dd') !== date) {
      throw new BadRequestException('date must use the YYYY-MM-DD format');
    }

    const query = new URLSearchParams({
      date: requestedDate.toFormat('yyyy/MM/dd'),
      id: '',
      response: 'json',
    });
    const url = `https://www.tpex.org.tw/www/zh-tw/afterTrading/tradingIndex?${query.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<TpexMarketTradesResponse>(url),
      );

      if (response.data.stat.toLowerCase() !== 'ok') {
        return null;
      }

      const table = response.data.tables.find(
        ({ title }) => title === '日成交量值指數',
      );
      const row = table?.data.find(
        (item) => this.toGregorianDate(item[0]) === date,
      );

      return row ? this.parseMarketTradeRow(row) : null;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      throw new ServiceUnavailableException(
        'Unable to fetch TPEX market trades',
        { cause: error },
      );
    }
  }

  private parseMarketTradeRow(row: TpexMarketTradeRow): TpexMarketTrade {
    return {
      date: this.toGregorianDate(row[0]),
      tradeVolumeLots: this.parseMarketNumber(row[1]),
      tradeValueThousands: this.parseMarketNumber(row[2]),
      transaction: this.parseMarketNumber(row[3]),
      price: this.parseMarketNumber(row[4]),
      change: this.parseMarketNumber(row[5]),
    };
  }

  private toGregorianDate(value: string): string {
    const [rocYear, month, day] = value.split('/');

    return `${Number(rocYear) + 1911}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  private parseMarketNumber(value: string | number): number {
    const parsedValue =
      typeof value === 'number' ? value : Number(value.replace(/,/g, ''));

    if (!Number.isFinite(parsedValue)) {
      throw new ServiceUnavailableException(
        'TPEX returned invalid market trade data',
      );
    }

    return parsedValue;
  }
}
