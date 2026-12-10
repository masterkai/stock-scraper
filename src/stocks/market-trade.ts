export type TwseMarketTradeRow = [
  date: string,
  tradeVolume: string,
  tradeValue: string,
  transaction: string,
  price: string,
  change: string, // 漲跌點數
];

export interface TwseMarketTradesResponse {
  stat: string;
  date: string;
  title: string;
  hints: string;
  fields: string[];
  data: TwseMarketTradeRow[];
  notes: string[];
}

export interface MarketTrade {
  date: string;
  tradeVolume: number;
  tradeValue: number;
  transaction: number;
  price: number;
  change: number;
}
