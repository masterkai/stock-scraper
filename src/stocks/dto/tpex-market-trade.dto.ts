import { ApiProperty } from '@nestjs/swagger';
import { TpexMarketTrade } from '../tpex-market-trade';

export class TpexMarketTradeDto implements TpexMarketTrade {
  @ApiProperty({ example: '2026-12-01' })
  date!: string;

  @ApiProperty({
    example: 848673,
    description: 'Trading volume in lots.',
  })
  tradeVolume!: number;

  @ApiProperty({
    example: 186850043,
    description: 'Trading value in thousands of New Taiwan dollars.',
  })
  tradeValue!: number;

  @ApiProperty({ example: 785490 })
  transaction!: number;

  @ApiProperty({ example: 317.46 })
  price!: number;

  @ApiProperty({ example: 14.37 })
  change!: number;
}
