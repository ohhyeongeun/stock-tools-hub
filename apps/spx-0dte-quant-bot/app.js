/* SPX 0DTE Quant Bot — Full Browser Quant Engine & Interactive Lab
 * Original Strategy Specification Attribution: 최하영 (https://arca.live/b/stock/191772600?category=Docs&p=1)
 * Open-Source Repo: https://github.com/ohhyeongeun/spx-0dte-quant-bot (MIT License)
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
   * 1. Pure-JS Special Functions (Normal CDF & Unit-Variance Student-t)
   * ------------------------------------------------------------------ */
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y =
      1 -
      (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
        0.254829592) *
        t) *
        Math.exp(-ax * ax);
    return sign * y;
  }

  function normCdf(x) {
    return 0.5 * (1 + erf(x / Math.SQRT2));
  }

  function logGamma(z) {
    const g = 7;
    const c = [
      0.99999999999980993, 676.5203681218851, -1259.1392167224028,
      771.32342877765313, -176.61502916214059, 12.507343278686905,
      -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) {
      return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    }
    z -= 1;
    let x = c[0];
    for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  function betacf(a, b, x) {
    const maxIter = 200;
    const eps = 3e-12;
    const fpmin = 1e-300;
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 - (qab * x) / qap;
    if (Math.abs(d) < fpmin) d = fpmin;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= maxIter; m++) {
      const m2 = 2 * m;
      let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < fpmin) d = fpmin;
      c = 1 + aa / c;
      if (Math.abs(c) < fpmin) c = fpmin;
      d = 1 / d;
      h *= d * c;

      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < fpmin) d = fpmin;
      c = 1 + aa / c;
      if (Math.abs(c) < fpmin) c = fpmin;
      d = 1 / d;
      const delta = d * c;
      h *= delta;
      if (Math.abs(delta - 1) < eps) break;
    }
    return h;
  }

  function regIncompleteBeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(
      logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
    );
    if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
    return 1 - (bt * betacf(b, a, 1 - x)) / b;
  }

  function studentTCdf(tVal, nu) {
    if (tVal === 0) return 0.5;
    const x = nu / (nu + tVal * tVal);
    const ib = regIncompleteBeta(x, 0.5 * nu, 0.5);
    return tVal > 0 ? 1 - 0.5 * ib : 0.5 * ib;
  }

  function unitVarianceStudentTCdf(z, nu) {
    const scale = Math.sqrt(nu / (nu - 2));
    return studentTCdf(z * scale, nu);
  }

  /* ------------------------------------------------------------------
   * 2. Presets & Specification Constants
   * ------------------------------------------------------------------ */
  const PRESETS = {
    spx: {
      symbol: "SPX",
      label: "SPX · 현금정산",
      isCashSettled: true,
      blockExDividend: false,
      multiplier: 100,
      strikeStep: 5,
      feePerLeg: 1.25,
      maxRtFeeRatio: 0.008,
      widths: [10, 15, 20, 25],
      defaultSpot: 6000,
      defaultKShort: 5950,
      defaultWidth: 10,
      defaultCredit: 1.5,
      defaultEquity: 15000,
      tickLow: 0.05,
      tickHigh: 0.1,
    },
    xsp: {
      symbol: "XSP",
      label: "XSP · 현금정산",
      isCashSettled: true,
      blockExDividend: false,
      multiplier: 100,
      strikeStep: 1,
      feePerLeg: 0.65,
      maxRtFeeRatio: 0.01,
      widths: [3, 4, 5],
      defaultSpot: 600,
      defaultKShort: 595,
      defaultWidth: 3,
      defaultCredit: 0.45,
      defaultEquity: 5000,
      tickLow: 0.01,
      tickHigh: 0.05,
    },
    equity: {
      symbol: "SPYM",
      label: "SPYM · 강제청산·배당락 차단",
      isCashSettled: false,
      blockExDividend: true,
      multiplier: 100,
      strikeStep: 1,
      feePerLeg: 0.65,
      maxRtFeeRatio: 0.01,
      widths: [3, 5, 10],
      defaultSpot: 520,
      defaultKShort: 515,
      defaultWidth: 5,
      defaultCredit: 0.75,
      defaultEquity: 6000,
      tickLow: 0.01,
      tickHigh: 0.05,
    },
    btc: {
      symbol: "BTC",
      label: "BTC · 코인 현금정산",
      isCashSettled: true,
      blockExDividend: false,
      multiplier: 1,
      strikeStep: 500,
      feePerLeg: 1.0,
      maxRtFeeRatio: 0.008,
      widths: [500, 1000, 1500, 2000],
      defaultSpot: 95000,
      defaultKShort: 93500,
      defaultWidth: 1000,
      defaultCredit: 150,
      defaultEquity: 10000,
      tickLow: 1.0,
      tickHigh: 5.0,
    },
  };

  function defaultUWeights() {
    const raw = [];
    for (let b = 0; b < 26; b++) {
      const u = (2 * b) / 25 - 1;
      raw.push(1 + 1.8 * Math.pow(u, 4) + 0.35 * Math.pow(Math.max(0, -u), 2));
    }
    const sum = raw.reduce((a, b) => a + b, 0);
    return raw.map((w) => w / sum);
  }
  const U_WEIGHTS = defaultUWeights();

  /* ------------------------------------------------------------------
   * 3. Core Quant Formulas (Eq. 1-18)
   * ------------------------------------------------------------------ */
  function roundTick(px, preset) {
    const tick = px < 3 ? preset.tickLow : preset.tickHigh;
    return Math.round(Math.round(px / tick) * tick * 10000) / 10000;
  }

  function effectiveCost(credit, width, preset, includeExitFee) {
    const pMkt = 1 - credit / width;
    const feeIn = (2 * preset.feePerLeg) / (preset.multiplier * width);
    return pMkt + feeIn + (includeExitFee ? feeIn : 0);
  }

  function bsD2(spot, strike, sigma, tau) {
    const vs = sigma * Math.sqrt(tau);
    return (Math.log(spot / strike) - 0.5 * sigma * sigma * tau) / vs;
  }

  function pFatAbove(spot, strike, sigma, tauEff, nuDown, nuUp) {
    const d2 = bsD2(spot, strike, sigma, tauEff);
    const phi = normCdf(d2);
    let p;
    if (Math.abs(d2) < 0.45) {
      p = 0.5 + 0.88 * (phi - 0.5);
    } else {
      const nu = strike < spot ? nuDown : nuUp;
      p = 0.7 * phi + 0.3 * unitVarianceStudentTCdf(d2, nu);
    }
    return Math.min(1, Math.max(0, p));
  }

  function vTrueSpread(spot, k1, k2, sigma, tauEff, dir, nuDown, nuUp) {
    const kMid = 0.5 * (k1 + k2);
    const p1 = pFatAbove(spot, k1, sigma, tauEff, nuDown, nuUp);
    const pm = pFatAbove(spot, kMid, sigma, tauEff, nuDown, nuUp);
    const p2 = pFatAbove(spot, k2, sigma, tauEff, nuDown, nuUp);
    const vYes = Math.min(1, Math.max(0, (p1 + 4 * pm + p2) / 6));
    return dir === "YES" ? vYes : 1 - vYes;
  }

  function tauWallFromMinutes(minsET) {
    const rem = Math.max(0, 960 - minsET);
    return Math.max(rem / 390, 1e-6) / 252;
  }

  function tauEffFromMinutes(minsET) {
    let remVar = 0;
    for (let b = 0; b < 26; b++) {
      const start = 570 + b * 15;
      const end = start + 15;
      const gamma = minsET <= start ? 1 : minsET >= end ? 0 : (end - minsET) / 15;
      remVar += gamma * U_WEIGHTS[b];
    }
    return Math.max(remVar, 1e-6) / 252;
  }

  function bsOptionPrice(spot, strike, sigma, tau, right) {
    if (tau <= 0 || sigma <= 0) {
      return right === "C" ? Math.max(0, spot - strike) : Math.max(0, strike - spot);
    }
    const vs = sigma * Math.sqrt(tau);
    const d1 = (Math.log(spot / strike) + 0.5 * sigma * sigma * tau) / vs;
    const d2 = d1 - vs;
    if (right === "C") return Math.max(0.01, spot * normCdf(d1) - strike * normCdf(d2));
    return Math.max(0.01, strike * normCdf(-d2) - spot * normCdf(-d1));
  }

  function expectedLogGrowth(vStage, c, f) {
    if (f <= 0 || f >= 1 || c <= 0 || c >= 1) return 0;
    const winMult = 1 + (f * (1 - c)) / c;
    const loseMult = 1 - f;
    if (winMult <= 0 || loseMult <= 0) return -Infinity;
    return vStage * Math.log(winMult) + (1 - vStage) * Math.log(loseMult);
  }

  /* ------------------------------------------------------------------
   * 4. Deterministic PRNG & Synthetic Backtest Engine
   * ------------------------------------------------------------------ */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randNormal(rng) {
    const u1 = Math.max(1e-12, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  function buildChain(spot, ivAtm, tauWall, preset) {
    const center = Math.round(spot / preset.strikeStep) * preset.strikeStep;
    const chain = [];
    for (let i = -18; i <= 18; i++) {
      const k = center + i * preset.strikeStep;
      if (k <= 0) continue;
      const mon = (k - spot) / spot;
      const iv =
        mon < 0
          ? ivAtm * (1 + 0.25 * Math.abs(mon) * 15)
          : ivAtm * (1 + 0.12 * Math.abs(mon) * 10);
      for (const right of ["P", "C"]) {
        const theo = bsOptionPrice(spot, k, iv, tauWall, right);
        const halfSp = Math.max(preset.tickLow, roundTick(theo * 0.03, preset));
        const bid = Math.max(preset.tickLow, roundTick(theo - halfSp, preset));
        const ask = Math.max(bid + preset.tickLow, roundTick(theo + halfSp, preset));
        chain.push({ strike: k, right, bid, ask, mid: 0.5 * (bid + ask), bidSz: 80, askSz: 80 });
      }
    }
    return chain;
  }

  function runBacktest(opts) {
    const preset = PRESETS[opts.presetKey];
    const rng = mulberry32(opts.seed);
    const nDays = opts.days;
    const warmup = 8;
    let spot = preset.defaultSpot;
    let equity = opts.equity;
    const equityCurve = [equity];
    const trades = [];
    const predProbs = [];
    const realizedWins = [];
    const barHistory = []; // {day, o, h, l, c}
    const vixChoices = [0.13, 0.16, 0.19, 0.24];

    for (let day = 0; day < warmup + nDays; day++) {
      const vix = vixChoices[Math.floor(rng() * vixChoices.length)];
      const realVol = vix * (0.72 + rng() * 0.26);
      const vix1d = vix * (0.9 + rng() * 0.28);
      const inverted = vix1d / vix > 1.25;
      const dayDrift = randNormal(rng) * 0.0022;
      const isExDivDay = preset.blockExDividend && day % 25 === 12;

      const sOpen = spot;
      const todayCloses = [];
      let pos = null;
      let entriesToday = 0;

      for (let b = 0; b < 26; b++) {
        const minsET = 570 + (b + 1) * 15;
        const barVol = realVol * Math.sqrt(U_WEIGHTS[b] / 252);
        const ret = dayDrift / 26 + randNormal(rng) * barVol;
        const o = spot;
        const c = o * Math.exp(ret);
        const wick = Math.abs(randNormal(rng) * barVol * 0.45);
        const h = Math.max(o, c) * Math.exp(wick);
        const l = Math.min(o, c) * Math.exp(-wick);
        barHistory.push({ day, o, h, l, c });
        if (barHistory.length > 220) barHistory.shift();
        todayCloses.push(c);
        spot = c;

        if (day < warmup || b < 2 || b >= 25) continue;

        // EWMA (Eq. 4, same-day returns only)
        let vEwma = 0;
        let hasEwma = false;
        const slice = barHistory.slice(-182);
        for (let i = 1; i < slice.length; i++) {
          if (slice[i].day !== slice[i - 1].day) continue;
          const r = Math.log(slice[i].c / slice[i - 1].c);
          vEwma = hasEwma ? 0.94 * vEwma + 0.06 * r * r : r * r;
          hasEwma = true;
        }
        const sigMedRaw = Math.sqrt(6552 * Math.max(vEwma, 1e-10));

        // Garman-Klass 6 bars (Eq. 5)
        const gkSlice = barHistory.slice(-6);
        const cFactor = 2 * Math.LN2 - 1;
        let gkSum = 0;
        for (const gb of gkSlice) {
          const hl = Math.log(gb.h / gb.l);
          const co = Math.log(gb.c / gb.o);
          gkSum += Math.max(0.5 * hl * hl - cFactor * co * co, 1e-10);
        }
        const sigShortRaw = Math.sqrt((6552 / 6) * gkSum);

        // Eq. (6) Floor
        const floor = Math.max(0.825 * vix1d, 0.825 * vix1d * 1.03);
        const sigMed = Math.max(sigMedRaw, floor);
        const sigShort = Math.max(sigShortRaw, floor);
        const tauWall = tauWallFromMinutes(minsET);
        const tauEff = tauEffFromMinutes(minsET);
        const chain = buildChain(spot, vix1d * 1.03, tauWall, preset);

        // Exit evaluation
        if (pos) {
          const right = pos.dir === "YES" ? "P" : "C";
          const sLeg = chain.find((q) => q.right === right && q.strike === pos.kShort);
          const lLeg = chain.find((q) => q.right === right && q.strike === pos.kLong);
          if (sLeg && lLeg) {
            const closeMid = Math.max(0, sLeg.mid - lLeg.mid);
            const closeNat = Math.max(0, sLeg.ask - lLeg.bid);
            const spNorm = (sLeg.ask - sLeg.bid + (lLeg.ask - lLeg.bid)) / pos.width;
            const deltaBreach = Math.min(0.0035, Math.max(0.001, (0.15 * pos.sigMed) / Math.sqrt(252)));
            const inBreach =
              pos.dir === "YES"
                ? spot <= pos.k2 * (1 - deltaBreach)
                : spot >= pos.k1 * (1 + deltaBreach);
            const pinThresh = Math.max(1.5 * pos.width, 0.0035 * spot);
            const inPin = Math.abs(spot - pos.kShort) < pinThresh;

            let exitReason = null;
            let exitDebit = 0;
            if (closeMid <= pos.tpDebit) {
              exitReason = "TAKE_PROFIT";
              exitDebit = Math.min(pos.tpDebit, closeNat);
            } else if (inBreach && spNorm <= 0.08 && pos.width - closeNat >= 0.05 * pos.width) {
              exitReason = "BREACH_SL";
              exitDebit = closeNat;
            } else if (minsET >= 945) {
              if (!preset.isCashSettled) {
                exitReason = "MANDATORY_PRE_CLOSE";
                exitDebit = closeNat;
              } else if (inPin) {
                exitReason = "EOD_PIN_GUARD";
                exitDebit = closeNat;
              }
            }

            if (exitReason) {
              const exitFee = pos.contracts * 2 * preset.feePerLeg;
              const pnl =
                pos.contracts * preset.multiplier * (pos.entryCredit - exitDebit) -
                pos.entryFee -
                exitFee;
              equity += pnl;
              trades.push({ ...pos, exitDay: day - warmup + 1, exitReason, exitDebit, pnl });
              predProbs.push(pos.vStage);
              realizedWins.push(pnl > 0 ? 1 : 0);
              pos = null;
            }
          }
        }

        // Entry evaluation (Table 1 cascade)
        if (!pos && entriesToday === 0 && !isExDivDay && spot !== sOpen) {
          const dir = spot > sOpen ? "YES" : "NO";
          const path = [sOpen, ...todayCloses];
          let tv = 0;
          for (let i = 1; i < path.length; i++) tv += Math.abs(path[i] - path[i - 1]);
          const er = tv > 0 ? Math.abs(spot - sOpen) / tv : 0;
          const sgn = dir === "YES" ? 1 : -1;
          const sameSide =
            todayCloses.filter((x) => (x > sOpen ? 1 : x < sOpen ? -1 : 0) === sgn).length /
            todayCloses.length;
          const rhoSigma = sigShort / Math.max(0.05, sigMed);
          const ret30m =
            todayCloses.length >= 2
              ? (spot - todayCloses[todayCloses.length - 2]) / todayCloses[todayCloses.length - 2]
              : 0;
          const sigDay = sigMed / Math.sqrt(252);

          const stages = [];
          if (minsET >= 645 && minsET <= 840 && er >= 0.38 && sameSide >= 0.8) {
            stages.push({
              name: "US-TR",
              pbsMin: 0.65,
              pbsMax: 0.88,
              minEdge: opts.trMinEdge,
              sigma: sigMed,
              bonus: opts.trBeta * er,
              cap: 0.97,
            });
          }
          if (
            minsET >= 600 &&
            minsET <= 690 &&
            Math.abs(ret30m) >= Math.max(0.0018, 0.2 * sigDay) &&
            ret30m * sgn > 0 &&
            er >= 0.25 &&
            sameSide >= 0.6
          ) {
            stages.push({
              name: "US-BO",
              pbsMin: 0.62,
              pbsMax: 0.85,
              minEdge: opts.boMinEdge,
              sigma: sigMed,
              bonus: 0.01,
              cap: 0.95,
            });
          }
          if (minsET >= 810 && minsET <= 900 && !inverted && rhoSigma <= 1.1) {
            stages.push({
              name: "US-CV",
              pbsMin: 0.8,
              pbsMax: 0.93,
              minEdge: opts.cvMinEdge,
              sigma: 0.6 * sigShort + 0.4 * sigMed,
              bonus: 0,
              cap: 0.99,
            });
          }

          const right = dir === "YES" ? "P" : "C";
          const byK = new Map(chain.filter((q) => q.right === right).map((q) => [q.strike, q]));
          let best = null;

          for (const st of stages) {
            for (const w of preset.widths) {
              if ((4 * preset.feePerLeg) / (preset.multiplier * w) > preset.maxRtFeeRatio + 1e-12) {
                continue;
              }
              for (const [k, q] of byK.entries()) {
                let k1, k2, sLeg, lLeg;
                if (dir === "YES") {
                  k2 = k;
                  k1 = k - w;
                  if (k2 >= spot || !byK.has(k1)) continue;
                  sLeg = q;
                  lLeg = byK.get(k1);
                } else {
                  k1 = k;
                  k2 = k + w;
                  if (k1 <= spot || !byK.has(k2)) continue;
                  sLeg = q;
                  lLeg = byK.get(k2);
                }
                const crMid = sLeg.mid - lLeg.mid;
                const crNat = sLeg.bid - lLeg.ask;
                if (crMid <= 0 || crMid >= w) continue;
                const spNorm = (sLeg.ask - sLeg.bid + (lLeg.ask - lLeg.bid)) / w;
                if (spNorm > 0.04) continue;

                const kMid = 0.5 * (k1 + k2);
                const pAbove = normCdf(bsD2(spot, kMid, st.sigma, tauWall));
                const pBs = dir === "YES" ? pAbove : 1 - pAbove;
                if (pBs < st.pbsMin || pBs > st.pbsMax) continue;

                const vTrue = vTrueSpread(spot, k1, k2, st.sigma, tauEff, dir, 4.0, 7.0);
                const vStage = Math.min(st.cap, vTrue + st.bonus);
                const cMid = effectiveCost(crMid, w, preset, true);
                if (vStage - cMid < st.minEdge) continue;

                const vEff = Math.min(vStage, cMid + 0.07);
                const fStar = Math.max(0, (vEff - cMid) / (1 - cMid));
                const kappa = inverted ? opts.kappa * 0.5 : opts.kappa;
                const fAlloc = Math.min(0.12, kappa * fStar);
                const g = expectedLogGrowth(vStage, cMid, fAlloc);
                if (g <= 0) continue;

                if (!best || g > best.g) {
                  best = {
                    stage: st.name,
                    dir,
                    k1,
                    k2,
                    kShort: dir === "YES" ? k2 : k1,
                    kLong: dir === "YES" ? k1 : k2,
                    width: w,
                    crMid,
                    crNat,
                    cMid,
                    vStage,
                    fAlloc,
                    g,
                    sigMed,
                  };
                }
              }
            }
            if (best) break;
          }

          if (best) {
            const riskPerCt = preset.multiplier * best.width * best.cMid;
            const nEq = Math.floor((equity * best.fAlloc) / riskPerCt);
            const nBp = Math.floor((equity * 2.0) / riskPerCt);
            const contracts = Math.max(0, Math.min(nEq, nBp, 20));
            if (contracts > 0) {
              const fillCredit = Math.max(
                preset.tickLow,
                best.crMid - opts.slippage * (best.crMid - best.crNat)
              );
              const entryFee = contracts * 2 * preset.feePerLeg;
              const tpDebit = roundTick(Math.max(preset.tickLow, best.width * (1 - 0.945)), preset);
              pos = {
                day: day - warmup + 1,
                stage: best.stage,
                dir: best.dir,
                k1: best.k1,
                k2: best.k2,
                kShort: best.kShort,
                kLong: best.kLong,
                width: best.width,
                contracts,
                entryCredit: fillCredit,
                entryFee,
                tpDebit,
                sigMed: best.sigMed,
                vix,
                vStage: best.vStage,
              };
              entriesToday = 1;
            }
          }
        }
      }

      // 16:00 ET cash settlement
      if (pos) {
        const piYes = Math.min(1, Math.max(0, (spot - pos.k1) / pos.width));
        const pi = pos.dir === "YES" ? piYes : 1 - piYes;
        const settleDebit = pos.width * (1 - pi);
        const pnl = pos.contracts * preset.multiplier * (pos.entryCredit - settleDebit) - pos.entryFee;
        equity += pnl;
        trades.push({
          ...pos,
          exitDay: day - warmup + 1,
          exitReason: "CASH_SETTLEMENT",
          exitDebit: settleDebit,
          pnl,
        });
        predProbs.push(pos.vStage);
        realizedWins.push(pnl > 0 ? 1 : 0);
      }

      if (day >= warmup) equityCurve.push(equity);
    }

    // Metrics
    let peak = equityCurve[0];
    let mdd = 0;
    const ddCurve = equityCurve.map((eq) => {
      if (eq > peak) peak = eq;
      const dd = peak > 0 ? (peak - eq) / peak : 0;
      if (dd > mdd) mdd = dd;
      return -dd * 100;
    });

    const totalRet = (equity - opts.equity) / opts.equity;
    const cagr = equity > 0 ? Math.pow(equity / opts.equity, 252 / nDays) - 1 : -1;
    const dailyRets = [];
    for (let i = 1; i < equityCurve.length; i++) {
      if (equityCurve[i - 1] > 0) {
        dailyRets.push((equityCurve[i] - equityCurve[i - 1]) / equityCurve[i - 1]);
      }
    }
    const meanR = dailyRets.reduce((a, b) => a + b, 0) / Math.max(1, dailyRets.length);
    const varR =
      dailyRets.reduce((a, b) => a + Math.pow(b - meanR, 2), 0) / Math.max(1, dailyRets.length - 1);
    const annVol = Math.sqrt(varR * 252);
    const calmar = mdd > 1e-9 ? cagr / mdd : cagr > 0 ? 99 : 0;
    const sharpe = annVol > 1e-9 ? cagr / annVol : cagr > 0 ? 99 : 0;
    const wins = trades.filter((t) => t.pnl > 0).length;
    const winRate = trades.length ? wins / trades.length : 0;
    const brier = predProbs.length
      ? predProbs.reduce((acc, p, i) => acc + Math.pow(p - realizedWins[i], 2), 0) / predProbs.length
      : null;

    return {
      initialEquity: opts.equity,
      finalEquity: equity,
      totalRet,
      cagr,
      mdd,
      annVol,
      calmar,
      sharpe,
      winRate,
      brier,
      trades,
      equityCurve,
      ddCurve,
      predProbs,
      realizedWins,
    };
  }

  /* ------------------------------------------------------------------
   * 5. Interactive SVG Chart Helpers (Crosshair + Floating Tooltip)
   * ------------------------------------------------------------------ */
  function mountInteractiveLineChart(container, values, opts) {
    if (!container) return;
    if (!values.length) {
      container.innerHTML = "<p class='muted'>데이터 없음</p>";
      return;
    }
    const { color, fillColor, yFmt, zeroLine, labelFn } = opts;
    const W = 540, H = 205, padL = 58, padR = 14, padT = 14, padB = 26;
    const minV = Math.min(...values, zeroLine !== undefined ? zeroLine : Infinity);
    const maxV = Math.max(...values, zeroLine !== undefined ? zeroLine : -Infinity);
    const span = Math.max(1e-6, maxV - minV);
    const sx = (i) => padL + (i / Math.max(1, values.length - 1)) * (W - padL - padR);
    const sy = (v) => padT + (1 - (v - minV) / span) * (H - padT - padB);

    const pts = values.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
    const baseY = zeroLine !== undefined ? sy(zeroLine) : H - padB;
    const areaPts = `${sx(0).toFixed(1)},${baseY.toFixed(1)} ${pts} ${sx(values.length - 1).toFixed(1)},${baseY.toFixed(1)}`;

    let grid = "";
    for (let g = 0; g <= 4; g++) {
      const val = minV + (span * g) / 4;
      const y = sy(val);
      grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3,3" />`;
      grid += `<text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-soft)">${yFmt(val)}</text>`;
    }

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="인터랙티브 시계열 차트">
        ${grid}
        <polygon points="${areaPts}" fill="${fillColor}" />
        <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" />
        <line class="ch-line" x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="var(--text-soft)" stroke-dasharray="3,2" stroke-width="1" style="display:none;" />
        <circle class="ch-dot" cx="0" cy="0" r="4.2" fill="${color}" stroke="var(--surface)" stroke-width="2" style="display:none;" />
      </svg>
      <div class="chart-tooltip" hidden></div>
    `;

    const svg = container.querySelector("svg");
    const chLine = svg.querySelector(".ch-line");
    const chDot = svg.querySelector(".ch-dot");
    const tip = container.querySelector(".chart-tooltip");

    svg.addEventListener("pointermove", (ev) => {
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      const relX = ((ev.clientX - rect.left) / rect.width) * W;
      const frac = Math.min(1, Math.max(0, (relX - padL) / (W - padL - padR)));
      const idx = Math.round(frac * (values.length - 1));
      const xPos = sx(idx);
      const yPos = sy(values[idx]);

      chLine.setAttribute("x1", xPos.toFixed(1));
      chLine.setAttribute("x2", xPos.toFixed(1));
      chLine.style.display = "";
      chDot.setAttribute("cx", xPos.toFixed(1));
      chDot.setAttribute("cy", yPos.toFixed(1));
      chDot.style.display = "";

      tip.innerHTML = labelFn ? labelFn(idx, values[idx]) : `<strong>${yFmt(values[idx])}</strong>`;
      tip.hidden = false;
      const pxLeft = (xPos / W) * rect.width;
      const pxTop = (yPos / H) * rect.height;
      tip.style.left = `${Math.min(rect.width - 70, Math.max(70, pxLeft))}px`;
      tip.style.top = `${Math.max(40, pxTop)}px`;
    });

    svg.addEventListener("pointerleave", () => {
      chLine.style.display = "none";
      chDot.style.display = "none";
      tip.hidden = true;
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("lab-toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2200);
  }

  /* ------------------------------------------------------------------
   * 6. UI State & Controllers
   * ------------------------------------------------------------------ */
  let activePreset = "spx";
  let lastBacktest = null;
  let bestTuneParams = null;

  const $ = (id) => document.getElementById(id);

  function applyPreset(key) {
    activePreset = key;
    const p = PRESETS[key];
    document.querySelectorAll(".preset-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.preset === key);
    });
    $("active-preset-badge").textContent = p.label;
    $("bt-equity").value = p.defaultEquity;
    $("tn-equity").value = p.defaultEquity;
    $("pr-spot").value = p.defaultSpot;
    $("pr-kshort").value = p.defaultKShort;
    $("pr-width").value = p.defaultWidth;
    $("pr-cr").value = p.defaultCredit;
    $("pr-fee").value = p.feePerLeg;
    $("pr-equity").value = p.defaultEquity;
    renderTable2();
    renderPricer();
    executeBacktest();
  }

  function executeBacktest() {
    const opts = {
      presetKey: activePreset,
      days: Number($("bt-days").value) || 90,
      equity: Number($("bt-equity").value) || 15000,
      slippage: (Number($("bt-slip").value) || 35) / 100,
      seed: Number($("bt-seed").value) || 42,
      trMinEdge: Number($("in-tr-edge").value),
      boMinEdge: Number($("in-bo-edge").value),
      cvMinEdge: Number($("in-cv-edge").value),
      trBeta: bestTuneParams ? bestTuneParams.tr_beta : 0.015,
      kappa: Number($("in-kappa").value),
    };
    const res = runBacktest(opts);
    lastBacktest = res;

    $("bt-kpis").innerHTML = [
      ["최종 자본", `$${res.finalEquity.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, `${res.totalRet >= 0 ? "+" : ""}${(res.totalRet * 100).toFixed(2)}%`],
      ["연환산 CAGR", `${res.cagr >= 0 ? "+" : ""}${(res.cagr * 100).toFixed(1)}%`, `Sharpe ${res.sharpe.toFixed(2)}`],
      ["최대 낙폭 (MDD)", `${(res.mdd * 100).toFixed(2)}%`, `Calmar ${res.calmar.toFixed(2)}`],
      ["총 거래 / 승률", `${res.trades.length}회`, `승률 ${(res.winRate * 100).toFixed(1)}%`],
      ["Brier Score", res.brier !== null ? res.brier.toFixed(4) : "N/A", "낮을수록 캘리브레이션 우수"],
    ]
      .map(
        ([lbl, val, sub]) =>
          `<div class="kpi"><span class="kpi-label">${lbl}</span><span class="kpi-val">${val}</span><span class="kpi-sub">${sub}</span></div>`
      )
      .join("");

    mountInteractiveLineChart($("eq-chart"), res.equityCurve, {
      color: "var(--accent)",
      fillColor: "rgba(29,78,216,0.12)",
      yFmt: (v) => "$" + Math.round(v).toLocaleString(),
      zeroLine: res.initialEquity,
      labelFn: (idx, v) => {
        const ret = ((v - res.initialEquity) / res.initialEquity) * 100;
        return `<strong>Day ${idx}</strong><br/>자본 $${Math.round(v).toLocaleString()} (${ret >= 0 ? "+" : ""}${ret.toFixed(2)}%)`;
      },
    });
    mountInteractiveLineChart($("dd-chart"), res.ddCurve, {
      color: "var(--bad)",
      fillColor: "rgba(185,28,28,0.14)",
      yFmt: (v) => v.toFixed(1) + "%",
      zeroLine: 0,
      labelFn: (idx, v) => `<strong>Day ${idx}</strong><br/>낙폭 ${v.toFixed(2)}%`,
    });

    // VIX regime breakdown
    const regMap = { "VIX<15": [], "VIX 15-22": [], "VIX>22": [] };
    for (const tr of res.trades) {
      const vp = tr.vix * 100;
      const k = vp < 15 ? "VIX<15" : vp <= 22 ? "VIX 15-22" : "VIX>22";
      regMap[k].push(tr.pnl);
    }
    $("regime-table").innerHTML = `<table><thead><tr><th>VIX 레짐</th><th>거래수</th><th>승률</th><th>합산 손익</th></tr></thead><tbody>${Object.entries(
      regMap
    )
      .map(([k, arr]) => {
        const w = arr.filter((x) => x > 0).length;
        const sum = arr.reduce((a, b) => a + b, 0);
        return `<tr><td><strong>${k}</strong></td><td class="mono">${arr.length}</td><td class="mono">${arr.length ? ((w / arr.length) * 100).toFixed(1) + "%" : "-"}</td><td class="mono ${sum >= 0 ? "status-ok" : "status-bad"}">${sum >= 0 ? "+" : ""}$${sum.toFixed(2)}</td></tr>`;
      })
      .join("")}</tbody></table>`;

    // Calibration bins
    const bins = [[], [], [], [], []];
    res.predProbs.forEach((p, i) => {
      const idx = Math.min(4, Math.max(0, Math.floor(p * 5)));
      bins[idx].push([p, res.realizedWins[i]]);
    });
    $("calib-table").innerHTML = `<table><thead><tr><th>예측 구간</th><th>표본</th><th>평균 예측</th><th>실제 승률</th></tr></thead><tbody>${bins
      .map((b, i) => {
        if (!b.length) return "";
        const mp = b.reduce((a, x) => a + x[0], 0) / b.length;
        const my = b.reduce((a, x) => a + x[1], 0) / b.length;
        return `<tr><td class="mono">${i * 20}%–${(i + 1) * 20}%</td><td class="mono">${b.length}</td><td class="mono">${(mp * 100).toFixed(1)}%</td><td class="mono">${(my * 100).toFixed(1)}%</td></tr>`;
      })
      .join("")}</tbody></table>`;

    const stCounts = {};
    const exCounts = {};
    for (const tr of res.trades) {
      stCounts[tr.stage] = (stCounts[tr.stage] || 0) + 1;
      exCounts[tr.exitReason] = (exCounts[tr.exitReason] || 0) + 1;
    }
    $("stage-exit-pills").innerHTML = [
      ...Object.entries(stCounts).map(([k, v]) => `<span class="badge">${k}: ${v}</span>`),
      ...Object.entries(exCounts).map(([k, v]) => `<span class="badge warn">${k}: ${v}</span>`),
    ].join("");

    renderTradeLog();
  }

  function renderTradeLog() {
    if (!lastBacktest) return;
    const stFilter = $("log-filter-stage") ? $("log-filter-stage").value : "ALL";
    const exFilter = $("log-filter-exit") ? $("log-filter-exit").value : "ALL";
    const outFilter = $("log-filter-outcome") ? $("log-filter-outcome").value : "ALL";
    const sortBy = $("log-sort") ? $("log-sort").value : "recent";

    let items = lastBacktest.trades.slice();
    if (stFilter !== "ALL") items = items.filter((t) => t.stage === stFilter);
    if (exFilter !== "ALL") items = items.filter((t) => t.exitReason === exFilter);
    if (outFilter === "WIN") items = items.filter((t) => t.pnl > 0);
    if (outFilter === "LOSS") items = items.filter((t) => t.pnl <= 0);

    if (sortBy === "pnl_desc") items.sort((a, b) => b.pnl - a.pnl);
    else if (sortBy === "pnl_asc") items.sort((a, b) => a.pnl - b.pnl);
    else items.reverse();

    if ($("log-match-count")) $("log-match-count").textContent = `${items.length}건`;
    if ($("trade-detail-bar")) $("trade-detail-bar").hidden = true;

    const shown = items.slice(0, 30);
    $("trade-log-table").innerHTML = shown.length
      ? `<table><thead><tr><th>Day</th><th>스테이지</th><th>전략</th><th>행사가 (K1/K2)</th><th>계약</th><th>진입 크레딧</th><th>청산 사유</th><th>순손익 ($)</th></tr></thead><tbody>${shown
          .map(
            (t, idx) =>
              `<tr class="log-row" data-log-idx="${idx}"><td class="mono">D+${t.day}</td><td><span class="badge">${t.stage}</span></td><td>${t.dir === "YES" ? "Bull Put" : "Bear Call"}</td><td class="mono">${t.k1}/${t.k2}</td><td class="mono">${t.contracts}</td><td class="mono">$${t.entryCredit.toFixed(2)}</td><td>${t.exitReason}</td><td class="mono ${t.pnl >= 0 ? "status-ok" : "status-bad"}">${t.pnl >= 0 ? "+" : ""}$${t.pnl.toFixed(2)}</td></tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="muted" style="padding:12px;">필터 조건에 해당하는 체결 기록이 없습니다.</p>`;

    $("trade-log-table").querySelectorAll(".log-row").forEach((tr) => {
      tr.addEventListener("click", () => {
        $("trade-log-table").querySelectorAll(".log-row").forEach((r) => r.classList.remove("selected"));
        tr.classList.add("selected");
        const t = shown[Number(tr.dataset.logIdx)];
        const bar = $("trade-detail-bar");
        if (!t || !bar) return;
        bar.hidden = false;
        bar.innerHTML = `
          <span><strong>D+${t.day} 상세</strong></span>
          <span>스테이지: <strong>${t.stage}</strong></span>
          <span>행사가: <strong class="mono">${t.k1}/${t.k2} (W=${t.width})</strong></span>
          <span>예측 V_stage: <strong class="mono">${(t.vStage * 100).toFixed(1)}%</strong></span>
          <span>진입 VIX: <strong class="mono">${(t.vix * 100).toFixed(1)}</strong></span>
          <span>진입/청산: <strong class="mono">$${t.entryCredit.toFixed(2)} → $${t.exitDebit.toFixed(2)}</strong></span>
          <span class="${t.pnl >= 0 ? "status-ok" : "status-bad"}">순손익: <strong>${t.pnl >= 0 ? "+" : ""}$${t.pnl.toFixed(2)}</strong></span>
        `;
      });
    });
  }

  function parseMinutesET(str) {
    const m = /^(\d{1,2}):(\d{2})$/.exec((str || "").trim());
    if (!m) return 690;
    return Math.min(959, Math.max(570, Number(m[1]) * 60 + Number(m[2])));
  }

  function renderPricer() {
    const preset = PRESETS[activePreset];
    const dir = $("pr-dir").value;
    const spot = Number($("pr-spot").value) || preset.defaultSpot;
    const kShort = Number($("pr-kshort").value) || preset.defaultKShort;
    const width = Math.max(1, Number($("pr-width").value) || preset.defaultWidth);
    const k1 = dir === "YES" ? kShort - width : kShort;
    const k2 = dir === "YES" ? kShort : kShort + width;
    const cr = Math.max(0.01, Number($("pr-cr").value) || preset.defaultCredit);
    const sp = Math.max(0, Number($("pr-spread").value) || 0.1);
    const fee = Math.max(0, Number($("pr-fee").value) || preset.feePerLeg);
    const mins = parseMinutesET($("pr-time").value);
    const sigma = (Number($("pr-vol").value) || 16) / 100;
    const nuD = Number($("pr-nud").value) || 4.0;
    const nuU = Number($("pr-nuu").value) || 7.0;
    const equity = Number($("pr-equity").value) || preset.defaultEquity;

    const customPreset = { ...preset, feePerLeg: fee };
    const pMkt = 1 - cr / width;
    const rtFee = (4 * fee) / (preset.multiplier * width);
    const cRt = effectiveCost(cr, width, customPreset, true);
    const tauWall = tauWallFromMinutes(mins);
    const tauEff = tauEffFromMinutes(mins);
    const kMid = 0.5 * (k1 + k2);
    const pBsAbove = normCdf(bsD2(spot, kMid, sigma, tauWall));
    const pBs = dir === "YES" ? pBsAbove : 1 - pBsAbove;
    const vTrue = vTrueSpread(spot, k1, k2, sigma, tauEff, dir, nuD, nuU);
    const edge = vTrue - cRt;
    const vEff = Math.min(vTrue, cRt + 0.07);
    const fStar = Math.max(0, (vEff - cRt) / Math.max(1e-6, 1 - cRt));
    const fAlloc = Math.min(0.12, 0.3 * fStar);
    const g = expectedLogGrowth(vTrue, cRt, fAlloc);
    const riskCt = preset.multiplier * width * cRt;
    const contracts = riskCt > 0 ? Math.floor((equity * fAlloc) / riskCt) : 0;

    $("pricer-kpis").innerHTML = [
      ["정규화 단가 p_mkt / 실질 c", `${pMkt.toFixed(4)} / ${cRt.toFixed(4)}`, `왕복 수수료 ${(rtFee * 100).toFixed(2)}%p`],
      ["P_BS(K_mid) vs V_true", `${(pBs * 100).toFixed(2)}% / ${(vTrue * 100).toFixed(2)}%`, `엣지 ${(edge * 100 >= 0 ? "+" : "")}${(edge * 100).toFixed(2)}%p`],
      ["이산 켈리 배분 f / 수량 N", `${(fAlloc * 100).toFixed(2)}% / ${contracts}계약`, contracts === 0 ? "N=0 (올림 금지 · 진입 생략)" : `1계약 위험 $${riskCt.toFixed(0)}`],
      ["기대 로그 성장률 G", `${(g * 10000).toFixed(2)} bps`, `τ_eff ${(tauEff * 252 * 100).toFixed(1)}% vs 시계 ${(tauWall * 252 * 100).toFixed(1)}%`],
    ]
      .map(
        ([l, v, s]) =>
          `<div class="kpi"><span class="kpi-label">${l}</span><span class="kpi-val">${v}</span><span class="kpi-sub">${s}</span></div>`
      )
      .join("");

    // Rules table
    const minWidthOk = rtFee <= preset.maxRtFeeRatio + 1e-12;
    const spNorm = sp / width;
    const liqOk = spNorm <= 0.04 && vTrue > cRt;
    const iocOk = spNorm <= 0.008 && edge >= 0.04;
    const tpDebit = roundTick(Math.max(preset.tickLow, width * (1 - 0.945)), preset);
    const deltaB = Math.min(0.0035, Math.max(0.001, (0.15 * sigma) / Math.sqrt(252)));
    const breachPx = dir === "YES" ? k2 * (1 - deltaB) : k1 * (1 + deltaB);
    const pinDist = Math.max(1.5 * width, 0.0035 * spot);

    $("pricer-rules-table").innerHTML = `<table><thead><tr><th>규칙</th><th>계산값</th><th>판정</th></tr></thead><tbody>
      <tr><td>식 (3) 최소 폭 조건</td><td class="mono">${(rtFee * 100).toFixed(3)}%p &le; ${(preset.maxRtFeeRatio * 100).toFixed(1)}%p</td><td class="${minWidthOk ? "status-ok" : "status-bad"}">${minWidthOk ? "통과" : "폭 부족"}</td></tr>
      <tr><td>식 (12) 유동성 게이트</td><td class="mono">sp_norm = ${spNorm.toFixed(4)}</td><td class="${liqOk ? "status-ok" : "status-bad"}">${liqOk ? "통과" : "차단"}</td></tr>
      <tr><td>5.2절 Cboe COB 주문방식</td><td class="mono">${iocOk ? "자연가 IOC" : "미드 대기 + 1틱 리프라이싱"}</td><td class="status-ok">원자적 콤보</td></tr>
      <tr><td>식 (16) 조기 익절 TP 지정가</td><td class="mono">Debit $${tpDebit.toFixed(2)} (θ=0.945)</td><td>GTC 배치</td></tr>
      <tr><td>식 (17) Breach SL 이탈선</td><td class="mono">${breachPx.toFixed(2)} (δ=${(deltaB * 100).toFixed(2)}%)</td><td>3–5분 연속 확인</td></tr>
      <tr><td>식 (18) 15:50 EOD 핀 가드</td><td class="mono">K_short ± ${pinDist.toFixed(1)}pt</td><td>${preset.isCashSettled ? "핀 구역 시 청산" : "무조건 강제 청산"}</td></tr>
    </tbody></table>`;

    // Live OTM strike validation
    const otmAlert = $("pricer-otm-alert");
    const isOtmValid = dir === "YES" ? kShort < spot : kShort > spot;
    if (otmAlert) {
      otmAlert.hidden = isOtmValid;
      if (!isOtmValid) {
        $("pricer-otm-msg").textContent =
          dir === "YES"
            ? `Bull Put은 외가격(K_short < S_t=${spot})이어야 합니다. 현재 K_short=${kShort}는 내가격(ITM)입니다.`
            : `Bear Call은 외가격(K_short > S_t=${spot})이어야 합니다. 현재 K_short=${kShort}는 내가격(ITM)입니다.`;
      }
    }

    // Payoff SVG (interactive)
    const lo = Math.min(k1, spot) - width * 2.5;
    const hi = Math.max(k2, spot) + width * 2.5;
    const spots = [];
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const s = lo + ((hi - lo) * i) / 40;
      const piY = Math.min(1, Math.max(0, (s - k1) / width));
      const pi = dir === "YES" ? piY : 1 - piY;
      const pnl = (cr - width * (1 - pi)) * preset.multiplier;
      spots.push(s);
      pts.push(pnl);
    }
    mountInteractiveLineChart($("payoff-chart"), pts, {
      color: "var(--good)",
      fillColor: "rgba(21,128,61,0.12)",
      yFmt: (v) => (v >= 0 ? "+" : "") + "$" + Math.round(v),
      zeroLine: 0,
      labelFn: (idx, v) =>
        `<strong>만기 S_T = ${spots[idx].toFixed(1)}</strong><br/>1계약 손익: ${v >= 0 ? "+" : ""}$${Math.round(v)}`,
    });
  }

  function renderTable2() {
    const p = PRESETS[activePreset];
    $("table2-wrap").innerHTML = `<table><thead><tr><th>스프레드 폭 (W)</th><th>1계약 최대 위험 (p_mkt=0.85)</th><th>f_max=10% 최소 자본</th><th>f_max=15% 최소 자본</th></tr></thead><tbody>${p.widths
      .map((w) => {
        const risk = p.multiplier * w * 0.85;
        return `<tr><td class="mono"><strong>${p.symbol} ${w}pt</strong></td><td class="mono">$${risk.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td><td class="mono">$${(risk / 0.1).toLocaleString(undefined, { maximumFractionDigits: 0 })}</td><td class="mono">$${(risk / 0.15).toLocaleString(undefined, { maximumFractionDigits: 0 })}</td></tr>`;
      })
      .join("")}</tbody></table>`;
  }

  function runTuner() {
    const obj = $("tn-obj").value;
    const days = Number($("tn-days").value) || 40;
    const equity = Number($("tn-equity").value) || 15000;
    const seed = Number($("tn-seed").value) || 42;
    const trEdges = [0.03, 0.035, 0.04];
    const boEdges = [0.025, 0.03];
    const cvEdges = [0.025, 0.03];
    const trBetas = [0.005, 0.02];

    const trials = [];
    for (const te of trEdges) {
      for (const be of boEdges) {
        for (const ce of cvEdges) {
          for (const tb of trBetas) {
            const res = runBacktest({
              presetKey: activePreset,
              days,
              equity,
              slippage: 0.35,
              seed,
              trMinEdge: te,
              boMinEdge: be,
              cvMinEdge: ce,
              trBeta: tb,
              kappa: 0.3,
            });
            const raw = obj === "calmar" ? res.calmar : res.sharpe;
            const score = res.trades.length >= 4 ? raw : -999;
            trials.push({
              params: { tr_min_edge: te, bo_min_edge: be, cv_min_edge: ce, tr_beta: tb },
              score,
              cagr: res.cagr,
              mdd: res.mdd,
              trades: res.trades.length,
              winRate: res.winRate,
            });
          }
        }
      }
    }
    trials.sort((a, b) => b.score - a.score);
    bestTuneParams = trials[0] ? trials[0].params : null;
    $("btn-apply-best").disabled = !bestTuneParams;

    $("tune-table").innerHTML = `<table><thead><tr><th>순위</th><th>${obj.toUpperCase()}</th><th>CAGR</th><th>MDD</th><th>거래수</th><th>승률</th><th>파라미터</th></tr></thead><tbody>${trials
      .slice(0, 10)
      .map(
        (t, idx) =>
          `<tr><td class="mono">#${idx + 1}</td><td class="mono status-ok">${t.score.toFixed(2)}</td><td class="mono">${(t.cagr * 100).toFixed(1)}%</td><td class="mono">${(t.mdd * 100).toFixed(1)}%</td><td class="mono">${t.trades}</td><td class="mono">${(t.winRate * 100).toFixed(1)}%</td><td class="mono">tr=${t.params.tr_min_edge}, bo=${t.params.bo_min_edge}, cv=${t.params.cv_min_edge}, β=${t.params.tr_beta}</td></tr>`
      )
      .join("")}</tbody></table>`;
  }

  function renderClockAndCob() {
    const mins = Number($("clock-minute").value) || 690;
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    $("v-clock-time").textContent = `${hh}:${mm} ET`;

    const tWall = tauWallFromMinutes(mins) * 252 * 100;
    const tEff = tauEffFromMinutes(mins) * 252 * 100;
    $("clock-kpis").innerHTML = `
      <div class="kpi"><span class="kpi-label">시계 잔여 비율 (τ_wall)</span><span class="kpi-val">${tWall.toFixed(1)}%</span></div>
      <div class="kpi"><span class="kpi-label">분산 시계 잔여 (τ_eff)</span><span class="kpi-val">${tEff.toFixed(1)}%</span></div>
      <div class="kpi"><span class="kpi-label">비율 차이 (τ_eff − τ_wall)</span><span class="kpi-val">${(tEff - tWall >= 0 ? "+" : "")}${(tEff - tWall).toFixed(1)}%p</span></div>
    `;

    const W = 540, H = 170, padL = 32, padR = 10, padT = 12, padB = 22;
    const maxW = Math.max(...U_WEIGHTS);
    const bw = (W - padL - padR) / 26;
    const barsSvg = U_WEIGHTS.map((w, b) => {
      const start = 570 + b * 15;
      const elapsed = mins >= start + 15;
      const h = (w / maxW) * (H - padT - padB);
      const x = padL + b * bw + 1;
      const y = H - padB - h;
      const fill = elapsed ? "var(--border)" : "var(--accent)";
      const sh = String(Math.floor(start / 60)).padStart(2, "0");
      const sm = String(start % 60).padStart(2, "0");
      const eh = String(Math.floor((start + 15) / 60)).padStart(2, "0");
      const em = String((start + 15) % 60).padStart(2, "0");
      return `<rect class="clock-bar" data-min="${start}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" rx="2" style="cursor:pointer;"><title>${sh}:${sm}–${eh}:${em} ET · 분산 비중 ${(w * 100).toFixed(2)}% (클릭하여 이동)</title></rect>`;
    }).join("");
    $("clock-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}">${barsSvg}<text x="${padL}" y="${H - 5}" font-size="10" fill="var(--text-soft)">09:30 ET</text><text x="${W / 2}" y="${H - 5}" text-anchor="middle" font-size="10" fill="var(--text-soft)">12:45 ET</text><text x="${W - padR}" y="${H - 5}" text-anchor="end" font-size="10" fill="var(--text-soft)">16:00 ET</text></svg>`;
    $("clock-chart").querySelectorAll(".clock-bar").forEach((bar) => {
      bar.addEventListener("click", () => {
        $("clock-minute").value = bar.dataset.min;
        renderClockAndCob();
      });
    });

    const mid = Number($("cob-mid").value) || 1.55;
    const minCr = Number($("cob-min").value) || 1.4;
    const scen = $("cob-scenario").value;
    const tick = PRESETS[activePreset].tickLow;
    let rows = [];
    if (scen === "natural_ioc") {
      rows = [
        ["t = 0s", "자연가 IOC 조건 충족 (sp_norm <= 0.008, 엣지 여유 +0.010)", `$${(mid - tick).toFixed(2)}`, "즉시 전량 체결"],
        ["t = 1s", "식 (16) 조기 익절 GTC 콤보 매수 주문 자동 배치", "TP GTC", "포지션 감시 시작"],
      ];
    } else if (scen === "soft_breach") {
      rows = [
        ["t = 0s", "미드 크레딧 패시브 COB 지정가 전송", `$${mid.toFixed(2)}`, "대기"],
        ["t = 30s", "미체결 → 1틱 하향 리프라이싱 (Step 1/3)", `$${Math.max(minCr, mid - tick).toFixed(2)}`, "대기"],
        ["t = 42s", "엣지 경계값 -0.006 이탈 감지 (유예 타이머 시작)", `$${Math.max(minCr, mid - tick).toFixed(2)}`, "보류 (15초 확인)"],
        ["t = 57s", "15초 연속 이탈 확정 → 주문 취소 & 60초 쿨다운", "-", "CANCEL_SOFT_BREACH"],
      ];
    } else if (scen === "reversal") {
      rows = [
        ["t = 0s", "미드 크레딧 패시브 COB 지정가 전송", `$${mid.toFixed(2)}`, "대기"],
        ["t = 14s", "SPX가 S_open 반대편으로 방향 반전", "-", "즉시 취소 (CANCEL_DIRECTION_REVERSAL)"],
      ];
    } else {
      rows = [
        ["t = 0s", "미드 크레딧 패시브 COB 지정가 전송 (TTL 240s)", `$${mid.toFixed(2)}`, "대기"],
        ["t = 30s", "미체결 → 1틱 하향 리프라이싱 (Step 1/3)", `$${Math.max(minCr, mid - tick).toFixed(2)}`, "대기"],
        ["t = 60s", "미체결 → 1틱 하향 리프라이싱 (Step 2/3, Cr_min 준수)", `$${Math.max(minCr, mid - 2 * tick).toFixed(2)}`, "전량 체결"],
        ["t = 61s", "조기 익절 GTC 콤보 매수 + Breach SL 감시 활성화", "TP GTC", "운용 중"],
      ];
    }
    $("cob-timeline").innerHTML = `<table><thead><tr><th>시점</th><th>이벤트</th><th>지정가</th><th>상태</th></tr></thead><tbody>${rows
      .map((r) => `<tr><td class="mono">${r[0]}</td><td>${r[1]}</td><td class="mono">${r[2]}</td><td><strong>${r[3]}</strong></td></tr>`)
      .join("")}</tbody></table>`;
  }

  function exportCsv() {
    if (!lastBacktest || !lastBacktest.trades.length) return;
    const header = "day,stage,direction,k1,k2,contracts,entry_credit,exit_reason,exit_debit,realized_pnl\n";
    const body = lastBacktest.trades
      .map((t) =>
        [t.day, t.stage, t.dir, t.k1, t.k2, t.contracts, t.entryCredit.toFixed(4), t.exitReason, t.exitDebit.toFixed(4), t.pnl.toFixed(2)].join(",")
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spx-0dte-${activePreset}-trades.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ------------------------------------------------------------------
   * 7. Theme Sync & Event Bindings
   * ------------------------------------------------------------------ */
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("theme-btn").textContent = theme === "dark" ? "라이트" : "다크";
    try {
      localStorage.setItem("spx-0dte-theme", theme);
    } catch (_) {}
  }

  window.addEventListener("message", (ev) => {
    if (ev.data && ev.data.type === "hub-theme" && (ev.data.theme === "dark" || ev.data.theme === "light")) {
      setTheme(ev.data.theme);
    }
  });

  $("theme-btn").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach((p) => {
        p.hidden = p.id !== `tab-${btn.dataset.tab}`;
      });
    });
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  // Range labels
  [
    ["bt-slip", "v-bt-slip", (v) => v + "%"],
    ["in-tr-edge", "v-tr-edge", (v) => Number(v).toFixed(3)],
    ["in-bo-edge", "v-bo-edge", (v) => Number(v).toFixed(3)],
    ["in-cv-edge", "v-cv-edge", (v) => Number(v).toFixed(3)],
    ["in-kappa", "v-kappa", (v) => Number(v).toFixed(2)],
    ["pr-vol", "v-pr-vol", (v) => Number(v).toFixed(1) + "%"],
    ["pr-nud", "v-pr-nud", (v) => Number(v).toFixed(2)],
    ["pr-nuu", "v-pr-nuu", (v) => Number(v).toFixed(1)],
  ].forEach(([inId, outId, fmt]) => {
    $(inId).addEventListener("input", (e) => {
      $(outId).textContent = fmt(e.target.value);
    });
  });

  $("btn-run-bt").addEventListener("click", executeBacktest);
  $("btn-bt-random").addEventListener("click", () => {
    $("bt-seed").value = Math.floor(Math.random() * 90000) + 1;
    executeBacktest();
  });
  $("btn-export-csv").addEventListener("click", exportCsv);

  if ($("btn-share-config")) {
    $("btn-share-config").addEventListener("click", async () => {
      const params = new URLSearchParams({
        preset: activePreset,
        days: $("bt-days").value,
        equity: $("bt-equity").value,
        slip: $("bt-slip").value,
        seed: $("bt-seed").value,
        tr: $("in-tr-edge").value,
        bo: $("in-bo-edge").value,
        cv: $("in-cv-edge").value,
        k: $("in-kappa").value,
      });
      const shareUrl = `${location.origin}${location.pathname}?${params.toString()}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("현재 백테스트 설정 URL을 복사했습니다.");
      } catch (_) {
        showToast("URL 복사에 실패했습니다.");
      }
    });
  }

  ["log-filter-stage", "log-filter-exit", "log-filter-outcome", "log-sort"].forEach((id) => {
    if ($(id)) $(id).addEventListener("change", renderTradeLog);
  });

  if ($("btn-fix-otm")) {
    $("btn-fix-otm").addEventListener("click", () => {
      const preset = PRESETS[activePreset];
      const spot = Number($("pr-spot").value) || preset.defaultSpot;
      const dir = $("pr-dir").value;
      const offset = Math.max(preset.strikeStep * 2, Math.round((spot * 0.008) / preset.strikeStep) * preset.strikeStep);
      const nextK = dir === "YES" ? spot - offset : spot + offset;
      $("pr-kshort").value = Math.round(nextK / preset.strikeStep) * preset.strikeStep;
      renderPricer();
      showToast("적정 OTM 행사가로 자동 조정했습니다.");
    });
  }

  // Keyboard navigation for tablist (ArrowLeft / ArrowRight)
  const tabBtns = Array.from(document.querySelectorAll(".tab-btn"));
  tabBtns.forEach((btn, idx) => {
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const next = tabBtns[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabBtns.length) % tabBtns.length];
        next.focus();
        next.click();
      }
    });
  });

  // Restore state from URL query parameters if present
  const q = new URLSearchParams(location.search);
  if (q.get("preset") && PRESETS[q.get("preset")]) activePreset = q.get("preset");
  if (q.get("days")) $("bt-days").value = q.get("days");
  if (q.get("equity")) $("bt-equity").value = q.get("equity");
  if (q.get("slip")) { $("bt-slip").value = q.get("slip"); $("v-bt-slip").textContent = q.get("slip") + "%"; }
  if (q.get("seed")) $("bt-seed").value = q.get("seed");
  if (q.get("tr")) { $("in-tr-edge").value = q.get("tr"); $("v-tr-edge").textContent = Number(q.get("tr")).toFixed(3); }
  if (q.get("bo")) { $("in-bo-edge").value = q.get("bo"); $("v-bo-edge").textContent = Number(q.get("bo")).toFixed(3); }
  if (q.get("cv")) { $("in-cv-edge").value = q.get("cv"); $("v-cv-edge").textContent = Number(q.get("cv")).toFixed(3); }
  if (q.get("k")) { $("in-kappa").value = q.get("k"); $("v-kappa").textContent = Number(q.get("k")).toFixed(2); }

  ["pr-dir", "pr-spot", "pr-kshort", "pr-width", "pr-cr", "pr-spread", "pr-fee", "pr-time", "pr-vol", "pr-nud", "pr-nuu", "pr-equity"].forEach((id) => {
    $(id).addEventListener("input", renderPricer);
    $(id).addEventListener("change", renderPricer);
  });

  $("btn-run-tune").addEventListener("click", runTuner);
  $("btn-apply-best").addEventListener("click", () => {
    if (!bestTuneParams) return;
    $("in-tr-edge").value = bestTuneParams.tr_min_edge;
    $("v-tr-edge").textContent = bestTuneParams.tr_min_edge.toFixed(3);
    $("in-bo-edge").value = bestTuneParams.bo_min_edge;
    $("v-bo-edge").textContent = bestTuneParams.bo_min_edge.toFixed(3);
    $("in-cv-edge").value = bestTuneParams.cv_min_edge;
    $("v-cv-edge").textContent = bestTuneParams.cv_min_edge.toFixed(3);
    document.querySelector('[data-tab="bt"]').click();
    executeBacktest();
  });

  ["clock-minute", "cob-mid", "cob-min", "cob-scenario"].forEach((id) => {
    $(id).addEventListener("input", renderClockAndCob);
    $(id).addEventListener("change", renderClockAndCob);
  });

  // Init
  try {
    const saved = localStorage.getItem("spx-0dte-theme");
    if (saved === "dark" || saved === "light") setTheme(saved);
  } catch (_) {}
  renderTable2();
  renderPricer();
  renderClockAndCob();
  executeBacktest();
})();
