import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../apps/bis-open-stack/app.js',import.meta.url),'utf8');
const sourceEnd=source.indexOf('  wireEvents();\n  const initialHash');
assert.ok(sourceEnd>0);
function boot(fetch) {
  const elements={};
  const document={getElementById(id){return elements[id]??={innerHTML:'',textContent:'',value:'',disabled:false}}};
  const window={};
  const api=new Function('document','window','fetch','return '+source.slice(0,sourceEnd)+' return {state,parseBisSdmxCsv,makePortalSnapshot,portalCsv,yearAgo,loadPortalData,importPortalCsv,parseCsvText,runParser,renderPortalChart,renderLineSvg};\n})();')(document,window,fetch);
  return {elements,...api};
}
const header='STRUCTURE_ID,FREQ:Frequency,REF_AREA:Reference area,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE,UNIT_MULT';
const row=(period,cty,val)=>`BIS:WS_CBPOL(1.0): Central bank policy rates,M: Monthly,${cty},${period},${val},368: Per cent per year,0: Units`;
const csv=[header,row('2024-12','KR',1.5),row('2025-01','KR',''),row('2025-11','KR',2),row('2025-12','KR',0),row('2025-12','US',3),row('2025-12','JP','NA')].join('\n')+'\n';
const ok=(text=csv)=>({ok:true,text:async()=>text});
test('month / quarter exact comparison, missing is not zero, duplicate rejected',()=>{
 const x=boot(); const a=x.parseBisSdmxCsv(csv,['KR','US','JP'],'WS_CBPOL','2024');
 assert.deepEqual(a.KR,[{period:'2024-12',value:1.5},{period:'2025-11',value:2},{period:'2025-12',value:0}]);
 assert.deepEqual(a.JP,[]); assert.equal(x.yearAgo(a.KR,a.KR.at(-1)).value,1.5);
 assert.equal(x.yearAgo(a.US,a.US.at(-1)),null);
 assert.equal(x.parseBisSdmxCsv(csv+row('2025-12','KR',7)+'\n',['KR','US','JP'],'WS_CBPOL','2024'),null);
 assert.equal(x.parseBisSdmxCsv(csv,['KR'],'WS_CREDIT_GAP','2024'),null);
 assert.equal(x.yearAgo([{period:'2024-Q1',value:1},{period:'2025-Q2',value:3}],{period:'2025-Q2'}),null);
});
test('API and demo snapshots, partial results, actual row exports',async()=>{
 const x=boot(async()=>ok()); await x.loadPortalData();
 const s=x.state.portalSnapshot; assert.equal(s.source_kind,'bis_api_response'); assert.equal(s.frequency,'M'); assert.equal(s.live_api,true);
 assert.deepEqual(s.missing_countries,['XM','JP']); assert.ok(s.retrieved_at); assert.equal(s.series.KR.at(-1).value,0);
 let rows=x.parseCsvText(x.portalCsv(s)); assert.equal(rows.length,5);assert.ok(rows[1].includes('bis_api_response'));assert.ok(rows.some(r=>r[0]==='2025-12'&&r[1]==='KR'&&r[2]==='0'));
 assert.match(x.elements['portal-kpis'].innerHTML,/-1.50%p/); assert.match(x.elements['portal-kpis'].innerHTML,/동일 시점 없음/);
 await x.loadPortalData(false); const fallback=x.state.portalSnapshot; assert.equal(fallback.source_kind,'embedded_unverified_demo');assert.equal(fallback.frequency,'Q');assert.equal(fallback.live_api,false);assert.equal(fallback.retrieved_at,null);assert.equal(fallback.fallback_reason,'live_not_requested'); assert.match(x.portalCsv(fallback),/embedded_unverified_demo/);
});
test('failed response and late request do not masquerade as data',async()=>{
 let resolve; let n=0; const x=boot(()=>++n===1?new Promise(r=>resolve=r):Promise.resolve({ok:false,status:503}));
 const first=x.loadPortalData(); assert.equal(x.state.portalSnapshot,null);assert.equal(x.elements['btn-bis-json'].disabled,true);
 x.state.flow='WS_CREDIT_GAP'; await x.loadPortalData(); const latest=x.state.portalSnapshot;
 assert.equal(latest.fallback_reason,'HTTP 503');assert.equal(latest.dataflow,'WS_CREDIT_GAP');assert.equal(latest.source_kind,'embedded_unverified_demo');
 resolve(ok()); assert.equal(await first,false); assert.equal(x.state.portalSnapshot,latest);assert.match(x.elements['portal-footnote'].innerHTML,/자동 경보 아님/);assert.doesNotMatch(x.elements['portal-tbody'].innerHTML,/안정|경보/);
});

test('strict flow, series identity, decimal, unit and multiplier',()=>{
 const x=boot(); const gapHeader='DATAFLOW,FREQ,BORROWERS_CTY,TC_BORROWERS,TC_LENDERS,CG_DTYPE,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE,UNIT_MULT';
 const gap=gapHeader+'\nBIS:WS_CREDIT_GAP(1.0),Q,KR,P,A,C,2026-Q2,0,770,0';
 const parse=v=>x.parseBisSdmxCsv(v,['KR'],'WS_CREDIT_GAP','2025');
 assert.deepEqual(parse(gap).KR,[{period:'2026-Q2',value:0}]);
 for(const bad of [gap.replace(',P,A,C,',',P,A,A,'),gap.replace(',P,A,C,',',P,B,C,'),gap.replace(',P,A,C,',',H,A,C,'),gap.replace('BIS:WS_CREDIT_GAP(1.0)','BIS:WS_CBPOL(1.0)'),gap.replace(',0,770,0',',0x10,770,0'),gap.replace(',0,770,0',',0,770,3'),gap.replace(',0,770,0',',0,368,0'),gap.replace(',Q,',',M,'),gap.replace(',KR,',',US,')]) assert.equal(parse(bad),null,bad);
 assert.equal(parse('TIME_PERIOD,REF_AREA,OBS_VALUE\n2026-Q2,KR,0'),null);
 const eerHeader='STRUCTURE_ID,FREQ,EER_TYPE,EER_BASKET,REF_AREA,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE';
 const eer=eerHeader+'\nBIS:WS_EER(1.0),,R,B,KR,,,882\nBIS:WS_EER(1.0),M,R,B,KR,2025-12,95.2,';
 const parseEer=v=>x.parseBisSdmxCsv(v,['KR'],'WS_EER','2025');
 assert.deepEqual(parseEer(eer).KR,[{period:'2025-12',value:95.2}]);
 assert.equal(parseEer(eer.replace(',M,R,B,',',M,N,B,')),null);
 assert.equal(parseEer(eer.replace(',M,R,B,',',M,R,N,')),null);
 assert.equal(parseEer(eer.replace(',,,882',',,,999')),null);
 assert.equal(parseEer(eerHeader+'\nBIS:WS_EER(1.0),M,R,B,KR,2025-12,95.2,'),null);
 assert.equal(x.parseBisSdmxCsv(csv.replace('368: Per cent per year','770'),['KR','US','JP'],'WS_CBPOL','2024'),null);
});

test('local BIS format CSV is not live, preserves exact units and fails closed',async()=>{
 const x=boot(async()=>{throw Error('unexpected fetch')});
 const file={size:Buffer.byteLength(csv),text:async()=>csv};
 assert.equal(await x.importPortalCsv(file),true);
 const s=x.state.portalSnapshot;assert.equal(s.source_kind,'bis_csv_user_import');assert.equal(s.live_api,false);
 assert.equal(s.retrieved_at,null);assert.equal(s.requested_url,null);assert.equal(s.frequency,'M');
 assert.ok(s.imported_at);assert.equal(s.series.KR.at(-1).value,0);
 assert.match(x.portalCsv(s),/bis_csv_user_import/);
 assert.match(x.elements['portal-chart-title'].textContent,/로컬 CSV/);
 assert.doesNotMatch(x.elements['portal-footnote'].innerHTML,/API 응답 수신|내장 분기 예시/);
 assert.equal(await x.importPortalCsv({size:5,text:async()=> 'wrong'}),false);
 assert.equal(x.state.portalSnapshot,null);assert.equal(x.elements['btn-bis-json'].disabled,true);
 assert.equal(await x.importPortalCsv({size:3*1024*1024,text:async()=>{throw Error('must not read')}}),false);
});
test('late file and API cannot override each other',async()=>{
 let resolveFile,resolveApi;
 const x=boot(()=>new Promise(r=>resolveApi=r));
 const oldApi=x.loadPortalData();
 const oldFile=x.importPortalCsv({size:100,text:()=>new Promise(r=>resolveFile=r)});
 const latest=x.importPortalCsv({size:Buffer.byteLength(csv),text:async()=>csv});
 assert.equal(await latest,true);const expected=x.state.portalSnapshot;
 resolveFile('wrong');assert.equal(await oldFile,false);
 resolveApi(ok());assert.equal(await oldApi,false);
 assert.equal(x.state.portalSnapshot,expected);
 let late;const pending=x.importPortalCsv({size:100,text:()=>new Promise(r=>late=r)});
 await x.loadPortalData(false);const demo=x.state.portalSnapshot;
 late(csv);assert.equal(await pending,false);assert.equal(x.state.portalSnapshot,demo);
});

const chartGeometry=(x,color='#2563eb')=>{
 const svg=x.elements['portal-chart'].innerHTML;
 const paths=[...svg.matchAll(/<path d="([^"]+)" fill="none" stroke="([^"]+)"/g)];
 const marks=[...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="3.2" fill="([^"]+)"/g)];
 const path=paths.find(m=>m[2]===color)?.[1]??'';
 return {commands:[...path.matchAll(/([ML])([0-9.]+),([0-9.]+)/g)].map(m=>[m[1],Number(m[2])]),dots:marks.filter(m=>m[3]===color).map(m=>Number(m[1])),svg};
};
const importText=(x,csv)=>x.importPortalCsv({size:Buffer.byteLength(csv),text:async()=>csv});

test('monthly CSV chart uses elapsed months, breaks blank and absent periods per country',async()=>{
 const x=boot(async()=>{throw Error('unexpected fetch')});
 const data=[header,row('2026-01','KR',0),row('2026-02','KR',''),row('2026-03','KR',2),row('2026-04','KR',3),row('2026-01','US',1),row('2026-02','US',2),row('2026-03','US',3),row('2026-04','US',4),row('2026-07','KR',5)].join('\n');
 assert.equal(await importText(x,data),true);
 const snapshot=JSON.stringify(x.state.portalSnapshot), exported=x.portalCsv(x.state.portalSnapshot), kpis=x.elements['portal-kpis'].innerHTML;
 const kr=chartGeometry(x),us=chartGeometry(x,'#16a34a');
 assert.deepEqual(kr.commands,[['M',52],['M',281.3],['L',396],['M',740]]);
 assert.deepEqual(kr.dots,[52,740]);
 assert.deepEqual(us.commands,[['M',52],['L',166.7],['L',281.3],['L',396]]);
 assert.match(kr.svg,/2026-02/);
 assert.match(x.elements['portal-footnote'].innerHTML,/관측값이 없는 기간/);
 assert.deepEqual(x.state.portalSnapshot.series.KR.map(p=>p.value),[0,2,3,5]);
 assert.deepEqual(x.state.portalSnapshot.missing_countries,['XM','JP']);
 assert.equal(x.parseCsvText(exported).length,9);
 x.elements['portal-chart'].clientWidth=248;x.renderPortalChart();
 assert.deepEqual(chartGeometry(x).commands,[['M',52],['M',105.3],['L',132],['M',212]]);
 assert.equal(JSON.stringify(x.state.portalSnapshot),snapshot);
 assert.equal(x.portalCsv(x.state.portalSnapshot),exported);
 assert.equal(x.elements['portal-kpis'].innerHTML,kpis);
});

test('quarterly rollover, actual zero, reference lines and current basis',async()=>{
 const x=boot(async()=>{throw Error('unexpected fetch')});x.state.flow='WS_CREDIT_GAP';
 const gapHeader='DATAFLOW,FREQ,BORROWERS_CTY,TC_BORROWERS,TC_LENDERS,CG_DTYPE,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE,UNIT_MULT';
 const gapRow=(p,v)=>`BIS:WS_CREDIT_GAP(1.0),Q,KR,P,A,C,${p},${v},770,0`;
 const data=[gapHeader,gapRow('2025-Q4',0),gapRow('2026-Q1',1),gapRow('2026-Q3',5)].join('\n');
 assert.equal(await importText(x,data),true);
 assert.deepEqual(chartGeometry(x).commands,[['M',52],['L',281.3],['M',740]]);
 assert.match(chartGeometry(x).svg,/2026-Q2/);
 assert.match(chartGeometry(x).svg,/공통 참고 하한/);
 assert.match(chartGeometry(x).svg,/공통 참고 상한/);
 assert.equal(await importText(x,[gapHeader,gapRow('2026-Q1',0)].join('\n')),true);
 assert.deepEqual(chartGeometry(x).commands,[['M',396]]);
 assert.deepEqual(chartGeometry(x).dots,[396]);
 assert.match(x.elements['portal-kpis'].innerHTML,/0.00%p/);
 await x.loadPortalData(false); assert.equal(x.state.portalSnapshot.frequency,'Q');
 assert.equal(chartGeometry(x).commands.filter(([command])=>command==='M').length,1);
});

test('policy demo uses snapshot quarter basis and non-Portal charts stay categorical',async()=>{
 const x=boot();await x.loadPortalData(false);
 assert.equal(x.state.portalSnapshot.frequency,'Q');
 const demo=chartGeometry(x);assert.equal(demo.commands.filter(([c])=>c==='M').length,1);assert.match(demo.svg,/2026-Q1/);
 const chart={innerHTML:'',clientWidth:248};
 x.renderLineSvg(chart,[{color:'#2563eb',points:[{x:'2026-01',y:0},{x:'2026-02',y:1},{x:'2026-05',y:4}]}]);
 assert.match(chart.innerHTML,/viewBox="0 0 760 290"/);
 assert.match(chart.innerHTML,/M52.0,[0-9.]+ L396.0,[0-9.]+ L740.0,[0-9.]+/);
});
