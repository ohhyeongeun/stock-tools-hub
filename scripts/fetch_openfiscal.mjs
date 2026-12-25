#!/usr/bin/env node
/**
 * OpenFiscal (열린재정) static snapshot fetcher for kr-policy-sim.
 * Zero external dependencies — uses standard Node 20 fetch().
 *
 * Root-cause notes from live probing:
 * - Previously used UZZ1112702001053 / QWGZK476252002533 returned ERROR-310 (service not found).
 * - Verified live services (return ERROR-290 on dummy key instead of ERROR-310):
 *     * TotalExpenditure5      (총지출 현황)
 *     * ExpendituresSettlement (세출 결산 현황)
 * - OpenFiscal can return HTTP 201 with text/html and double-encoded JSON strings.
 *
 * Usage:
 *   OPENFISCAL_API_KEY=... node scripts/fetch_openfiscal.mjs
 *   node scripts/fetch_openfiscal.mjs --demo
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, "../apps/kr-policy-sim/data/fiscal-latest.json");

const DEMO_FLAG = process.argv.includes("--demo");
const API_KEY = (process.env.OPENFISCAL_API_KEY || "").trim();

const ENDPOINTS = [
  {
    id: "TotalExpenditure5",
    label: "총지출 현황",
    urlBase: "https://openapi.openfiscaldata.go.kr/TotalExpenditure5",
    yearParam: "FSCL_YY"
  },
  {
    id: "ExpendituresSettlement",
    label: "세출 결산 현황",
    urlBase: "https://openapi.openfiscaldata.go.kr/ExpendituresSettlement",
    yearParam: "FSCL_YY"
  }
];

const YEAR_CANDIDATES = ["2025", "2024", "2026", ""];

const BASELINE_ROWS = [
  { metric: "관리재정수지 (GDP 대비)", value: "-2.0% ~ -3.0%", note: "단순화 기준선 (추경 미반영)" },
  { metric: "국가채무비율 (GDP 대비)", value: "약 51.5%", note: "중앙+지방채무 시뮬레이션 초기값" },
  { metric: "가계부채비율 (GDP 대비)", value: "약 93.5%", note: "시뮬레이션 출발 기준선" },
  { metric: "한국은행 물가안정목표", value: "2.0%", note: "소비자물가상승률(CPI) 전년동기대비" },
  { metric: "기준 환율 벤치마크", value: "1,320원/USD", note: "환율 증강 준칙 갭 산출 기준" }
];

function maskSecret(text) {
  let out = String(text ?? "");
  if (!API_KEY) return out;
  const encoded = encodeURIComponent(API_KEY);
  out = out.split(API_KEY).join("***");
  if (encoded && encoded !== API_KEY) {
    out = out.split(encoded).join("***");
  }
  return out;
}

function safeLog(...args) {
  console.log(...args.map((a) => maskSecret(a)));
}

function safeErr(...args) {
  console.error(...args.map((a) => maskSecret(a)));
}

/**
 * OpenFiscal sometimes returns double-encoded JSON strings with Content-Type: text/html.
 * Unwrap up to 2 JSON.parse passes safely; fallback to XML <CODE>/<MESSAGE> detection.
 */
function parseOpenFiscalBody(rawText) {
  const trimmed = String(rawText ?? "").trim();
  if (!trimmed) {
    return { parsed: null, xmlCode: null, xmlMessage: null, isXml: false };
  }

  let candidate = trimmed;
  for (let pass = 0; pass < 2; pass += 1) {
    try {
      const val = JSON.parse(candidate);
      if (typeof val === "string") {
        candidate = val.trim();
        continue;
      }
      return { parsed: val, xmlCode: null, xmlMessage: null, isXml: false };
    } catch {
      break;
    }
  }

  // XML fallback detection (if API ignores Type=json)
  if (trimmed.startsWith("<")) {
    const codeMatch = trimmed.match(/<CODE[^>]*>([^<]+)<\/CODE>/i);
    const msgMatch = trimmed.match(/<MESSAGE[^>]*>([^<]+)<\/MESSAGE>/i);
    return {
      parsed: null,
      xmlCode: codeMatch ? maskSecret(codeMatch[1].trim()) : null,
      xmlMessage: msgMatch ? maskSecret(msgMatch[1].trim()) : null,
      isXml: true
    };
  }

  return { parsed: null, xmlCode: null, xmlMessage: null, isXml: false };
}

function extractResultMeta(parsed, serviceId) {
  if (!parsed || typeof parsed !== "object") {
    return { resultCode: null, resultMessage: null, topKeys: [] };
  }
  const topKeys = Object.keys(parsed).slice(0, 8);
  let resObj = null;

  if (parsed.RESULT && typeof parsed.RESULT === "object") {
    resObj = parsed.RESULT;
  } else if (Array.isArray(parsed[serviceId])) {
    for (const part of parsed[serviceId]) {
      if (part && Array.isArray(part.head)) {
        for (const h of part.head) {
          if (h && h.RESULT && typeof h.RESULT === "object") {
            resObj = h.RESULT;
            break;
          }
        }
      }
    }
  } else if (Array.isArray(parsed.head)) {
    for (const h of parsed.head) {
      if (h && h.RESULT && typeof h.RESULT === "object") {
        resObj = h.RESULT;
        break;
      }
    }
  }

  return {
    resultCode: resObj && resObj.CODE ? maskSecret(String(resObj.CODE).trim()) : null,
    resultMessage: resObj && resObj.MESSAGE
      ? maskSecret(String(resObj.MESSAGE).replace(/^"|"$/g, "").replace(/\\n/g, " ").trim()).slice(0, 160)
      : null,
    topKeys
  };
}

function extractRows(json, serviceId) {
  if (!json || typeof json !== "object") return [];
  const block = json[serviceId];
  if (Array.isArray(block)) {
    for (const part of block) {
      if (part && Array.isArray(part.row)) return part.row;
    }
  }
  if (Array.isArray(json.row)) return json.row;
  // Fallback: check any top-level array containing { row: [...] }
  for (const val of Object.values(json)) {
    if (Array.isArray(val)) {
      for (const part of val) {
        if (part && Array.isArray(part.row)) return part.row;
      }
    }
  }
  return [];
}

function summarizeRow(row) {
  if (!row || typeof row !== "object") return null;
  const clean = {};
  for (const [k, v] of Object.entries(row)) {
    if (v === null || v === undefined || v === "") continue;
    if (String(k).toLowerCase().includes("key")) continue;
    clean[k] = typeof v === "string" ? maskSecret(v).slice(0, 120) : v;
  }
  return Object.keys(clean).length ? clean : null;
}

async function fetchEndpointOnce(ep, year) {
  const params = new URLSearchParams({
    Key: API_KEY,
    Type: "json",
    pIndex: "1",
    pSize: "20"
  });
  if (year && ep.yearParam) {
    params.set(ep.yearParam, year);
  }
  const url = `${ep.urlBase}?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json, text/plain, */*" }
    });
    const rawText = await res.text();
    const { parsed, xmlCode, xmlMessage, isXml } = parseOpenFiscalBody(rawText);
    const meta = extractResultMeta(parsed, ep.id);
    const resultCode = meta.resultCode || xmlCode || null;
    const resultMessage = meta.resultMessage || xmlMessage || (isXml ? "XML response received" : null);
    const rawRows = parsed ? extractRows(parsed, ep.id) : [];
    const rows = rawRows.map(summarizeRow).filter(Boolean).slice(0, 10);

    return {
      id: ep.id,
      label: ep.label,
      status: rows.length > 0 ? "ok" : (resultCode && resultCode.startsWith("ERROR") ? "error" : "empty"),
      rowCount: rows.length,
      httpStatus: res.status,
      queriedYear: year || null,
      resultCode,
      resultMessage,
      topKeys: meta.topKeys,
      sampleRows: rows
    };
  } catch (err) {
    const msg = err && err.name === "AbortError" ? "timeout (15s)" : (err?.message || "fetch error");
    return {
      id: ep.id,
      label: ep.label,
      status: "error",
      rowCount: 0,
      httpStatus: null,
      queriedYear: year || null,
      resultCode: null,
      resultMessage: null,
      topKeys: [],
      error: maskSecret(msg),
      sampleRows: []
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchEndpointWithFallback(ep) {
  let lastResult = null;
  for (const year of YEAR_CANDIDATES) {
    const r = await fetchEndpointOnce(ep, year);
    lastResult = r;
    if (r.status === "ok" && r.rowCount > 0) {
      return r;
    }
    // Stop immediately on auth or invalid service errors (no point retrying years)
    if (r.resultCode === "ERROR-290" || r.resultCode === "ERROR-310" || r.resultCode === "ERROR-300") {
      return r;
    }
  }
  return lastResult;
}

async function main() {
  const updatedAt = new Date().toISOString();
  const snapshot = {
    source: "openfiscaldata.go.kr",
    updatedAt,
    mode: "baseline",
    note: "",
    endpoints: [],
    baseline: BASELINE_ROWS
  };

  if (DEMO_FLAG || !API_KEY) {
    snapshot.mode = "baseline";
    snapshot.note = DEMO_FLAG
      ? "데모 모드(--demo)로 생성된 기준선 스냅샷입니다."
      : "OPENFISCAL_API_KEY 환경변수가 설정되지 않아 기준선 스냅샷을 유지했습니다.";
    snapshot.endpoints = ENDPOINTS.map((ep) => ({
      id: ep.id,
      label: ep.label,
      status: "skipped",
      rowCount: 0,
      httpStatus: null,
      queriedYear: null,
      resultCode: null,
      resultMessage: null,
      topKeys: [],
      sampleRows: []
    }));
    safeLog(`[fetch_openfiscal] mode=baseline (${snapshot.note})`);
  } else {
    safeLog(`[fetch_openfiscal] Fetching ${ENDPOINTS.length} verified OpenFiscal endpoint(s)...`);
    const results = [];
    for (const ep of ENDPOINTS) {
      const r = await fetchEndpointWithFallback(ep);
      safeLog(
        `[fetch_openfiscal] ${ep.id} (${ep.label}): status=${r.status}, http=${r.httpStatus}, year=${r.queriedYear || "none"}, code=${r.resultCode || "-"}, rows=${r.rowCount}${r.error ? `, err=${r.error}` : ""}${r.resultMessage ? `, msg=${r.resultMessage}` : ""}`
      );
      results.push(r);
    }
    snapshot.endpoints = results;
    const anyLive = results.some((r) => r.status === "ok" && r.rowCount > 0);
    if (anyLive) {
      snapshot.mode = "live";
      snapshot.note = "열린재정 Open API 정적 스냅샷이 정상 갱신되었습니다.";
    } else {
      snapshot.mode = "baseline";
      snapshot.note = "실시간 응답에서 유효 행을 받지 못해 기준선 데이터로 안전 대체되었습니다.";
      safeErr("[fetch_openfiscal] All endpoints returned empty/error — falling back to baseline.");
    }
  }

  await mkdir(path.dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
  safeLog(`[fetch_openfiscal] Wrote ${OUT_FILE} (mode=${snapshot.mode})`);
}

main().catch((err) => {
  safeErr("[fetch_openfiscal] Fatal:", err?.message || err);
  process.exit(1);
});
