import { ApiProperty } from '@nestjs/swagger';
import { MarketTrade } from '../market-trade';

export class MarketTradeDto implements MarketTrade {
  @ApiProperty({ example: '2026-12-09' })
  date!: string;

  @ApiProperty({ example: 7971122218 })
  tradeVolume!: number;

  @ApiProperty({ example: 566731023392 })
  tradeValue!: number;

  @ApiProperty({ example: 3216165 })
  transaction!: number;

  @ApiProperty({ example: 38633.29 })
  price!: number;

  @ApiProperty({ example: -343.52 })
  change!: number;
}
