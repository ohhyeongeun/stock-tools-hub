import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../apps/quant-portfolio-audit/app.js",import.meta.url),"utf8");

function boot(source) {
  const elements={};
  const defaults={"in-rf":"3","in-sh":".15","in-cost":"10","in-cap":"60","opt-strategy":"max_sharpe","rebal-freq":"21","train-share":"70"};
  const listeners={}; let exported="";
  const document={getElementById(id){return elements[id]??={value:defaults[id]??"",innerHTML:"",textContent:"",disabled:false,addEventListener(name,fn){listeners[id+":"+name]=fn}}},createElement(){return {click(){}}}};
  class FileReader {readAsText(f){this.result=f.text;this.onload()}}
  class Blob {constructor(parts){exported=parts.join("")}}
  const URL={createObjectURL(){return "blob:fake"},revokeObjectURL(){}};
  const marker="  populateBm();\n  run();\n})();";
  if(!source.includes(marker))throw Error("test seam missing");
  const instrumented=source.replace(marker,"  populateBm();\n  run();\n  return {backtest};\n})();");
  const api=new Function("document","FileReader","Blob","URL","setTimeout","return "+instrumented)(document,FileReader,Blob,URL,()=>{});
  return {elements,api,upload(text){listeners["prices-file:change"]({target:{files:[{text}]}})},input(id,value){elements[id].value=value;listeners[id+":input"]()},click(id){listeners[id+":click"]()},report(){exported="";listeners["btn-export-md:click"]();return exported}};
}
function makeCSV(change=false, reverse=false, length=81) {
  let a=100,b=100,m=100; const rows=[];
  for(let i=0;i<length;i++){
    if(i){a*=1+(i%3===0?.007:.002);b*=1+(i%2===0?.005:-.001);m*=1+.001;}
    if(change&&i>56){a*=.95;b*=1.07;}
    const d=new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10);
    rows.push([d,a,b,m].join(","));
  }
  return ["date,A,B,BENCH",...(reverse?rows.reverse():rows)].join("\n");
}
function scenarios(source, check) {
  const x=boot(source), e=x.elements;
  check(e["audit-status"].textContent.includes("352개")&&e["audit-status"].textContent.includes("151개"),"503 demo returns split 352/151");
  check(x.report().includes("합성 샘플")&&x.report().includes("Holdout period"),"demo provenance and export");
  x.upload(makeCSV()); const weights=e["weights-table"].innerHTML,kpi=e["kpi-grid"].innerHTML,chart=e["eq-chart"].innerHTML;
  check(e["audit-status"].textContent.includes("56개")&&e["audit-status"].textContent.includes("24개")&&e["audit-status"].textContent.includes("2025-02-26"),"chronological 56/24 holdout");
  check(!e["btn-export-md"].disabled&&x.report().includes("사용자 CSV"),"user provenance and export");
  x.upload(makeCSV(true));check(e["weights-table"].innerHTML===weights&&e["kpi-grid"].innerHTML!==kpi&&e["eq-chart"].innerHTML!==chart,"holdout perturbation changes only result not fitted weight");
  x.upload(makeCSV(false,true));check(e["weights-table"].innerHTML===weights&&e["kpi-grid"].innerHTML===kpi,"reverse CSV dates sorted");
  x.upload(makeCSV().replace("2025-01-02,","2025-01-01,"));check(e["btn-export-md"].disabled&&!e["kpi-grid"].innerHTML&&!x.report()&&e["audit-status"].textContent.includes("중복"),"duplicates reject, stale export blocked");
  x.upload(makeCSV().replace("2025-01-01,100,","2025-01-01,0,"));check(e["btn-export-md"].disabled&&e["audit-status"].textContent.includes("양의 가격"),"zero price reject");
  x.upload(makeCSV(false,false,30));check(e["btn-export-md"].disabled&&e["audit-status"].textContent.includes("30개"),"minimum train and test");
  x.upload(makeCSV());x.input("in-cap","25");check(e["btn-export-md"].disabled&&e["audit-status"].textContent.includes("100%"),"infeasible cap rejected");x.input("in-cap","60");
  x.click("btn-demo");check(x.report().includes("합성 샘플")&&!e["btn-export-md"].disabled,"demo restore");
  const bt=x.api.backtest([[.2,.1],[0,0]],[0,0],[.5,.5],1,100);
  const expected=(1.1)*(1-.01*(.6/1.1-.5))*(1.05);
  check(Math.abs(bt.eqCurve[2]-expected)<1e-12&&bt.bmCurve[2]===1,"rebalance before return, correct fee");
}

test("chronological holdout and runtime regression",()=>scenarios(source,(ok,label)=>assert.ok(ok,label)));

function constantCSV(mode) {
  let a=100,b=100,m=100; const rows=[];
  for(let i=0;i<81;i++){
    if(i&&mode==="flat-benchmark"){a*=i%2===1?1.006:.998;b*=i%3===0?.997:1.002;}
    if(i&&mode==="no-loss"){a*=i%2===1?1.006:1.001;b*=i%3===0?1.001:1.003;m*=i%2===1?1.002:1.0005;}
    if(i&&mode==="same-path"){a*=i%2===1?1.006:.998;b=a;m=a;}
    rows.push([new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),a,b,m].join(","));
  }
  return ["date,A,B,BENCH",...rows].join("\n");
}
function degenerateScenarios(source,check){
  const x=boot(source),e=x.elements;x.input("opt-strategy","equal");
  x.upload(constantCSV("flat"));let report=x.report(),kpi=e["kpi-grid"].innerHTML;
  check(report.includes("Sharpe: 산출 불가 | Sortino: 산출 불가")&&report.includes("Beta: 산출 불가 | Alpha: 산출 불가 | IR: 산출 불가")&&kpi.match(/산출 불가/g)?.length===5,"five ratios unavailable on all-flat");
  check(report.includes("CAGR: 0.00%")&&report.includes("Volatility: 0.00%")&&e["audit-status"].textContent.includes("24개")&&e["eq-chart"].innerHTML.includes("<svg")&&!e["btn-export-md"].disabled,"flat results and charts remain valid");
  check(e["audit-status"].textContent.includes("벤치마크 수익률 변동성 없음")&&report.includes("벤치마크 수익률 변동성 없음"),"reason on screen and export");
  x.upload(constantCSV("flat-benchmark"));report=x.report();
  check(report.includes("Beta: 산출 불가 | Alpha: 산출 불가")&&!report.includes("IR: 산출 불가")&&!report.includes("Sharpe: 산출 불가"),"flat benchmark invalidates only benchmark-dependent values");
  x.upload(constantCSV("no-loss"));report=x.report();
  check(report.includes("Sortino: 산출 불가")&&!report.includes("Sharpe: 산출 불가"),"no-loss Sortino unavailable");
  x.input("in-cost","0");x.upload(constantCSV("same-path"));report=x.report();
  check(report.includes("IR: 산출 불가")&&!report.includes("Beta: 산출 불가"),"same active returns zero tracking error");
  x.input("in-cost","10");x.click("btn-demo");check(!x.report().includes("산출 불가"),"ordinary metrics still available");
}

test("degenerate metric denominators remain explicitly unavailable",()=>degenerateScenarios(source,(ok,label)=>assert.ok(ok,label)));
