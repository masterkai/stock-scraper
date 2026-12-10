export type TpexMarketTradeRow = [
  date: string,
  tradeVolume: string, // 成交股數
  tradeValue: string, // 成交金額
  transaction: string, // 成交筆數
  price: number, // 櫃買指數
  change: number, // 漲跌幅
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
  tradeVolume: number; // 成交股數
  tradeValue: number; // 成交金額
  transaction: number; // 成交筆數
  price: number; // 櫃買指數
  change: number; // 漲跌幅
}
