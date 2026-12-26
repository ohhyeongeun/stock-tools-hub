// Node.js real-data market snapshot fetcher (zero dependencies, Node 18+)
// Run locally or via GitHub Actions: node scripts/fetch-market-snapshot.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

async function getJson(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'stock-tools-hub/1.0' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  return r.json();
}

const out = {
  updatedAt: new Date().toISOString(),
  fx: null,
  bybit: {},
  stooq: {}
};

try {
  out.fx = await getJson('https://api.frankfurter.app/latest?from=USD&to=KRW,JPY,EUR,GBP,CNY,AUD,NZD,HKD');
} catch (e) {
  out.fx = { error: e.message };
}

for (const sym of ['EWYUSDT', 'BTCUSDT', 'ETHUSDT', 'PAXGUSDT']) {
  try {
    const j = await getJson(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${sym}`);
    const row = j?.result?.list?.[0];
    if (row) out.bybit[sym] = { lastPrice: Number(row.lastPrice), change24hPct: Number(row.price24hPcnt) * 100 };
  } catch (e) {
    out.bybit[sym] = { error: e.message };
  }
}

mkdirSync('apps/live-market-desk/data', { recursive: true });
writeFileSync('apps/live-market-desk/data/latest.json', JSON.stringify(out, null, 2) + '\n');
console.log('Saved apps/live-market-desk/data/latest.json');
