export type TwseMarketBreadthRow = [
  label: string,
  market: string,
  stocks: string,
];

export interface TwseMarketBreadthTable {
  title?: string;
  fields?: string[];
  data?: TwseMarketBreadthRow[];
  notes?: string[];
}

export interface TwseMarketBreadthResponse {
  tables: TwseMarketBreadthTable[];
  type: string;
  stat: string;
  date: string;
}

export interface MarketBreadth {
  date: string;
  up: number;
  limitUp: number;
  down: number;
  limitDown: number;
  unchanged: number;
  unmatched: number;
}
