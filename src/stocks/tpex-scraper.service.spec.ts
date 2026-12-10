import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { TpexMarketTradesResponse } from './tpex-market-trade';
import { TpexScraperService } from './tpex-scraper.service';

describe('TpexScraperService', () => {
  let service: TpexScraperService;
  let get: jest.Mock;

  beforeEach(() => {
    get = jest.fn();
    service = new TpexScraperService({ get } as unknown as HttpService);
  });

  it('fetches and parses market trades for the requested date', async () => {
    const response: TpexMarketTradesResponse = {
      tables: [
        {
          title: '日成交量值指數',
          date: '20261201',
          data: [
            [
              '115/12/01',
              '848,673',
              '186,850,043',
              '785,490',
              317.46,
              14.37,
            ],
          ],
          fields: [
            '日期',
            '成交張數',
            '金額（仟元）',
            '筆數',
            '櫃買指數',
            '漲/跌',
          ],
          notes: [],
          totalCount: 1,
          summary: [],
        },
      ],
      date: '20261201',
      flagField: '成交張數',
      stat: 'ok',
    };
    get.mockReturnValue(of({ data: response }));

    await expect(
      service.fetchMarketTrades({ date: '2026-12-01' }),
    ).resolves.toEqual({
      date: '2026-12-01',
      tradeVolumeLots: 848673,
      tradeValueThousands: 186850043,
      transaction: 785490,
      price: 317.46,
      change: 14.37,
    });
    expect(get).toHaveBeenCalledWith(
      'https://www.tpex.org.tw/www/zh-tw/afterTrading/tradingIndex?date=2026%2F12%2F01&id=&response=json',
    );
  });

  it('returns null when no market trade exists for the requested date', async () => {
    get.mockReturnValue(
      of({
        data: {
          stat: 'ok',
          tables: [],
        },
      }),
    );

    await expect(
      service.fetchMarketTrades({ date: '2026-12-06' }),
    ).resolves.toBeNull();
  });

  it('rejects an invalid date before making a request', async () => {
    await expect(
      service.fetchMarketTrades({ date: '2026/12/01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(get).not.toHaveBeenCalled();
  });

  it('wraps upstream request errors as service unavailable', async () => {
    get.mockReturnValue(throwError(() => new Error('network error')));

    await expect(
      service.fetchMarketTrades({ date: '2026-12-01' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
