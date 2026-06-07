export const STOCK_MARKET_URLS = {
  TSE: 'https://isin.twse.com.tw/isin/class_main.jsp?market=1&issuetype=1',
  OTC: 'https://isin.twse.com.tw/isin/class_main.jsp?market=2&issuetype=4',
} as const;

export type StockMarketCode = keyof typeof STOCK_MARKET_URLS;

export interface StockInfo {
  symbol: string;
  name: string;
  market: string;
  industry: string;
}
