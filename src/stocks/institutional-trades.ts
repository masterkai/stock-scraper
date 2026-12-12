export type TwseInstitutionalTradeRow = [
  unit: string,
  buyAmount: string,
  sellAmount: string,
  netAmount: string,
];

export interface TwseInstitutionalTradesParams {
  type: 'day';
  dayDate: string;
  weekDate: string;
  monthDate: string;
  response: 'json';
  controller: 'fund';
  action: 'BFI82U';
  lang: 'zh';
}

export interface TwseInstitutionalTradesResponse {
  stat: string;
  date: string;
  title: string;
  fields: [
    '單位名稱',
    '買進金額',
    '賣出金額',
    '買賣差額',
  ];
  data: TwseInstitutionalTradeRow[];
  params: TwseInstitutionalTradesParams;
  notes: string[];
  hints: string;
}

export interface InstitutionalTrades {
  date: string;
  finiNetBuySell: number;
  sitcNetBuySell: number;
  dealersNetBuySell: number;
}
