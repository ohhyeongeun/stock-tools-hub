(() => {
  'use strict';

  const WATCHLIST = [
    // Asia Cash
    { sym: 'KRX:KOSPI', name: '코스피 (KOSPI)', region: 'asia', tag: '한국 현물' },
    { sym: 'KRX:KOSDAQ', name: '코스닥 (KOSDAQ)', region: 'asia', tag: '한국 현물' },
    { sym: 'TVC:NI225', name: '닛케이 225 (Nikkei)', region: 'asia', tag: '일본 현물' },
    { sym: 'TSE:TOPIX', name: '토픽스 (TOPIX)', region: 'asia', tag: '일본 현물' },
    { sym: 'HSI:HSI', name: '항셍 지수 (HSI)', region: 'asia', tag: '홍콩 현물' },
    { sym: 'SSE:000001', name: '상하이 종합 (SSE)', region: 'asia', tag: '중국 현물' },
    { sym: 'TWSE:IX0001', name: '대만 가권 (TAIEX)', region: 'asia', tag: '대만 현물' },
    { sym: 'SP:XJO', name: '호주 ASX 200', region: 'asia', tag: '호주 현물' },
    { sym: 'NZX:NZ50G', name: '뉴질랜드 NZX 50', region: 'asia', tag: '뉴질랜드' },

    // Europe Cash
    { sym: 'TVC:SXXP', name: '유럽 STOXX 600', region: 'europe', tag: '유럽 광역' },
    { sym: 'TVC:SX5E', name: '유로 STOXX 50', region: 'europe', tag: '유로존' },
    { sym: 'XETR:DAX', name: '독일 DAX 40', region: 'europe', tag: '독일 현물' },
    { sym: 'EURONEXT:PX1', name: '프랑스 CAC 40', region: 'europe', tag: '프랑스' },
    { sym: 'FTSE:UKX', name: '영국 FTSE 100', region: 'europe', tag: '영국 현물' },

    // 24/7 Perpetual Index Proxies & Futures
    { sym: 'BYBIT:EWYUSDT.P', name: 'MSCI 한국 24h (EWY)', region: 'perp', tag: '24h 무기한' },
    { sym: 'TOOBIT:JPN225USDT.P', name: '일본 225 24h 선물', region: 'perp', tag: '24h 무기한' },
    { sym: 'TOOBIT:HK50USDT.P', name: '홍콩 50 24h 선물', region: 'perp', tag: '24h 무기한' },
    { sym: 'TOOBIT:TW88USDT.P', name: '대만 88 24h 선물', region: 'perp', tag: '24h 무기한' },
    { sym: 'TOOBIT:AUS200USDT.P', name: '호주 200 24h 선물', region: 'perp', tag: '24h 무기한' },
    { sym: 'TOOBIT:UK100USDT.P', name: '영국 100 24h 선물', region: 'perp', tag: '24h 무기한' },
    { sym: 'EUREX:FESX1!', name: 'Eurex 유로50 선물', region: 'perp', tag: '유럽 선물' },
    { sym: 'EUREX:FDAX1!', name: 'Eurex DAX 선물', region: 'perp', tag: '유럽 선물' },

    // US & Macro
    { sym: 'NASDAQ:NDX', name: 'NASDAQ-100', region: 'us', tag: '미국 지수' },
    { sym: 'SP:SPX', name: 'S&P 500', region: 'us', tag: '미국 지수' },
    { sym: 'TVC:VIX', name: 'CBOE VIX 공포지수', region: 'us', tag: '변동성' },
    { sym: 'TVC:US10Y', name: '미국채 10년물 금리', region: 'us', tag: '채권 금리' },
    { sym: 'FX_IDC:USDKRW', name: '원/달러 환율', region: 'us', tag: '외환 FX' }
  ];

  // Exchange regular hours in UTC minutes (weekdays)
  const EXCHANGES = [
    { name: 'KRX 한국', tz: 'Asia/Seoul', open: [9, 0], close: [15, 30], night: [[18, 0], [5, 0]] },
    { name: 'JPX 도쿄', tz: 'Asia/Tokyo', open: [9, 0], close: [15, 30], lunch: [[11, 30], [12, 30]] },
    { name: 'HKEX 홍콩', tz: 'Asia/Hong_Kong', open: [9, 30], close: [16, 0], lunch: [[12, 0], [13, 0]] },
    { name: 'SSE 상하이', tz: 'Asia/Shanghai', open: [9, 30], close: [15, 0], lunch: [[11, 30], [13, 0]] },
    { name: 'TWSE 대만', tz: 'Asia/Taipei', open: [9, 0], close: [13, 30] },
    { name: 'ASX 호주', tz: 'Australia/Sydney', open: [10, 0], close: [16, 0] },
    { name: 'Xetra 독일', tz: 'Europe/Berlin', open: [9, 0], close: [17, 30] },
    { name: 'LSE 런던', tz: 'Europe/London', open: [8, 0], close: [16, 30] },
    { name: 'NYSE·NASDAQ', tz: 'America/New_York', open: [9, 30], close: [16, 0] }
  ];

  let activeRegion = 'all';
  let activeSymbol = 'KRX:KOSPI';

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function updateClocksAndSessions() {
    const now = new Date();
    const fmt = (tz) => new Intl.DateTimeFormat('ko-KR', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
    document.getElementById('clock-kst').textContent = `KST ${fmt('Asia/Seoul')}`;
    document.getElementById('clock-utc').textContent = `UTC ${fmt('UTC')}`;
    document.getElementById('clock-nyc').textContent = `NYC ${fmt('America/New_York')}`;

    const html = EXCHANGES.map((ex) => {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: ex.tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(now);
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      const wk = map.weekday;
      const mins = Number(map.hour) * 60 + Number(map.minute);
      const isWeekend = wk === 'Sat' || wk === 'Sun';

      const toM = ([h, m]) => h * 60 + m;
      let status = '마감', cls = 'st-closed';
      if (!isWeekend) {
        if (mins >= toM(ex.open) && mins < toM(ex.close)) {
          if (ex.lunch && mins >= toM(ex.lunch[0]) && mins < toM(ex.lunch[1])) {
            status = '점심 휴장'; cls = 'st-lunch';
          } else {
            status = '개장 중'; cls = 'st-open';
          }
        } else if (ex.night && (mins >= toM(ex.night[0]) || mins < toM(ex.night[1]))) {
          status = '야간 파생'; cls = 'st-night';
        }
      }
      return `
        <div class="session-card">
          <div class="session-head">
            <span>${ex.name}</span>
            <span class="st-pill ${cls}">${status}</span>
          </div>
          <span class="session-time">현지 ${map.hour}:${map.minute} (${wk})</span>
        </div>
      `;
    }).join('');
    document.getElementById('session-grid').innerHTML = html;
  }

  function renderWatchlist() {
    const list = WATCHLIST.filter((w) => activeRegion === 'all' || w.region === activeRegion);
    const wrap = document.getElementById('wl-list');
    wrap.innerHTML = list.map((w) => {
      const active = w.sym === activeSymbol ? 'is-active' : '';
      return `
        <button type="button" class="wl-item ${active}" data-sym="${w.sym}">
          <div>
            <span class="wl-name">${w.name}</span>
            <span class="wl-sym">${w.sym}</span>
          </div>
          <span class="wl-tag">${w.tag}</span>
        </button>
      `;
    }).join('');

    wrap.querySelectorAll('.wl-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSymbol = btn.dataset.sym;
        renderWatchlist();
        loadTradingViewChart(activeSymbol);
      });
    });
  }

  function loadTradingViewChart(sym) {
    const item = WATCHLIST.find((w) => w.sym === sym) || { sym, name: sym };
    document.getElementById('active-chart-title').textContent = `${item.sym} · ${item.name}`;
    document.getElementById('active-tv-link').href = `https://www.tradingview.com/symbols/${encodeURIComponent(sym.replace(':', '-'))}/`;

    const theme = isDark() ? 'dark' : 'light';
    const src = `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(sym)}&interval=D&hidesidetoolbar=0&symboledit=1&saveimage=0&toolbarbg=f1f3f6&theme=${theme}&style=1&timezone=Asia%2FSeoul&locale=kr`;
    document.getElementById('tv-frame-wrap').innerHTML = `<iframe title="${item.name} TradingView 차트" src="${src}" allowtransparency="true" loading="lazy"></iframe>`;
  }

  async function fetchLiveFeeds() {
    const badge = document.getElementById('live-feed-status');
    badge.textContent = '실시간 시세 갱신 중...';
    badge.className = 'badge';
    let okCount = 0;

    // 1. ECB Official FX (Frankfurter API — CORS-friendly, no key)
    try {
      const fxRes = await fetch('https://api.frankfurter.app/latest?from=USD&to=KRW,JPY,EUR');
      if (fxRes.ok) {
        const fx = await fxRes.json();
        if (fx.rates) {
          document.getElementById('fx-krw').textContent = `${Number(fx.rates.KRW).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}원`;
          document.getElementById('fx-jpy').textContent = `${Number(fx.rates.JPY).toFixed(2)}엔`;
          document.getElementById('fx-eur').textContent = (1 / Number(fx.rates.EUR)).toFixed(4);
          document.getElementById('fx-date').textContent = `기준일 ${fx.date}`;
          okCount++;
        }
      }
    } catch (e) {}

    // 2. Bybit Public v5 Linear Tickers (CORS-friendly, no key)
    const pairs = [
      { sym: 'EWYUSDT', pxId: 'px-ewy', chgId: 'chg-ewy', dec: 2 },
      { sym: 'BTCUSDT', pxId: 'px-btc', chgId: 'chg-btc', dec: 0 },
      { sym: 'PAXGUSDT', pxId: 'px-gold', chgId: 'chg-gold', dec: 1 }
    ];
    await Promise.all(pairs.map(async (p) => {
      try {
        const r = await fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${p.sym}`);
        if (!r.ok) return;
        const j = await r.json();
        const row = j && j.result && j.result.list && j.result.list[0];
        if (!row) return;
        const last = Number(row.lastPrice);
        const pct = Number(row.price24hPcnt) * 100;
        document.getElementById(p.pxId).textContent = `$${last.toLocaleString('en-US', { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec })}`;
        const chgEl = document.getElementById(p.chgId);
        chgEl.textContent = `24h ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
        chgEl.style.color = pct >= 0 ? 'var(--good)' : 'var(--bad)';
        okCount++;
      } catch (e) {}
    }));

    const t = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
    if (okCount > 0) {
      badge.textContent = `실시간 연결 정상 (${t} KST)`;
      badge.className = 'badge good';
    } else {
      badge.textContent = '일부 외부 피드 지연 · 차트 정상';
      badge.className = 'badge warn';
    }
  }

  // Tabs
  document.querySelectorAll('#wl-tabs .wl-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRegion = btn.dataset.region;
      document.querySelectorAll('#wl-tabs .wl-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderWatchlist();
    });
  });

  // Theme Toggle
  const themeBtn = document.getElementById('theme-btn');
  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    themeBtn.textContent = next === 'dark' ? '라이트' : '다크';
    loadTradingViewChart(activeSymbol);
  });

  document.getElementById('btn-refresh-live').addEventListener('click', fetchLiveFeeds);

  // Init
  updateClocksAndSessions();
  setInterval(updateClocksAndSessions, 1000);
  renderWatchlist();
  loadTradingViewChart(activeSymbol);
  fetchLiveFeeds();
})();
