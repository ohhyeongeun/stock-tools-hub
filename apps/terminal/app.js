(() => {
  'use strict';

  const ASSETS = [
    { sym: 'NASDAQ:NVDA', name: 'NVIDIA Corp.', cat: 'us', tag: 'AI 반도체' },
    { sym: 'NASDAQ:AAPL', name: 'Apple Inc.', cat: 'us', tag: '빅테크' },
    { sym: 'NASDAQ:MSFT', name: 'Microsoft', cat: 'us', tag: '빅테크' },
    { sym: 'NASDAQ:TSLA', name: 'Tesla Inc.', cat: 'us', tag: '전기차·AI' },
    { sym: 'NASDAQ:NDX', name: 'NASDAQ-100', cat: 'us', tag: '미국 지수' },
    { sym: 'SP:SPX', name: 'S&P 500', cat: 'us', tag: '미국 지수' },
    { sym: 'AMEX:QQQ', name: 'Invesco QQQ', cat: 'us', tag: 'ETF' },
    { sym: 'KRX:005930', name: '삼성전자', cat: 'kr', tag: '코스피' },
    { sym: 'KRX:000660', name: 'SK하이닉스', cat: 'kr', tag: '코스피' },
    { sym: 'KRX:KOSPI', name: '코스피 (KOSPI)', cat: 'kr', tag: '한국 지수' },
    { sym: 'KRX:KOSDAQ', name: '코스닥 (KOSDAQ)', cat: 'kr', tag: '한국 지수' },
    { sym: 'BYBIT:EWYUSDT.P', name: 'MSCI 한국 24h (EWY)', cat: 'kr', tag: '24h 선물' },
    { sym: 'FX_IDC:USDKRW', name: '원/달러 환율', cat: 'kr', tag: 'FX' },
    { sym: 'TVC:NI225', name: '닛케이 225', cat: 'global', tag: '일본' },
    { sym: 'HSI:HSI', name: '항셍 지수', cat: 'global', tag: '홍콩' },
    { sym: 'XETR:DAX', name: '독일 DAX 40', cat: 'global', tag: '유럽' },
    { sym: 'TVC:SXXP', name: '유럽 STOXX 600', cat: 'global', tag: '유럽' },
    { sym: 'TVC:US10Y', name: '미국채 10년물', cat: 'global', tag: '금리' },
    { sym: 'TVC:VIX', name: 'CBOE VIX', cat: 'global', tag: '변동성' },
    { sym: 'BITSTAMP:BTCUSD', name: 'Bitcoin / USD', cat: 'global', tag: '크립토' }
  ];

  const ALIASES = {
    '삼성전자': 'KRX:005930', '삼전': 'KRX:005930', '하이닉스': 'KRX:000660', 'SK하이닉스': 'KRX:000660',
    '코스피': 'KRX:KOSPI', 'KOSPI': 'KRX:KOSPI', '코스닥': 'KRX:KOSDAQ', 'KOSDAQ': 'KRX:KOSDAQ',
    '나스닥': 'NASDAQ:NDX', 'NDX': 'NASDAQ:NDX', 'SPX': 'SP:SPX', 'NVDA': 'NASDAQ:NVDA',
    'AAPL': 'NASDAQ:AAPL', 'MSFT': 'NASDAQ:MSFT', 'TSLA': 'NASDAQ:TSLA', 'QQQ': 'AMEX:QQQ',
    'SPY': 'AMEX:SPY', 'US10Y': 'TVC:US10Y', 'VIX': 'TVC:VIX', 'USDKRW': 'FX_IDC:USDKRW',
    '환율': 'FX_IDC:USDKRW', 'EWY': 'BYBIT:EWYUSDT.P', 'BTC': 'BITSTAMP:BTCUSD', '니케이': 'TVC:NI225', 'DAX': 'XETR:DAX'
  };

  const COMMAND_LINKS = {
    DCF: 'https://nasdaq100-lab.github.io/apps/damodaran/',
    LEV: 'https://nasdaq100-lab.github.io/apps/leverage/',
    BOND: 'https://nasdaq100-lab.github.io/apps/bond-curve/',
    TAX: 'https://nasdaq100-lab.github.io/apps/tax/',
    LEDGER: 'https://nasdaq100-lab.github.io/apps/ledger/',
    BOOK: 'https://nasdaq100-lab.github.io/apps/ledger/',
    DESK: '../live-market-desk/',
    BIS: '../bis-open-stack/'
  };

  let activeSym = 'NASDAQ:NVDA';
  let activeView = 'chart';
  let activeCat = 'all';

  const isDark = () => document.documentElement.getAttribute('data-theme') !== 'light';

  function updateClock() {
    const t = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
    document.getElementById('term-clock').textContent = `KST ${t}`;
  }

  function renderWatchlist() {
    const list = ASSETS.filter((a) => activeCat === 'all' || a.cat === activeCat);
    const wrap = document.getElementById('wl-scroll');
    wrap.innerHTML = list.map((a) => `
      <button type="button" class="wl-row ${a.sym === activeSym ? 'is-active' : ''}" data-sym="${a.sym}">
        <div><strong>${a.name}</strong><span>${a.sym}</span></div>
        <span class="wl-cat">${a.tag}</span>
      </button>
    `).join('');

    wrap.querySelectorAll('.wl-row').forEach((btn) => {
      btn.addEventListener('click', () => selectSymbol(btn.dataset.sym));
    });
  }

  function selectSymbol(sym) {
    activeSym = sym;
    const found = ASSETS.find((a) => a.sym === sym);
    document.getElementById('active-sym-title').textContent = sym;
    document.getElementById('active-sym-name').textContent = found ? found.name : 'Custom Symbol';
    document.querySelectorAll('.q-chip').forEach((c) => c.classList.toggle('is-active', c.dataset.sym === sym));
    renderWatchlist();
    renderStage();
  }

  function renderStage() {
    const theme = isDark() ? 'dark' : 'light';
    const stage = document.getElementById('tv-stage');
    let src = '';
    if (activeView === 'chart') {
      src = `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(activeSym)}&interval=D&hidesidetoolbar=0&symboledit=1&saveimage=0&theme=${theme}&style=1&timezone=Asia%2FSeoul&locale=kr`;
    } else if (activeView === 'tech') {
      const cfg = encodeURIComponent(JSON.stringify({ interval: '1D', width: '100%', isTransparent: false, height: '100%', symbol: activeSym, showIntervalTabs: true, displayMode: 'single', locale: 'kr', colorTheme: theme }));
      src = `https://s.tradingview.com/embed-widget/technical-analysis/?locale=kr#${cfg}`;
    } else {
      const cfg = encodeURIComponent(JSON.stringify({ width: '100%', height: '100%', isTransparent: false, colorTheme: theme, symbol: activeSym, locale: 'kr' }));
      src = `https://s.tradingview.com/embed-widget/symbol-profile/?locale=kr#${cfg}`;
    }
    stage.innerHTML = `<iframe title="${activeSym} ${activeView}" src="${src}" allowtransparency="true"></iframe>`;
  }

  // Free Live APIs: ECB FX + Bybit 24h + Fear & Greed + World Bank Macro
  async function loadLiveTape() {
    // 1. ECB Official FX
    try {
      const r = await fetch('https://api.frankfurter.app/latest?from=USD&to=KRW,JPY,EUR,CNY');
      if (r.ok) {
        const d = await r.json();
        if (d.rates) {
          document.getElementById('t-krw').textContent = `${Number(d.rates.KRW).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}`;
          document.getElementById('t-jpy').textContent = Number(d.rates.JPY).toFixed(2);
          document.getElementById('t-eur').textContent = (1 / Number(d.rates.EUR)).toFixed(4);
          document.getElementById('t-cny').textContent = Number(d.rates.CNY).toFixed(3);
        }
      }
    } catch (e) {}

    // 2. Bybit 24/7 Public v5
    const bybitMap = [
      { sym: 'EWYUSDT', v: 't-ewy', c: 'tc-ewy', d: 2 },
      { sym: 'BTCUSDT', v: 't-btc', c: 'tc-btc', d: 0 },
      { sym: 'ETHUSDT', v: 't-eth', c: 'tc-eth', d: 1 },
      { sym: 'PAXGUSDT', v: 't-gold', c: 'tc-gold', d: 1 }
    ];
    await Promise.all(bybitMap.map(async (p) => {
      try {
        const r = await fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${p.sym}`);
        if (!r.ok) return;
        const j = await r.json();
        const row = j?.result?.list?.[0];
        if (!row) return;
        const px = Number(row.lastPrice);
        const pct = Number(row.price24hPcnt) * 100;
        document.getElementById(p.v).textContent = `$${px.toLocaleString('en-US', { minimumFractionDigits: p.d, maximumFractionDigits: p.d })}`;
        const ce = document.getElementById(p.c);
        ce.textContent = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
        ce.style.color = pct >= 0 ? 'var(--good)' : 'var(--bad)';
      } catch (e) {}
    }));

    // 3. Market Fear & Greed Index
    try {
      const r = await fetch('https://api.alternative.me/fng/?limit=1');
      if (r.ok) {
        const j = await r.json();
        const item = j?.data?.[0];
        if (item) {
          document.getElementById('t-fg').textContent = item.value;
          const ce = document.getElementById('tc-fg');
          ce.textContent = item.value_classification;
          ce.style.color = Number(item.value) >= 55 ? 'var(--good)' : Number(item.value) <= 40 ? 'var(--bad)' : 'var(--amber)';
        }
      }
    } catch (e) {}
  }

  async function loadWorldBankMacro() {
    const status = document.getElementById('macro-status');
    const tbody = document.getElementById('macro-tbody');
    const countries = { KOR: '한국', USA: '미국', JPN: '일본', DEU: '독일' };
    try {
      const [gdpRes, cpiRes] = await Promise.all([
        fetch('https://api.worldbank.org/v2/country/KOR;USA;JPN;DEU/indicator/NY.GDP.MKTP.KD.ZG?format=json&mrv=1'),
        fetch('https://api.worldbank.org/v2/country/KOR;USA;JPN;DEU/indicator/FP.CPI.TOTL.ZG?format=json&mrv=1')
      ]);
      if (!gdpRes.ok || !cpiRes.ok) throw new Error('WB API error');
      const [, gdpRows] = await gdpRes.json();
      const [, cpiRows] = await cpiRes.json();

      const gdpMap = Object.fromEntries((gdpRows || []).map((r) => [r.countryiso3code, r]));
      const cpiMap = Object.fromEntries((cpiRows || []).map((r) => [r.countryiso3code, r]));

      tbody.innerHTML = Object.entries(countries).map(([code, label]) => {
        const g = gdpMap[code];
        const c = cpiMap[code];
        const gVal = g && g.value != null ? `${Number(g.value).toFixed(2)}%` : '-';
        const cVal = c && c.value != null ? `${Number(c.value).toFixed(2)}%` : '-';
        const yr = (g && g.date) || (c && c.date) || '-';
        return `<tr><td><strong>${label}</strong></td><td class="mono">${gVal}</td><td class="mono">${cVal}</td><td class="mono">${yr}</td></tr>`;
      }).join('');
      status.textContent = 'LIVE';
    } catch (e) {
      status.textContent = 'OFFLINE';
      tbody.innerHTML = '<tr><td colspan="4" class="t-muted">World Bank API 응답 지연 (새로고침으로 재시도)</td></tr>';
    }
  }

  // Command Bar Submit
  document.getElementById('cmd-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = document.getElementById('cmd-input').value.trim();
    if (!raw) return;
    const upper = raw.toUpperCase();
    if (COMMAND_LINKS[upper]) {
      window.open(COMMAND_LINKS[upper], '_blank', 'noopener');
      document.getElementById('cmd-input').value = '';
      return;
    }
    const resolved = ALIASES[raw] || ALIASES[upper] || (raw.includes(':') ? upper : `NASDAQ:${upper}`);
    selectSymbol(resolved);
    document.getElementById('cmd-input').value = '';
  });

  // Keyboard "/" shortcut to focus command bar
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      document.getElementById('cmd-input').focus();
    }
  });

  document.querySelectorAll('.q-chip').forEach((btn) => {
    btn.addEventListener('click', () => selectSymbol(btn.dataset.sym));
  });

  document.querySelectorAll('#wl-filter .m-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.cat;
      document.querySelectorAll('#wl-filter .m-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderWatchlist();
    });
  });

  document.querySelectorAll('#chart-mode-tabs .m-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = btn.dataset.view;
      document.querySelectorAll('#chart-mode-tabs .m-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderStage();
    });
  });

  document.getElementById('btn-theme').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    document.getElementById('btn-theme').textContent = next === 'dark' ? '라이트' : '다크';
    renderStage();
  });

  document.getElementById('btn-refresh').addEventListener('click', () => {
    loadLiveTape();
    loadWorldBankMacro();
  });

  // Init
  updateClock();
  setInterval(updateClock, 1000);
  renderWatchlist();
  renderStage();
  loadLiveTape();
  loadWorldBankMacro();
})();
