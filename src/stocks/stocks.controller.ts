import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { StockInfoDto } from './dto/stock-info.dto';
import { StockInfo } from './stock-market';
import { StocksService } from './stocks.service';

@ApiTags('stocks')
@Controller('stocks')
export class StocksController {
  constructor(private readonly stocksService: StocksService) {}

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
