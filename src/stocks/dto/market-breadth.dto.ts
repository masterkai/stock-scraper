import { ApiProperty } from '@nestjs/swagger';
import { MarketBreadth } from '../market-breadth';

export class MarketBreadthDto implements MarketBreadth {
  @ApiProperty({ example: '2026-12-10' })
  date!: string;

  @ApiProperty({ example: 853, description: 'Number of advancing stocks.' })
  up!: number;

  @ApiProperty({ example: 22, description: 'Number of limit-up stocks.' })
  limitUp!: number;

  @ApiProperty({ example: 145, description: 'Number of declining stocks.' })
  down!: number;

  @ApiProperty({ example: 0, description: 'Number of limit-down stocks.' })
  limitDown!: number;

  @ApiProperty({ example: 74, description: 'Number of unchanged stocks.' })
  unchanged!: number;

  @ApiProperty({
    example: 13,
    description: 'Combined number of unmatched and non-comparable stocks.',
  })
  unmatched!: number;
}
