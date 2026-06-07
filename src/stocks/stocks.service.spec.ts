import { HttpService } from '@nestjs/axios';
import { StocksService } from './stocks.service';

describe('StocksService', () => {
  let service: StocksService;

  beforeEach(() => {
    service = new StocksService({} as HttpService);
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
});
