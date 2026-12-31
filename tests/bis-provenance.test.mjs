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
  const api=new Function('document','window','fetch','return '+source.slice(0,sourceEnd)+' return {state,parseBisSdmxCsv,makePortalSnapshot,portalCsv,yearAgo,loadPortalData,importPortalCsv,parseCsvText,runParser};\n})();')(document,window,fetch);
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
