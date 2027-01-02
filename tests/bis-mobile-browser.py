"""BIS mobile UI regression. Install Playwright, provide Chromium.
From repository root: python -m http.server 8765 --bind 127.0.0.1
python tests/bis-mobile-browser.py http://127.0.0.1:8765/apps/bis-open-stack/ /path/to/chromium [selected_csv_directory]
Optional official CSV files (WS_CBPOL.csv, WS_EER.csv, WS_CREDIT_GAP.csv)
are generated with select_bis_csv.py, 2022+, KR US XM JP. No data bundled.
External service requests are deliberately mocked as unavailable.
"""
import csv
import json
import math
import re
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

URL, CHROMIUM = sys.argv[1:3]
ARCHIVES = Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None
ORIGIN = urlparse(URL)
FLOWS = ["WS_CBPOL", "WS_EER", "WS_CREDIT_GAP"]
HEADER = 'STRUCTURE_ID,FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE,UNIT_MULT'
MONTHLY = [('2026-01','KR','0'),('2026-02','KR',''),('2026-03','KR','2'),
           ('2026-04','KR','3'),('2026-07','KR','5'),('2026-01','US','1'),
           ('2026-02','US','2'),('2026-03','US','3'),('2026-04','US','4')]

def fixtures(root):
    monthly = root/('긴이름'*25+'.csv')
    monthly.write_text(HEADER+'\n'+'\n'.join(
        f'BIS:WS_CBPOL(1.0),M,{c},{d},{v},368,0' for d,c,v in MONTHLY),encoding='utf-8')
    quarter=root/'quarter.csv'
    quarter.write_text('DATAFLOW,FREQ,BORROWERS_CTY,TC_BORROWERS,TC_LENDERS,CG_DTYPE,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE,UNIT_MULT\n'
        +'\n'.join(f'BIS:WS_CREDIT_GAP(1.0),Q,KR,P,A,C,{d},{v},770,0'
                   for d,v in [('2025-Q4',0),('2026-Q1',1),('2026-Q3',5)]),encoding='utf-8')
    (root/'bad.csv').write_text('invalid\n')

def load(page,path):
    page.locator('#portal-file').set_input_files(str(path))
    expect(page.locator('#api-mode-badge')).to_contain_text('사용자 BIS 형식 CSV')
    expect(page.locator('#portal-chart-title')).to_contain_text('원본 미인증')
    expect(page.locator('#portal-footnote')).to_contain_text('0으로 채우지 않습니다')

def change(page,flow):
    page.locator('#portal-flow').select_option(flow)
    expect(page.locator('#api-mode-badge')).to_contain_text('내장 예시')

def geom(page,color='#2563eb'):
    v=page.locator(f'#portal-chart path[stroke="{color}"]').get_attribute('d')
    commands=[(c,float(x)) for c,x in re.findall(r'([ML])([0-9.]+),[0-9.]+',v)]
    dots=page.locator(f'#portal-chart circle[fill="{color}"]').evaluate_all(
        '(els)=>els.map(e=>Number(e.getAttribute("cx")))')
    return commands,dots

def check_chart(page,quarter=False):
    commands,dots=geom(page)
    assert [c for c,x in commands]==(['M','L','M'] if quarter else ['M','M','L','M'])
    assert dots==([commands[-1][1]] if quarter else [commands[0][1],commands[-1][1]])
    assert math.isclose((commands[1][1]-commands[0][1])/(commands[-1][1]-commands[0][1]),1/3,abs_tol=.002)
    if quarter: expect(page.locator('#portal-chart')).to_contain_text('공통 참고 하한')
    else:
        us,_=geom(page,'#16a34a');assert [c for c,x in us]==['M','L','L','L']
        assert math.isclose(us[-1][1],commands[2][1],abs_tol=.1)

def check_layout(page):
    result=page.evaluate("""()=>{
      const select=document.querySelector('#portal-flow'), s=getComputedStyle(select),
      canvas=document.createElement('canvas').getContext('2d');canvas.font=s.font;
      const g=document.querySelector('#portal-flow-guide'), gs=getComputedStyle(g),
      svg=document.querySelector('#portal-chart svg'), box=svg.getBoundingClientRect(),
      ticks=[...svg.querySelectorAll('text')].filter(t=>Number(t.getAttribute('y'))===280)
        .map(t=>t.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
      const f=document.querySelector('#portal-file'),width=innerWidth;
      return {width,outer:document.documentElement.scrollWidth,
        selectFits:[...select.options].every(o=>canvas.measureText(o.textContent).width
          <=select.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-20),
        guideFits:g.scrollWidth<=g.clientWidth,fileFits:f.scrollWidth<=f.clientWidth,
        selectRight:select.getBoundingClientRect().right,
        fileRight:f.getBoundingClientRect().right, selectHeight:select.getBoundingClientRect().height,
        fileHeight:f.getBoundingClientRect().height, fg:gs.color,bg:gs.backgroundColor,
        ticksFit:ticks.every(r=>r.left>=box.left-1&&r.right<=box.right+1),
        ticksOverlap:ticks.some((r,i)=>i>0&&ticks[i-1].right>r.left+1),
        tables:[...document.querySelectorAll('#panel-portal .table-wrap')].map(t=>({width:t.clientWidth,scroll:t.scrollWidth,right:t.getBoundingClientRect().right}))
      };
    }""")
    assert result['outer']==result['width'] and result['selectFits'] and result['guideFits'] and result['fileFits'],result
    assert result['selectRight']<=result['width'] and result['fileRight']<=result['width'],result
    assert result['ticksFit'] and not result['ticksOverlap'],result
    assert all(t['right']<=result['width'] and t['scroll']>=t['width'] for t in result['tables']),result
    if result['width']<=420:
        assert min(result['selectHeight'],result['fileHeight'])>=44,result
        assert any(t['scroll']>t['width'] for t in result['tables']),result
    def lum(s):
        vals=[int(x)/255 for x in re.findall(r'\d+',s)[:3]]
        return sum(w*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
                   for w,v in zip((.2126,.7152,.0722),vals))
    ls=sorted([lum(result['fg']),lum(result['bg'])])
    assert (ls[1]+.05)/(ls[0]+.05)>=4.5,result

def exports(page,root,flow,expected):
    for kind in ('json','csv'):
        p=root/('result.'+kind)
        with page.expect_download() as d: page.locator('#btn-bis-'+kind).click()
        d.value.save_as(p)
    j=json.loads((root/'result.json').read_text())
    assert j['dataflow']==flow and j['source_kind']=='bis_csv_user_import' and not j['live_api'] and j['retrieved_at'] is None
    assert {(c,r['period']):float(r['value']) for c,rs in j['series'].items() for r in rs}==expected
    with (root/'result.csv').open(encoding='utf-8-sig') as f: rows=list(csv.DictReader(f))
    assert len(rows)==len(expected) and all(r['source_kind']=='bis_csv_user_import' for r in rows)
    assert {(r['REF_AREA'],r['TIME_PERIOD']):float(r['OBS_VALUE']) for r in rows}==expected
    return j

def run(browser,root,width):
    context=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
    page=context.new_page();errors=[];remote=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        u=urlparse(r.request.url)
        if (u.scheme,u.netloc)==(ORIGIN.scheme,ORIGIN.netloc) or u.scheme=='blob':r.continue_()
        else:remote.append(r.request.url);r.fulfill(status=503,body='test unavailable')
    page.route('**/*',route);page.goto(URL)
    expect(page.locator('#api-mode-badge')).to_contain_text('내장 예시')
    flow=page.locator('#portal-flow')
    def check_flow_desc(expected_flow, required_terms):
        desc_id = f'portal-flow-desc-{expected_flow}'
        assert flow.get_attribute('aria-describedby') == desc_id
        desc_el = page.locator(f'#{desc_id}')
        expect(desc_el).to_be_visible()
        desc_text = desc_el.inner_text()
        for term in required_terms:
            assert term in desc_text, (expected_flow, term, desc_text)
        for other_flow in FLOWS:
            if other_flow != expected_flow:
                assert other_flow not in desc_text, (expected_flow, other_flow, desc_text)

    check_flow_desc('WS_CBPOL', ['WS_CBPOL', '연율 %'])
    assert flow.locator('option').evaluate_all('(xs)=>xs.map(x=>x.value)')==FLOWS
    guide=page.locator('#portal-flow-guide')
    for term in FLOWS+['연율 %','2020=100','분기, %p','CCyB']:
        expect(guide).to_contain_text(term)
    assert guide.is_visible()
    # Real keyboard interaction with native select, not custom menu.
    flow.focus();flow.press('ArrowDown');flow.press('Enter')
    expect(flow).to_have_value('WS_EER');expect(page.locator('#api-mode-badge')).to_contain_text('내장 예시')
    check_flow_desc('WS_EER', ['WS_EER', '2020=100'])
    change(page,'WS_CBPOL')
    check_flow_desc('WS_CBPOL', ['WS_CBPOL', '연율 %'])
    page.locator('#portal-start').select_option('2022');expect(page.locator('#api-mode-badge')).to_contain_text('내장 예시')
    n=len(remote);long_csv=next(root.glob('긴이름*.csv'));load(page,long_csv);check_chart(page);check_layout(page)
    # Explicit platform/design limitation: native <input type="file"> shadow text is
    # not exposed to DOM measurement, and app.js intentionally clears e.target.value
    # on change so the same file can be re-selected without leaking raw filenames.
    file_state=page.locator('#portal-file').evaluate('(el)=>({value:el.value,files:el.files.length,overflow:el.scrollWidth>el.clientWidth})')
    assert file_state=={'value':'','files':0,'overflow':False},file_state
    exports(page,root,'WS_CBPOL',{(c,d):float(v) for d,c,v in MONTHLY if v!=''})
    assert len(remote)==n
    page.locator('#theme-btn').click();check_layout(page)
    page.locator('#theme-btn').click();check_layout(page)
    page.locator('[data-tab=imf]').click();page.locator('[data-tab=portal]').click();check_chart(page);check_layout(page)
    page.set_viewport_size({'width':390 if width==1440 else 1440,'height':900})
    page.wait_for_timeout(300);check_layout(page);check_chart(page)
    page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(300)
    change(page,'WS_CREDIT_GAP');check_flow_desc('WS_CREDIT_GAP',['WS_CREDIT_GAP','분기, %p','CCyB']);n=len(remote);load(page,root/'quarter.csv');check_chart(page,True);check_layout(page)
    exports(page,root,'WS_CREDIT_GAP',{('KR','2025-Q4'):0,('KR','2026-Q1'):1,('KR','2026-Q3'):5})
    assert len(remote)==n
    if ARCHIVES:
        for flow,count,last in [('WS_CBPOL',236,3.25),('WS_EER',236,95.09),('WS_CREDIT_GAP',72,-22.6033)]:
            change(page,flow);n=len(remote);file=ARCHIVES/(flow+'.csv');load(page,file);check_layout(page)
            with file.open() as f:
                expected={(r.get('REF_AREA',r.get('BORROWERS_CTY')).split(':')[0],r['TIME_PERIOD']):
                          float(r['OBS_VALUE']) for r in csv.DictReader(f) if r['OBS_VALUE']}
            assert len(expected)==count
            j=exports(page,root,flow,expected);assert j['series']['KR'][-1]['value']==last
            assert len(remote)==n
    page.locator('#portal-file').set_input_files(str(root/'bad.csv'))
    expect(page.locator('#api-mode-badge')).to_contain_text('검증 실패')
    expect(page.locator('#btn-bis-json')).to_be_disabled()
    expect(page.locator('#btn-bis-csv')).to_be_disabled()
    assert not errors,errors
    print(f'{width}: short labels, guide/contrast, keyboard, long filename, chart/resize, exact CSV/JSON, malformed rejection; archive={bool(ARCHIVES)}',flush=True)
    context.close()

with tempfile.TemporaryDirectory() as d,sync_playwright() as p:
    root=Path(d);fixtures(root)
    browser=p.chromium.launch(executable_path=CHROMIUM,args=['--no-sandbox','--disable-gpu','--no-zygote'])
    for width in (1440,390,320):run(browser,root,width)
    browser.close()
