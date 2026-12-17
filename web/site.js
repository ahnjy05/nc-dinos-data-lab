(() => {
  'use strict';
  const D=window.OCTOBER_DATA,C=window.OctoberCharts,E=window.OctoberExperiment;
  const fmt=C.fmt, B=D.baseline, stats=D.cutStats;
  const deck=document.querySelector('#deck'),stage=document.querySelector('#stage');
  const local=location.protocol==='file:'||
    (['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&!location.pathname.startsWith('/road-to-october/'));
  const kpi=(value,label)=>'<div class="kpi"><strong data-count="'+value+'">'+value+'</strong><span>'+label+'</span></div>';
  const benchmark=id=>D.benchmarks.find(r=>r.id===id);
  const stat=(value,label)=>'<div><strong>'+value+'</strong><span>'+label+'</span></div>';
  const bars=(label,n,den,isGold=false)=>'<div class="score-line"><span>'+label+'</span><div class="track '+(isGold?'gold':'')+'"><i style="width:'+n/den*100+'%"></i></div><b><span data-count="'+n+'">'+n+'</span>승</b></div>';
  const slide=(i,cls,content)=>'<article class="slide '+cls+'" id="slide-'+i+'" aria-label="'+i+'번 슬라이드"'+(i===1?'':' hidden')+'>'+content+'</article>';
  const diamond='<svg class="diamond-art" viewBox="0 0 620 460" aria-hidden="true"><g fill="none" stroke="#c7a66a"><path d="M319 420 521 222 319 24 117 222Z" stroke-width="2"/><path d="M319 463 565 222 319 -19 73 222Z" opacity=".42"/><path d="M319 371 471 222 319 73 167 222Z" opacity=".55"/><path d="M319 420 319 24M117 222H521" opacity=".35"/><circle cx="319" cy="222" r="48" opacity=".5"/><circle cx="319" cy="222" r="99" opacity=".25"/></g><g fill="#c7a66a"><path d="m319 410 10 10-10 10-10-10z"/><path d="m319 14 10 10-10 10-10-10z"/><path d="m521 212 10 10-10 10-10-10z"/><path d="m117 212 10 10-10 10-10-10z"/></g></svg>';
  deck.innerHTML=[
    slide(1,'cover','<p class="eyebrow">2021–2026 KBO DATA ANALYSIS</p>'+diamond+'<h2 class="reveal">ROAD TO<br>OCTOBER</h2><p class="cover-sub">NC 다이노스의 가을야구, 데이터로 찾는 진출 조건</p><p class="author push">데이터리터러시의 이해 기말 프로젝트</p>'),
    slide(2,'','<p class="eyebrow">DATA PIPELINE</p><h2>데이터로 접근하다</h2><p class="lede">KBO 공식 기록 기반 · 정규시즌 구단별 기록</p>'+
      '<div class="slide-kpis reveal">'+kpi(6,'시즌')+kpi(10,'구단')+kpi(D.sample.rows,'팀·시즌')+kpi(D.sample.variables,'분석 변수')+'</div>'+
      '<ol class="flow">'+['수집','정제','검증','통계 분석','시각화','A/B 테스트 설계'].map(s=>'<li>'+s+'</li>').join('')+'</ol>'+
      '<p class="note push">검증 기록 · 2022년 도루 집계 차이 '+D.sample.stealsWarning+'개는 원본을 보존하고 경고로 처리했습니다.</p>'),
    slide(3,'','<p class="eyebrow">THE PLAYOFF LINE</p><h2>가을야구의 기준</h2><div class="slide-split chart-heavy">'+
      '<div><div id="trend-slide"></div><p class="note">실선 NC · 점선 5위 · 빨간 테두리 NC 탈락</p></div>'+
      '<div class="stat-list reveal">'+stat(fmt(stats.mean),'6시즌 평균 컷오프')+stat(fmt(stats.median),'중앙값')+stat(fmt(stats.min)+'~'+fmt(stats.max),'관측 범위')+stat(stats.qualified+'회 / '+stats.eliminated+'회','NC 진출 / 탈락')+'</div></div>'+
      '<p class="note">정규시즌 공식 5위 기준 · 출처 KBO 공식 기록 기반 Phase 5 Figure 01</p>'),
    slide(4,'','<p class="eyebrow">THE WIN GAP</p><h2>64승에서 75승으로</h2><div class="slide-split"><div class="reveal"><p class="score">+<span data-count="9">9</span>–<span data-count="11">11</span><small>승</small></p><p class="score-caption">2026 NC '+B.wins+'승 '+B.losses+'패 '+B.draws+'무 · '+D.ncRank+'위 · '+fmt(B.actual_win_pct)+'</p></div>'+
      '<div class="score-lines">'+bars('2026 NC 실제',B.wins,80)+bars('6시즌 평균 기준',D.targetWins[0],80,true)+bars('2026 컷오프 기준',D.targetWins[1],80,true)+'</div></div>'+
      '<p class="note">144경기와 2무를 고정한 정적 시나리오입니다.</p>'),
    slide(5,'','<p class="eyebrow">WIN RATE DRIVERS</p><h2>무엇이 승률과 관련되는가?</h2><div class="slide-split"><div><h3>시즌 표준화 Pearson r</h3><div class="corr-strip">'+D.correlations.map(r=>'<div><span>'+r.label+'</span><span class="track '+(r.r<0?'gold':'')+'"><i style="width:'+Math.abs(r.r)*100+'%"></i></span><b class="corr-value" style="--corr-tone:'+(r.r<0?'#a63547':'#315c91')+'" title="'+r.r+' · n=60">'+(r.r>0?'+':'')+fmt(r.r)+'</b></div>').join('')+'</div></div>'+
      '<div class="stat-list reveal"><h3>OPS + ERA 모형</h3>'+stat(fmt(D.m3.r2),'학습 R²')+stat(fmt(D.m3.cv_r2),'LOSO 검증 R²')+stat(fmt(D.m3.cv_rmse,4),'LOSO RMSE · 승률 비율')+'</div></div>'+
      '<p class="note">득실점 차와 기대승률의 원본 r은 각각 약 +'+fmt(D.composites[0].pearson_r)+'입니다. 상관은 인과관계를 입증하지 않습니다.</p>'),
    slide(6,'','<p class="eyebrow">NC BENCHMARK</p><h2>2026년 NC의 경쟁력</h2><div class="slide-split"><table><thead><tr><th>지표</th><th>NC</th><th>진출팀 평균</th><th>리그 순위</th></tr></thead><tbody>'+
      ['bb9','hr9','ra_pg','runs_pg'].map(id=>{const b=benchmark(id);return '<tr><th scope="row">'+b.label+'</th><td>'+fmt(b.nc)+'</td><td>'+fmt(b.qualified_2026_mean)+'</td><td>'+b.favorable_rank+'위</td></tr>';}).join('')+'</tbody></table>'+
      '<div class="reveal"><h3>실점 억제를 우선 검토</h3><p>볼넷과 피홈런 허용이 진출팀 평균보다 높았습니다.</p><p class="note" style="margin-top:1em">경기당 도루 성공은 '+benchmark('sb_pg').favorable_rank+'위, 경기당 주루사는 '+benchmark('oob_pg').favorable_rank+'위였습니다.</p></div></div><p class="note">진출 5개 팀의 단순평균 · 순위는 지표별 유리한 방향을 반영</p>'),
    slide(7,'','<p class="eyebrow">SCENARIO SIMULATOR</p><h2>ROAD TO 75 WINS</h2><div id="simulator-slide" class="push"></div>'),
    slide(8,'','<p class="eyebrow">A/B TEST — EXPERIMENT DESIGN</p><h2>데이터 표현 방식에 따른 정보 이해도 비교</h2><div class="ab-pair"><article class="ab-format ab-format-table"><div class="ab-format-head"><span>A</span><div><h3>A안 · 표 형식</h3><p>연도별 수치를 행과 열로 비교</p></div></div><table><thead><tr><th>시즌</th><th>NC 승률</th><th>5위 컷오프</th></tr></thead><tbody>'+D.cutoffs.map(r=>'<tr><td>'+r.season+'</td><td>'+fmt(r.nc_precise)+'</td><td>'+fmt(r.cutoff_precise)+'</td></tr>').join('')+'</tbody></table></article>'+
      '<article class="ab-format ab-format-line"><div class="ab-format-head"><span>B</span><div><h3>B안 · 선 그래프 형식</h3><p>동일한 두 승률의 연도별 변화</p></div></div><div class="ab-line-wrap">'+C.svg(520,245,'NC와 5위 컷오프 승률 · 2021–2026',
        [.45,.50,.55].map(v=>C.line(54,216-(v-.43)*900,505,216-(v-.43)*900,'#d8e1eb',1)+C.text(48,220-(v-.43)*900,fmt(v,2),12,'#526279','end')).join('')+
        C.poly(D.cutoffs.map((r,i)=>[67+i*85,216-(r.nc_precise-.43)*900]),'#315c91',4)+
        C.poly(D.cutoffs.map((r,i)=>[67+i*85,216-(r.cutoff_precise-.43)*900]),'#9a783d',4,'8 6')+
        D.cutoffs.map((r,i)=>C.dot(67+i*85,216-(r.nc_precise-.43)*900,5,'#315c91')+C.dot(67+i*85,216-(r.cutoff_precise-.43)*900,5,'#9a783d')+C.text(67+i*85,240,String(r.season).slice(2),13,'#526279','middle')).join(''))+'</div><div class="ab-legend"><span>● NC 승률</span><span>● 5위 컷오프</span></div></article></div>'+
      '<div class="ab-plan"><div><b>목적</b><span>표현 방식에 따른 정보 이해도 비교</span></div><div><b>방법</b><span>무작위 배정 · 같은 데이터와 문항</span></div><div><b>측정</b><span>정답률 · 응답 시간 · 이해 용이성</span></div><div><b>다음 단계</b><span>참여자 응답 수집 후 집단 간 비교</span></div></div><a class="ab-join" href="#ab-test">A/B 테스트 참여 안내 <span aria-hidden="true">↗</span></a>'),
    slide(9,'closing','<p class="eyebrow">THE TAKEAWAY</p><h2>가을야구를 향한 데이터의 조건</h2><div class="takeaways"><ul><li>평균 진출 기준 '+fmt(stats.mean)+'</li><li>목표 '+D.targetWins[0]+'~'+D.targetWins[1]+'승</li><li>볼넷·피홈런 허용 개선 검토</li><li>득점 증가와 실점 감소 병행</li></ul>'+
      '<div class="reveal"><p class="big-call">'+fmt(D.expected[1].expected_wins,2)+'승</p><p>시즌 22득점 증가 + 72실점 감소의 기대승수</p><div id="slide-waterfall"></div></div></div>'+
      '<p class="note">6시즌 관찰 자료 · 인과관계 미확인 · 상대팀 변화와 선수 구성 미반영 · 실제 진출을 보장하지 않습니다.</p><div class="close-meta"><strong>감사합니다</strong><strong>Q&amp;A</strong></div>'),
  ].join('');
  const slides=[...deck.children], motion=document.querySelector('#motion'), progress=document.querySelector('.progress');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let enabled=!media.matches,page=0,section='',privateMotion=null,slideScatter=null;
  const trendSlide=C.trend(document.querySelector('#trend-slide'));
  const dashTrend=document.querySelector('#trend-dashboard');dashTrend.innerHTML='<h2>시즌별 컷오프 추이</h2><div></div>';
  const trendDash=C.trend(dashTrend.lastChild);
  const state={runs:B.runs,allowed:B.runs_allowed}, renderers=[];
  function change(k,v){if(k==='both')Object.assign(state,v);else state[k]=v;renderers.forEach(view=>view.render(true));}
  renderers.push(C.sim(document.querySelector('#simulator-slide'),state,change),C.sim(document.querySelector('#simulator-main'),state,change));
  const simWaterfall=C.waterfall(document.querySelector('#waterfall'));
  const slideWaterfall=C.waterfall(document.querySelector('#slide-waterfall'),true);
  const matrix=C.matrix(document.querySelector('#matrix-panel'));
  const radar=C.radar(document.querySelector('#radar-panel'));
  E.mount(document.querySelector('#experiment'));
  const ab=document.querySelector('[data-ab-results]'), abDash=document.querySelector('#ab-dashboard-results');
  function showAB(data){
    E.results(ab,data);E.results(abDash,data);
    if(data?.groups?.length!==2||!Array.isArray(data.figures))return;
    const titles={figure16_accuracy:'평균 정답률',figure17_response_time:'응답 시간 분포',
      figure18_ease:'이해 용이성',figure19_item_accuracy:'문항별 정답률'};
    const charts=document.createElement('div');charts.className='figures';
    for(const id of Object.keys(titles).filter(id=>data.figures.includes(id))){
      const figure=document.createElement('figure'),img=new Image();
      img.src='assets/charts/phase9/'+id+'.svg';img.alt=titles[id];img.loading='lazy';
      figure.append(img);charts.append(figure);
    }
    abDash.append(charts);
  }
  showAB(window.OCTOBER_AB_RESULTS);
  if(location.protocol!=='file:')fetch('web/ab-results.json').then(r=>r.ok?r.json():null).then(data=>{if(data)showAB(data);}).catch(()=>{});
  const T=C.timing;
  const scenes=slides.map((s,i)=>{
    if(i===7)return C.sequence([]);
    const entries=[C.effect(s,T.slide)];
    for(const node of s.querySelectorAll('.reveal'))entries.push(C.effect(node,i===0?T.cover:T.slide,0,C.lift));
    for(const node of s.querySelectorAll('[data-count]'))entries.push({delay:0,duration:T.count,
      draw:p=>{node.textContent=Math.round(Number(node.dataset.count)*(1-(1-p)**3));}});
    for(const node of s.querySelectorAll('.track i'))entries.push(C.effect(node,T.bar,0,C.grow));
    [...s.querySelectorAll('.flow li')].forEach((node,j)=>entries.push(C.effect(node,T.flow,j*T.flow,C.lift)));
    [...s.querySelectorAll('.corr-value')].forEach((node,j,all)=>{
      const step=T.heat/all.length;
      entries.push(C.effect(node,step,step*j));
    });
    [...s.querySelectorAll('#slide-6 tbody tr')].forEach((node,j)=>entries.push(C.effect(node,T.slide,j*T.slide,[
      {opacity:.42,backgroundColor:'#edf2f8'},{opacity:1,backgroundColor:'transparent'}])));
    return C.sequence(entries);
  });
  function active(){
    if(section==='presentation')return [scenes[page],page===2?trendSlide:null,page===4?slideScatter:null,page===8?slideWaterfall:null].filter(Boolean);
    if(section==='dashboard')return [trendDash,matrix,radar,privateMotion].filter(Boolean);
    if(section==='simulator')return [simWaterfall];
    return [];
  }
  function finishActive(){
    active().forEach(a=>a.finish());
    renderers.forEach(view=>view.stop());
  }
  function controls(container){
    container.innerHTML='<label><span class="sr-only">애니메이션 배속</span><select data-speed aria-label="애니메이션 배속">'+
      [.5,.75,1,1.5,2].map(v=>'<option value="'+v+'"'+(v===1.5?' selected':'')+'>'+v+'배속</option>').join('')+'</select></label>'+
      '<button data-motion-action="play">재생</button><button data-motion-action="pause">일시정지</button>'+
      '<button data-motion-action="restart">다시 재생</button><button data-motion-action="skip">건너뛰기</button>';
    container.querySelector('select').onchange=e=>{
      C.setSpeed(Number(e.target.value));
      document.querySelectorAll('[data-speed]').forEach(node=>node.value=e.target.value);
    };
    container.onclick=e=>{
      const action=e.target.dataset.motionAction;
      if(!action)return;
      if(action==='skip')finishActive();
      else if(action==='pause')active().forEach(a=>a.stop());
      else active().forEach(a=>a.play(action==='restart'));
    };
  }
  document.querySelectorAll('[data-motion-controls]').forEach(controls);
  function go(index){
    const next=Math.min(8,Math.max(0,index));
    if(next!==page){
      finishActive();
      if(page===4&&slideScatter){
        const view=slides[4].querySelector('.slide-scatter');
        view.hidden=true;
        slides[4].querySelector('.slide-scatter-controls button').setAttribute('aria-expanded','false');
        slideScatter=null;
      }
    }
    page=next;
    slides.forEach((s,i)=>{s.hidden=i!==page;});
    document.querySelector('#previous').disabled=page===0;document.querySelector('#next').disabled=page===8;
    document.querySelector('#page-number').textContent=String(page+1).padStart(2,'0')+' / 09';
    progress.setAttribute('aria-valuenow',page+1);progress.firstElementChild.style.width=((page+1)/9*100)+'%';
    if(section==='presentation')active().forEach(a=>a.play(true));
  }
  function updateMotion(){
    document.body.classList.toggle('motion',enabled);
    document.body.classList.toggle('motion-off',!enabled);
    motion.setAttribute('aria-pressed',String(enabled));motion.textContent=enabled?'모션 켜짐':'모션 꺼짐';
    if(!enabled)finishActive();
  }
  function route(){
    const next=location.hash.slice(1);
    finishActive();
    section=['presentation','dashboard','simulator','ab-test','methodology'].includes(next)?next:'presentation';
    document.querySelectorAll('main > .page').forEach(p=>p.hidden=p.id!==section);
    document.querySelectorAll('.top nav a').forEach(a=>{
      if(a.hash==='#'+section)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    if(section==='presentation')go(page);
    if(section==='simulator')simWaterfall.play(true);
    window.scrollTo(0,0);
  }
  document.querySelector('#previous').onclick=()=>go(page-1);
  document.querySelector('#next').onclick=()=>go(page+1);
  motion.onclick=()=>{enabled=!enabled;updateMotion();};
  media.addEventListener('change',e=>{enabled=!e.matches;updateMotion();});
  const fs=document.querySelector('#fullscreen');
  fs.onclick=async()=>{if(stage.classList.contains('full-window')){stage.classList.remove('full-window');fs.textContent='전체화면';return;} try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen();}
    catch{stage.classList.add('full-window');fs.textContent='전체화면 종료';}};
  document.addEventListener('fullscreenchange',()=>{fs.textContent=document.fullscreenElement?'전체화면 종료':'전체화면';});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&stage.classList.contains('full-window')){stage.classList.remove('full-window');fs.textContent='전체화면';return;} if(section!=='presentation'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
    const keys={ArrowLeft:page-1,PageUp:page-1,ArrowRight:page+1,PageDown:page+1,Home:0,End:8};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();go(keys[e.key]);}
  });
  addEventListener('hashchange',route);

  const descriptions=[
    ['컷오프와 NC 승률','평균 컷오프는 0.511, NC는 6시즌 중 두 번 진출했습니다.','6시즌 · 승률'],
    ['진출·탈락 승률 분포','진출팀 평균 0.556, 탈락팀 평균 0.444입니다.','집단별 30 팀·시즌 · 승률'],
    ['NC 컷오프 격차','2026년 NC는 해당 시즌 기준보다 7.45%p 낮았습니다.','6시즌 · %p'],
    ['2026 목표 승수','평균 기준 73승, 2026년 기준 75승입니다.','142개 승패 결정 경기 · 승'],
    ['승률 관련 지표','실점, ERA, WHIP, 출루율의 상관이 상위권이었습니다.','60 팀·시즌 · Pearson r'],
    ['주요 상관행렬','득실점 차와 기대승률은 같은 득실점 자료에서 계산됩니다.','60 팀·시즌 · Pearson r'],
    ['OPS·ERA·득실점 차 산점도','NC 관측치와 전체 점 분포를 함께 확인합니다.','60 팀·시즌 · 승률'],
    ['진출팀과 탈락팀 차이','실점 차이의 부호는 진출팀 실점이 더 적음을 뜻합니다.','집단별 30 팀·시즌 · Hedges g'],
    ['회귀모형과 교차검증','M3의 시즌 교차검증 RMSE는 0.0345였습니다.','60 팀·시즌 · R², 승률 RMSE'],
    ['NC 경쟁력 진단','볼넷·피홈런 허용이 진출팀 평균보다 높았습니다.','2026년 10팀 · 원단위 및 Z'],
    ['NC 실제·기대승률','2026년 실제 0.451, 기대 0.464였습니다.','NC 6시즌 · 승률'],
    ['개선 시나리오','균형 개선 S3의 기대승수는 72.84입니다.','2026년 NC · 기대승수'],
    ['득실점 개선 격자','개선 조합 961개와 네 기준의 도달 경계를 비교합니다.','961개 조합 · 기대승률'],
    ['세부 운영 목표','진출팀과의 격차를 25~100% 줄이는 단계별 목표입니다.','8개 지표 · 원단위'],
    ['OPS·ERA 개선의 보조 분석','M3의 추정 변화는 득실점 모형과 별도로 해석합니다.','4개 개선 단계 · 승률 %p'],
  ];
  const groups=[['포스트시즌 컷오프',[1,2,3,4]],['승률 관련 지표',[5,6,7]],['진출팀과 탈락팀 비교',[8]],['회귀모형 및 교차검증',[9]],['NC 경쟁력 진단',[10]],['실제 승률과 기대승률',[11]],['득실점 개선 시나리오',[12,13]],['세부 운영 목표',[14,15]]];
  document.querySelector('#figure-list').innerHTML=groups.map(([name,ids])=>'<section class="figure-group"><h2>'+name+'</h2><div class="figures">'+ids.map(i=>{
    const f=D.figures.find(x=>x.id===i), [title,detail,sample]=descriptions[i-1];
    const visual=f.private?'<div class="private-fig" data-src="'+f.path+'" data-title="'+title+'"><p>개별 관측치 포함 · 로컬 전용</p></div>':
      '<a href="'+f.path+'"><img loading="lazy" src="'+f.path+'" alt="'+title+'"></a>';
    return '<figure>'+visual+'<figcaption><strong>Figure '+String(i).padStart(2,'0')+' · '+title+'</strong><p>'+detail+'</p><small>'+sample+' · 출처 KBO 공식 기록 기반 Phase '+(i<=4?5:i<=10?6:7)+' 분석</small></figcaption></figure>';
  }).join('')+'</div></section>').join('');
  const localPanel=document.querySelector('#local-panel');
  localPanel.innerHTML='<h2>구단 순위와 팀·시즌 산점도</h2><p>개별 팀·시즌 기록의 재배포 범위가 미확인 상태입니다. 상세 시각화는 로컬 자료로 확인할 수 있습니다.</p>'+
    (local?'<button class="local-load">로컬 상세 자료 열기</button><p class="chart-info" aria-live="polite"></p>':'');
  if(local){
    let loading;
    const loadLocal=()=>{
      if(privateMotion)return Promise.resolve();
      if(!loading)loading=new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src='web/local/teams.js';
        script.onload=()=>{
          privateMotion=C.privateCharts(localPanel,window.OCTOBER_LOCAL);
          if(section!=='dashboard')privateMotion.stop();
          document.querySelectorAll('.private-fig').forEach(el=>{const img=new Image();img.src=el.dataset.src;img.alt=el.dataset.title;el.replaceChildren(img);});
          resolve();
        };
        script.onerror=()=>{loading=null;script.remove();reject(new Error('로컬 산점도 자료를 열 수 없습니다.'));};
        document.head.append(script);
      });
      return loading;
    };
    localPanel.querySelector('button').onclick=async e=>{
      const button=e.currentTarget;button.disabled=true;
      try{await loadLocal();privateMotion.scatter().play();}
      catch(error){button.disabled=false;localPanel.querySelector('.chart-info').textContent=error.message;}
    };
    const scatterControls=document.createElement('div');scatterControls.className='tools slide-scatter-controls';
    scatterControls.innerHTML='<button type="button" aria-expanded="false">로컬 산점도</button><span role="status"></span>';
    const scatterView=document.createElement('div');scatterView.className='slide-scatter';scatterView.hidden=true;
    slides[4].append(scatterControls,scatterView);
    const trigger=scatterControls.querySelector('button');
    trigger.onclick=async()=>{
      if(!scatterView.hidden){slideScatter.finish();slideScatter=null;scatterView.hidden=true;trigger.setAttribute('aria-expanded','false');return;}
      trigger.disabled=true;
      try{
        await loadLocal();
        if(page!==4||section!=='presentation')return;
        const chart=document.querySelector('#scatter-plot svg').cloneNode(true);
        chart.querySelector('clipPath').id='slide-scatter-clip';
        chart.querySelector('[clip-path]').setAttribute('clip-path','url(#slide-scatter-clip)');
        scatterView.replaceChildren(chart);scatterView.hidden=false;trigger.setAttribute('aria-expanded','true');
        slideScatter=C.scatterSequence(scatterView);slideScatter.play(true);
      }catch(error){scatterControls.querySelector('[role=status]').textContent=error.message;}
      finally{trigger.disabled=false;}
    };
  }
  addEventListener('beforeprint',()=>{finishActive();scenes.forEach(a=>a.finish());trendSlide.finish();slideWaterfall.finish();});
  updateMotion();route();
})();

