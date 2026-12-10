export type TpexMarketBreadthRow = [
  listedCompanies: string,
  totalCapital: string,
  totalMarketValue: string,
  tradeValue: string,
  tradeVolume: string,
  index: string,
  indexChange: string,
  up: string,
  limitUp: string,
  down: string,
  limitDown: string,
  unchanged: string,
  unmatched: string,
];

export interface TpexMarketBreadthTable {
  title: string;
  date: string;
  fields: string[];
  data: TpexMarketBreadthRow[];
  notes?: string[];
}

export interface TpexMarketBreadthResponse {
  tables: TpexMarketBreadthTable[];
  date: string;
  flagField: string;
  stat: string;
}
