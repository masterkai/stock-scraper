import { StocksController } from './stocks.controller';
import { StocksService } from './stocks.service';
import { TpexScraperService } from './tpex-scraper.service';

describe('StocksController', () => {
  it('forwards the requested date to the TPEX scraper', async () => {
    const fetchMarketTrades = jest.fn().mockResolvedValue(null);
    const controller = new StocksController(
      {} as StocksService,
      { fetchMarketTrades } as unknown as TpexScraperService,
    );

    await expect(
      controller.fetchTpexMarketTrades('2026-12-01'),
    ).resolves.toBeNull();
    expect(fetchMarketTrades).toHaveBeenCalledWith({ date: '2026-12-01' });
  });
});
