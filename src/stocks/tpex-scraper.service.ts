import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DateTime } from 'luxon';
import numeral = require('numeral');
import { firstValueFrom } from 'rxjs';
import { MarketBreadth } from './market-breadth';
import { InstitutionalTrades } from './institutional-trades';
import { TpexMarketBreadthResponse } from './tpex-market-breadth';
import {
  TpexInstitutionalTradesResponse,
  TpexInstitutionalTradeRow,
} from './tpex-institutional-trades';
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
      tradeVolume: this.parseMarketNumber(row[1]),
      tradeValue: this.parseMarketNumber(row[2]),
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
      date: requestedDate.toFormat('yyyy/MM/dd'),
      id: '',
      response: 'json',
    });
    const url = `https://www.tpex.org.tw/www/zh-tw/afterTrading/highlight?${query.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<TpexMarketBreadthResponse>(url),
      );

      if (
        response.data.stat.toLowerCase() !== 'ok' ||
        !Array.isArray(response.data.tables)
      ) {
        return null;
      }

      const table = response.data.tables.find(
        ({ title }) => title === '上櫃股票當日彙總資訊',
      );
      const row = table?.data[0];

      if (!row) {
        return null;
      }

      return {
        date,
        up: this.parseMarketBreadthNumber(row[7]),
        limitUp: this.parseMarketBreadthNumber(row[8]),
        down: this.parseMarketBreadthNumber(row[9]),
        limitDown: this.parseMarketBreadthNumber(row[10]),
        unchanged: this.parseMarketBreadthNumber(row[11]),
        unmatched: this.parseMarketBreadthNumber(row[12]),
      };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      throw new ServiceUnavailableException(
        'Unable to fetch TPEX market breadth',
        { cause: error },
      );
    }
  }

  private parseMarketBreadthNumber(value: string | number): number {
    const parsedValue = numeral(value).value();

    if (parsedValue === null) {
      throw new ServiceUnavailableException(
        'TPEX returned invalid market breadth data',
      );
    }

    return parsedValue;
  }

	async fetchInstInvestorsTrades(options?: {
		date?: string;
	}): Promise<InstitutionalTrades | null> {
		const date =
			options?.date ??
			DateTime.now().setZone('Asia/Taipei').toFormat('yyyy-MM-dd');
		const requestedDate = DateTime.fromFormat(date, 'yyyy-MM-dd');

		if (!requestedDate.isValid || requestedDate.toFormat('yyyy-MM-dd') !== date) {
			throw new BadRequestException('date must use the YYYY-MM-DD format');
		}

		const query = new URLSearchParams({
			type: 'Daily',
			prod: '1',
			date: requestedDate.toFormat('yyyy/MM/dd'),
			id: '',
			response: 'json',
		});
		const url = `https://www.tpex.org.tw/www/zh-tw/insti/summary?${query.toString()}`;

		try {
			const response = await firstValueFrom(
				this.httpService.get<TpexInstitutionalTradesResponse>(url),
			);

			if (response.data.stat.toLowerCase() !== 'ok') {
				return null;
			}

			const table = response.data.tables.find(
				({ title }) => title === '三大法人買賣金額彙總表',
			);
			const foreign = table?.data.find(
				([unit]) => unit.trim() === '外資及陸資合計',
			);
			const investmentTrust = table?.data.find(
				([unit]) => unit.trim() === '投信',
			);
			const dealers = table?.data.find(
				([unit]) => unit.trim() === '自營商合計',
			);

			if (!foreign || !investmentTrust || !dealers) {
				return null;
			}

			return {
				date,
				finiNetBuySell: this.parseInstitutionalTradeNumber(foreign),
				sitcNetBuySell: this.parseInstitutionalTradeNumber(investmentTrust),
				dealersNetBuySell: this.parseInstitutionalTradeNumber(dealers),
			};
		} catch (error) {
			if (error instanceof ServiceUnavailableException) {
				throw error;
			}

			throw new ServiceUnavailableException(
				'Unable to fetch TPEX institutional trades',
				{ cause: error },
			);
		}
	}

	private parseInstitutionalTradeNumber(
		row: TpexInstitutionalTradeRow,
	): number {
		const parsedValue = numeral(row[3]).value();

		if (parsedValue === null || !Number.isFinite(parsedValue)) {
			throw new ServiceUnavailableException(
				'TPEX returned invalid institutional trade data',
			);
		}

		return parsedValue;
	}
}
