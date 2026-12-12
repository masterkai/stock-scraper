import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { MarketBreadthDto } from './dto/market-breadth.dto';
import { InstitutionalTradesDto } from './dto/institutional-trades.dto';
import { MarketTradeDto } from './dto/market-trade.dto';
import { StockInfoDto } from './dto/stock-info.dto';
import { TpexMarketTradeDto } from './dto/tpex-market-trade.dto';
import { MarketBreadth } from './market-breadth';
import { InstitutionalTrades } from './institutional-trades';
import { MarketTrade } from './market-trade';
import { StockInfo } from './stock-market';
import { StocksService } from './stocks.service';
import { TpexMarketTrade } from './tpex-market-trade';
import { TpexScraperService } from './tpex-scraper.service';

@ApiTags('stocks')
@Controller('stocks')
export class StocksController {
  constructor(
    private readonly stocksService: StocksService,
    private readonly tpexScraperService: TpexScraperService,
  ) {}

  @Get('market-trades')
  @ApiOperation({ summary: 'Get TWSE market trades by date' })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-10',
    description: 'Trade date in YYYY-MM-DD format. Defaults to today.',
  })
  @ApiOkResponse({
    type: MarketTradeDto,
    description: 'TWSE market trade data for the requested date.',
  })
  fetchMarketTrades(@Query('date') date?: string): Promise<MarketTrade | null> {
    return this.stocksService.fetchMarketTrades({ date });
  }

  @Get('market-breadth')
  @ApiOperation({ summary: 'Get TWSE market breadth by date' })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-10',
    description: 'Trade date in YYYY-MM-DD format. Defaults to today.',
  })
  @ApiOkResponse({
    type: MarketBreadthDto,
    description: 'TWSE advancing and declining stock counts.',
  })
  fetchMarketBreadth(
    @Query('date') date?: string,
  ): Promise<MarketBreadth | null> {
    return this.stocksService.fetchMarketBreadth({ date });
  }

  @Get('institutional-trades')
  @ApiOperation({ summary: 'Get TWSE institutional investors trades by date' })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-11',
    description: 'Trade date in YYYY-MM-DD format. Defaults to today.',
  })
  @ApiOkResponse({
    type: InstitutionalTradesDto,
    description: 'TWSE institutional investors net buy/sell data.',
  })
  fetchInstInvestorsTrades(
    @Query('date') date?: string,
  ): Promise<InstitutionalTrades | null> {
    return this.stocksService.fetchInstInvestorsTrades({ date });
  }

  @Get('tpex/market-trades')
  @ApiOperation({ summary: 'Get TPEX market trades by date' })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-01',
    description: 'Trade date in YYYY-MM-DD format. Defaults to today.',
  })
  @ApiOkResponse({
    type: TpexMarketTradeDto,
    description: 'TPEX market trade data for the requested date.',
  })
  fetchTpexMarketTrades(
    @Query('date') date?: string,
  ): Promise<TpexMarketTrade | null> {
    return this.tpexScraperService.fetchMarketTrades({ date });
  }

  @Get('tpex/market-breadth')
  @ApiOperation({ summary: 'Get TPEX market breadth by date' })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-10',
    description: 'Trade date in YYYY-MM-DD format. Defaults to today.',
  })
  @ApiOkResponse({
    type: MarketBreadthDto,
    description: 'TPEX advancing and declining stock counts.',
  })
  fetchTpexMarketBreadth(
    @Query('date') date?: string,
  ): Promise<MarketBreadth | null> {
    return this.tpexScraperService.fetchMarketBreadth({ date });
  }

  @Get('tpex/institutional-trades')
  @ApiOperation({ summary: 'Get TPEX institutional investors trades by date' })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-11',
    description: 'Trade date in YYYY-MM-DD format. Defaults to today.',
  })
  @ApiOkResponse({
    type: InstitutionalTradesDto,
    description: 'TPEX institutional investors net buy/sell data.',
  })
  fetchTpexInstInvestorsTrades(
    @Query('date') date?: string,
  ): Promise<InstitutionalTrades | null> {
    return this.tpexScraperService.fetchInstInvestorsTrades({ date });
  }

  @Get('tse/:symbol')
  @ApiOperation({ summary: 'Search listed TSE stock by symbol' })
  @ApiParam({
    name: 'symbol',
    example: '1101',
    description: 'Taiwan listed stock symbol.',
  })
  @ApiOkResponse({
    type: StockInfoDto,
    isArray: true,
    description: 'Matched TSE stock records.',
  })
  findTseStock(@Param('symbol') symbol: string): Promise<StockInfo[]> {
    return this.stocksService.findBySymbol('TSE', symbol);
  }

  @Get('otc/:symbol')
  @ApiOperation({ summary: 'Search OTC stock by symbol' })
  @ApiParam({
    name: 'symbol',
    example: '8069',
    description: 'Taiwan OTC stock symbol.',
  })
  @ApiOkResponse({
    type: StockInfoDto,
    isArray: true,
    description: 'Matched OTC stock records.',
  })
  findOtcStock(@Param('symbol') symbol: string): Promise<StockInfo[]> {
    return this.stocksService.findBySymbol('OTC', symbol);
  }
}
