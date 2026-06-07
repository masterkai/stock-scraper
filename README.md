# Stock Scraper

> A NestJS API that turns Taiwan stock market listing pages into clean JSON.

This project searches TWSE ISIN listing pages and returns stock metadata by symbol.
It supports both listed stocks and OTC stocks.

## What It Does

- Search TSE listed stocks by symbol.
- Search OTC stocks by symbol.
- Decode TWSE Big5 HTML responses correctly.
- Parse stock tables with Cheerio instead of brittle manual string parsing.
- Expose a Swagger UI for quick browser-based testing.
- Cache fetched market lists for 1 hour to reduce repeated TWSE requests.

## Tech Stack

- NestJS
- TypeScript
- `@nestjs/axios`
- `cheerio`
- `iconv-lite`
- Swagger UI

## Market Sources

The source URLs live in [`src/stocks/stock-market.ts`](src/stocks/stock-market.ts):

```ts
export const STOCK_MARKET_URLS = {
  TSE: 'https://isin.twse.com.tw/isin/class_main.jsp?market=1&issuetype=1',
  OTC: 'https://isin.twse.com.tw/isin/class_main.jsp?market=2&issuetype=4',
} as const;
```

Meaning:

| Code | Market | Source |
| --- | --- | --- |
| `TSE` | 上市 | TWSE listed stock list |
| `OTC` | 上櫃 | OTC stock list |

The API receives a stock symbol, chooses the correct source URL, downloads the HTML,
decodes it from Big5, parses the table, and returns only matching records.

## API

### Search TSE Stock

```http
GET /stocks/tse/:symbol
```

Example:

```bash
curl http://localhost:3000/stocks/tse/1101
```

Response:

```json
[
  {
    "symbol": "1101",
    "name": "台泥",
    "market": "上市",
    "industry": "水泥工業"
  }
]
```

### Search OTC Stock

```http
GET /stocks/otc/:symbol
```

Example:

```bash
curl http://localhost:3000/stocks/otc/8069
```

Response:

```json
[
  {
    "symbol": "8069",
    "name": "元太",
    "market": "上櫃",
    "industry": "光電業"
  }
]
```

## Swagger

Start the server:

```bash
npm run start:dev
```

Open Swagger UI:

```text
http://localhost:3000/api
```

Open Swagger JSON:

```text
http://localhost:3000/api-json
```

Good test symbols:

| Endpoint | Symbol | Expected |
| --- | --- | --- |
| `/stocks/tse/{symbol}` | `1101` | 台泥 |
| `/stocks/otc/{symbol}` | `8069` | 元太 |

## Local Development

Install dependencies:

```bash
npm install
```

Run in development mode:

```bash
npm run start:dev
```

Build:

```bash
npm run build
```

Run tests:

```bash
npm test
```

## Project Shape

```text
src/
  main.ts                         # Nest bootstrap + Swagger setup
  app.module.ts                   # Root module
  stocks/
    stock-market.ts               # TSE/OTC source URLs and stock types
    stocks.module.ts              # Stocks feature module
    stocks.controller.ts          # HTTP endpoints
    stocks.service.ts             # Fetch, decode, parse, cache, search
    dto/
      stock-info.dto.ts           # Swagger response schema
```

## Response Shape

```ts
interface StockInfo {
  symbol: string;
  name: string;
  market: string;
  industry: string;
}
```

## Notes

- TWSE pages are HTML, not JSON APIs. This project scrapes and normalizes them.
- The source HTML is Big5 encoded, so `iconv-lite` is used before parsing.
- If TWSE changes its table layout, update the parser in `stocks.service.ts`.
