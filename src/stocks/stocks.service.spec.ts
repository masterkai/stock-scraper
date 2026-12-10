import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { TwseMarketBreadthResponse } from './market-breadth';
import { TwseMarketTradesResponse } from './market-trade';
import { StocksService } from './stocks.service';

describe('StocksService', () => {
  let service: StocksService;
  let get: jest.Mock;

  beforeEach(() => {
    get = jest.fn();
    service = new StocksService({ get } as unknown as HttpService);
  });

  it('returns an empty array for invalid symbols', async () => {
    await expect(service.findBySymbol('TSE', 'abc')).resolves.toEqual([]);
  });

  it('parses current TWSE stock table rows', () => {
    const html = `
      <table>
        <tr>
          <td>1</td>
          <td>TW0001101004</td>
          <td>1101</td>
          <td>\u53f0\u6ce5</td>
          <td>\u4e0a\u5e02</td>
          <td>\u80a1\u7968</td>
          <td>\u6c34\u6ce5\u5de5\u696d</td>
          <td>1962/02/09</td>
        </tr>
      </table>
    `;

    const result = service['parseStockTable'](html);

    expect(result).toEqual([
      {
        symbol: '1101',
        name: '\u53f0\u6ce5',
        market: '\u4e0a\u5e02',
        industry: '\u6c34\u6ce5\u5de5\u696d',
      },
    ]);
  });

  it('parses legacy TWSE stock table rows', () => {
    const html = `
      <table>
        <tr>
          <td>1101\u3000\u53f0\u6ce5</td>
          <td>TW0001101004</td>
          <td>1962/02/09</td>
          <td>\u4e0a\u5e02</td>
          <td>\u6c34\u6ce5\u5de5\u696d</td>
        </tr>
      </table>
    `;

    const result = service['parseStockTable'](html);

    expect(result).toEqual([
      {
        symbol: '1101',
        name: '\u53f0\u6ce5',
        market: '\u4e0a\u5e02',
        industry: '\u6c34\u6ce5\u5de5\u696d',
      },
    ]);
  });

  it('fetches and parses market trades for the requested date', async () => {
    const response: TwseMarketTradesResponse = {
      stat: 'OK',
      date: '20261209',
      title: '115年12月市場成交資訊',
      hints: '單位：元、股',
      fields: [
        '日期',
        '成交股數',
        '成交金額',
        '成交筆數',
        '發行量加權股價指數',
        '漲跌點數',
      ],
      data: [
        [
          '115/12/09',
          '7,971,122,218',
          '566,731,023,392',
          '3,216,165',
          '38,633.29',
          '-343.52',
        ],
      ],
      notes: [],
    };
    get.mockReturnValue(of({ data: response }));

    await expect(
      service.fetchMarketTrades({ date: '2026-12-09' }),
    ).resolves.toEqual({
      date: '2026-12-09',
      tradeVolume: 7971122218,
      tradeValue: 566731023392,
      transaction: 3216165,
      price: 38633.29,
      change: -343.52,
    });
    expect(get).toHaveBeenCalledWith(
      'https://www.twse.com.tw/rwd/zh/afterTrading/FMTQIK?date=20261209&response=json',
    );
  });

  it('returns null when no market trade exists for the requested date', async () => {
    get.mockReturnValue(
      of({
        data: {
          stat: 'OK',
          data: [],
        },
      }),
    );

    await expect(
      service.fetchMarketTrades({ date: '2026-12-06' }),
    ).resolves.toBeNull();
  });

  it('rejects an invalid market trade date before making a request', async () => {
    await expect(
      service.fetchMarketTrades({ date: '2026/12/09' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(get).not.toHaveBeenCalled();
  });

  it('fetches and parses TWSE market breadth', async () => {
    const response: TwseMarketBreadthResponse = {
      tables: [
        {},
        {
          title: '漲跌證券數合計',
          fields: ['類型', '整體市場', '股票'],
          data: [
            ['上漲(漲停)', '7,540(72)', '853(22)'],
            ['下跌(跌停)', '2,518(111)', '145(0)'],
            ['持平', '774', '74'],
            ['未成交', '28,390', '5'],
            ['無比價', '3,492', '8'],
          ],
        },
      ],
      type: 'MS',
      stat: 'OK',
      date: '20261210',
    };
    get.mockReturnValue(of({ data: response }));

    await expect(
      service.fetchMarketBreadth({ date: '2026-12-10' }),
    ).resolves.toEqual({
      date: '2026-12-10',
      up: 853,
      limitUp: 22,
      down: 145,
      limitDown: 0,
      unchanged: 74,
      unmatched: 13,
    });
    expect(get).toHaveBeenCalledWith(
      'https://www.twse.com.tw/rwd/zh/afterTrading/MI_INDEX?date=20261210&response=json',
    );
  });

  it('returns null when TWSE market breadth is unavailable', async () => {
    get.mockReturnValue(
      of({
        data: {
          tables: [],
          type: 'MS',
          stat: 'OK',
          date: '20261210',
        },
      }),
    );

    await expect(service.fetchMarketBreadth()).resolves.toBeNull();
  });

  it('wraps TWSE market breadth request errors as service unavailable', async () => {
    get.mockReturnValue(throwError(() => new Error('network error')));

    await expect(service.fetchMarketBreadth()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('returns null when TWSE market breadth tables are malformed', async () => {
    get.mockReturnValue(
      of({
        data: {
          tables: null,
          type: 'MS',
          stat: 'OK',
          date: '20261210',
        },
      }),
    );

    await expect(service.fetchMarketBreadth()).resolves.toBeNull();
  });
});
