import { ApiProperty } from '@nestjs/swagger';
import { InstitutionalTrades } from '../institutional-trades';

export class InstitutionalTradesDto implements InstitutionalTrades {
  @ApiProperty({ example: '2026-12-11' })
  date!: string;

  @ApiProperty({
    example: -59883901142,
    description: 'Foreign institutional investors net buy/sell amount.',
  })
  finiNetBuySell!: number;

  @ApiProperty({
    example: -9715877066,
    description: 'SITC net buy/sell amount.',
  })
  sitcNetBuySell!: number;

  @ApiProperty({
    example: -10849894066,
    description: 'Dealer net buy/sell amount.',
  })
  dealersNetBuySell!: number;
}
