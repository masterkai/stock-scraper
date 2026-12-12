import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { TpexMarketBreadthResponse } from './tpex-market-breadth';
import { TpexInstitutionalTradesResponse } from './tpex-institutional-trades';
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
      tradeVolume: 848673,
      tradeValue: 186850043,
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

  it('fetches and parses TPEX market breadth', async () => {
    const response: TpexMarketBreadthResponse = {
      tables: [
        {
          title: '上櫃股票當日彙總資訊',
          date: '115/12/10',
          fields: [],
          data: [
            [
              '900',
              '848,188',
              '8,701,732',
              '146,394',
              '687,055',
              '310.27',
              '8.14',
              '637',
              '34',
              '164',
              '0',
              '74',
              '25',
            ],
          ],
        },
      ],
      date: '20261210',
      flagField: '張數',
      stat: 'ok',
    };
    get.mockReturnValue(of({ data: response }));

    await expect(
      service.fetchMarketBreadth({ date: '2026-12-10' }),
    ).resolves.toEqual({
      date: '2026-12-10',
      up: 637,
      limitUp: 34,
      down: 164,
      limitDown: 0,
      unchanged: 74,
      unmatched: 25,
    });
    expect(get).toHaveBeenCalledWith(
      'https://www.tpex.org.tw/www/zh-tw/afterTrading/highlight?date=2026%2F12%2F10&id=&response=json',
    );
  });

  it('returns null when TPEX market breadth is unavailable', async () => {
    get.mockReturnValue(
      of({
        data: {
          tables: [],
          date: '20261210',
          flagField: '張數',
          stat: 'ok',
        },
      }),
    );

    await expect(
      service.fetchMarketBreadth({ date: '2026-12-10' }),
    ).resolves.toBeNull();
  });

  it('fetches and parses TPEX institutional trades', async () => {
    const response: TpexInstitutionalTradesResponse = {
      tables: [
        {
          title: '三大法人買賣金額彙總表',
          subtitle: '115年12月11日上櫃股票三大法人日彙總交易資訊',
          date: '115/12/11',
          fields: ['單位名稱', '買進金額(元)', '賣出金額(元)', '買賣超(元)'],
          data: [
            ['外資及陸資合計', '25,779,783,687', '26,024,907,433', '-245,123,746'],
            ['　外資及陸資(不含自營商)', '25,779,783,687', '26,024,907,433', '-245,123,746'],
            ['　外資自營商', '0', '0', '0'],
            ['投信', '2,732,416,500', '2,129,850,296', '602,566,204'],
            ['自營商合計', '1,175,962,653', '2,510,156,597', '-1,334,193,944'],
            ['　自營商(自行買賣)', '355,939,383', '828,396,751', '-472,457,368'],
            ['　自營商(避險)', '820,023,270', '1,681,759,846', '-861,736,576'],
            ['三大法人合計*', '29,688,162,840', '30,664,914,326', '-976,751,486'],
          ],
          notes: [],
          totalCount: [],
          summary: [],
          prod: '1',
          note: '',
        },
      ],
      template: '/template/insti/summary',
      date: '20261211',
      stat: 'ok',
    };
    get.mockReturnValue(of({ data: response }));

    await expect(
      service.fetchInstInvestorsTrades({ date: '2026-12-11' }),
    ).resolves.toEqual({
      date: '2026-12-11',
      finiNetBuySell: -245123746,
      sitcNetBuySell: 602566204,
      dealersNetBuySell: -1334193944,
    });
    expect(get).toHaveBeenCalledWith(
      'https://www.tpex.org.tw/www/zh-tw/insti/summary?type=Daily&prod=1&date=2026%2F12%2F11&id=&response=json',
    );
  });
});
