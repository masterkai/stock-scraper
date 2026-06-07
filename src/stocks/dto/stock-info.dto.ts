import { ApiProperty } from '@nestjs/swagger';

export class StockInfoDto {
  @ApiProperty({
    example: '1101',
    description: 'Stock symbol.',
  })
  symbol!: string;

  @ApiProperty({
    example: '台泥',
    description: 'Stock name.',
  })
  name!: string;

  @ApiProperty({
    example: '上市',
    description: 'Market name, such as 上市 or 上櫃.',
  })
  market!: string;

  @ApiProperty({
    example: '水泥工業',
    description: 'Industry category.',
  })
  industry!: string;
}
