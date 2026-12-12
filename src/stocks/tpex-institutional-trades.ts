export type TpexInstitutionalTradeRow = [
  unit: string,
  buyAmount: string,
  sellAmount: string,
  netAmount: string,
];

export interface TpexInstitutionalTradesTable {
  title: string;
  subtitle: string;
  date: string;
  fields: string[];
  data: TpexInstitutionalTradeRow[];
  notes: string[];
  totalCount: unknown[];
  summary: unknown[];
  prod: string;
  note: string;
}

export interface TpexInstitutionalTradesResponse {
  tables: TpexInstitutionalTradesTable[];
  template: string;
  date: string;
  stat: string;
}
