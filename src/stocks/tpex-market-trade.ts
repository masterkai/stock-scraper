export type TpexMarketTradeRow = [
  date: string,
  tradeVolumeLots: string,
  tradeValueThousands: string,
  transaction: string,
  price: number,
  change: number,
];

export interface TpexMarketTradeTable {
  title: string;
  date: string;
  data: TpexMarketTradeRow[];
  fields: string[];
  notes: string[];
  totalCount: number;
  summary: unknown[];
}

export interface TpexMarketTradesResponse {
  tables: TpexMarketTradeTable[];
  date: string;
  flagField: string;
  stat: string;
}

export interface TpexMarketTrade {
  date: string;
  tradeVolumeLots: number;
  tradeValueThousands: number;
  transaction: number;
  price: number;
  change: number;
}
