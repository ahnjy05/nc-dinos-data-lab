(() => {
  'use strict';
  const D=window.OCTOBER_DATA,M=window.OCTOBER_MATRIX;
  const navy='#071d3d',blue='#315c91',gold='#c7a66a',red='#a63547',gray='#526279',grid='#d8e1eb';
  const fmt=(n,p=3)=>n.toFixed(p);
  const signed=(n,p=2)=>(n>=0?'+':'−')+fmt(Math.abs(n),p);
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const scale=(a,b,c,d)=>v=>c+(v-a)*(d-c)/(b-a);
  const line=(x,y,x2,y2,c=grid,w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
  const text=(x,y,t,s=14,c=navy,a='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+s+'" fill="'+c+'" text-anchor="'+a+'">'+esc(t)+'</text>';
  const rect=(x,y,w,h,c,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+attrs+'/>';
  const dot=(x,y,r,c,attrs='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+attrs+'/>';
  const poly=(pts,c,w=2,d='')=>'<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
  const svg=(w,h,label,body)=>'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(label)+'">'+body+'</svg>';
  const title=s=>'<title>'+esc(s)+'</title>';
  const reduced=()=>document.body.classList.contains('motion-off');
  const timing={cover:1500,slide:600,flow:800,trend:1500,count:2000,bar:1500,heat:2000,
    scatter:2500,regression:1500,radar:2000,race:2500,waterfall:1200,simulator:500};
  let speed=1.5;
  function setSpeed(value){
    speed=value;
    document.documentElement.style.setProperty('--sim-motion',timing.simulator/speed+'ms');
  }
  setSpeed(speed);
  function clock(duration,draw){
    let elapsed=duration,frame=0,last=null;
    function stop(){cancelAnimationFrame(frame);frame=0;last=null;}
    function step(t){
      if(last!==null)elapsed=Math.min(duration,elapsed+(t-last)*speed);
      last=t;draw(elapsed);
      if(elapsed<duration)frame=requestAnimationFrame(step);else stop();
    }
    function finish(){stop();elapsed=duration;draw(elapsed);}
    function play(reset=false){
      if(reduced()||!duration){finish();return;}
      if(frame&&!reset)return;
      if(reset||elapsed>=duration){elapsed=0;draw(0);}
      stop();frame=requestAnimationFrame(step);
    }
    return {play,stop,finish,position:()=>elapsed};
  }
  const fade=[{opacity:0},{opacity:1}], lift=[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}];
  const grow=[{transform:'scaleX(0)'},{transform:'scaleX(1)'}];
  function sequence(entries){
    const duration=Math.max(0,...entries.map(e=>e.delay+e.duration));
    const active=[];
    const timeline=clock(duration,time=>{
      for(const [i,e] of entries.entries()){
        const within=Math.min(e.duration,Math.max(0,time-e.delay));
        if(e.draw){e.draw(within/e.duration);continue;}
        if(!e.node)continue;
        if(time>=duration){active[i]?.cancel();active[i]=null;continue;}
        if(!active[i]){active[i]=e.node.animate(e.frames,{duration:e.duration,fill:'both',easing:e.easing??'ease-out'});active[i].pause();}
        active[i].currentTime=within;
      }
    });
    return timeline;
  }
  const effect=(node,duration,delay=0,frames=fade)=>({node,duration,delay,frames});
  function scatterSequence(plot){
    const points=[...plot.querySelectorAll('.plot-point')],fitNode=plot.querySelector('.fit');
    const pointFade=420,spread=timing.scatter-pointFade;
    const entries=points.map((point,i)=>effect(point,pointFade,spread*i/Math.max(1,points.length-1)));
    if(fitNode){
      fitNode.style.strokeDasharray='1';
      entries.push(effect(fitNode,timing.regression,timing.scatter,[{strokeDashoffset:1},{strokeDashoffset:0}]));
    }
    return sequence(entries);
  }
  const cut=D.cutoffs;
  function trend(el){
    const x=scale(2021,2026,56,582),y=scale(.41,.56,224,24);
    const axes=[.42,.46,.50,.54].map(v=>line(53,y(v),593,y(v))+text(45,y(v)+4,fmt(v,2),12,gray,'end')).join('')+
      cut.map(r=>text(x(r.season),249,r.season,13,gray,'middle')).join('')+
      line(53,y(D.cutStats.mean),593,y(D.cutStats.mean),gray,1,'4 4')+
      text(592,y(D.cutStats.mean)-7,'평균 '+fmt(D.cutStats.mean),11,gray,'end');
    el.innerHTML='<div class="tools"><button data-action="play">재생</button><button data-action="pause">일시정지</button><button data-action="restart">다시 재생</button><button data-action="skip">건너뛰기</button></div><div data-plot></div><p class="chart-info" aria-live="polite"></p>';
    const plot=el.querySelector('[data-plot]'), info=el.querySelector('.chart-info');
    let position=5, shown=-1;
    function render(){
      const full=Math.floor(position), fraction=position-full;
      const points=key=>{
        const pts=cut.slice(0,full+1).map(r=>[x(r.season),y(r[key])]);
        if(full<5){const a=cut[full],b=cut[full+1];pts.push([x(a.season+fraction),y(a[key]+fraction*(b[key]-a[key]))]);}
        return pts;
      };
      plot.innerHTML=svg(620,271,'연도별 NC 승률과 5위 승률',
        axes+poly(points('cutoff_precise'),gold,3,'7 5')+poly(points('nc_precise'),blue,3)+
        cut.slice(0,full+1).map((r,i)=>{
          const hover=r.season+'년 NC '+fmt(r.nc_precise,6)+' · 5위 '+fmt(r.cutoff_precise,6)+' · NC '+r.nc_rank+'위 · '+signed(r.gap_pp)+'%p';
          return '<g data-year="'+i+'">'+(r.nc_postseason?dot(x(r.season),y(r.nc_precise),9,'none','stroke="'+gold+'" stroke-width="2"'):'')+dot(x(r.season),y(r.cutoff_precise),4,gold)+
            dot(x(r.season),y(r.nc_precise),5,r.nc_postseason?blue:'white','stroke="'+(r.nc_postseason?blue:red)+'" stroke-width="2"')+
            text(x(r.season),y(r.nc_precise)+(r.nc_precise>=r.cutoff_precise?-9:16),fmt(r.nc_precise),10,blue,'middle')+
            rect(x(r.season)-20,20,40,207,'transparent').replace('/>','>'+title(hover)+'</rect>')+'</g>';
        }).join(''));
      if(shown!==full){shown=full;show(full);}
    }
    function show(i){
      const r=cut[i]; info.textContent=r.season+'년 · NC '+fmt(r.nc_precise)+' / 5위 '+fmt(r.cutoff_precise)+' · '+r.nc_rank+'위 '+(r.nc_postseason?'진출':'탈락')+' · '+signed(r.gap_pp)+'%p';
    }
    const timeline=clock(6*timing.trend,time=>{
      const year=Math.min(5,Math.floor(time/timing.trend));
      // Pause on each displayed year before extending the next segment.
      const next=time>=6*timing.trend?5:Math.min(5,year===0?0:year-1+Math.min(1,(time%timing.trend)/900));
      if(next===position)return;
      position=next;
      render();
    });
    el.querySelector('[data-action=play]').onclick=()=>timeline.play();
    el.querySelector('[data-action=pause]').onclick=timeline.stop;
    el.querySelector('[data-action=restart]').onclick=()=>timeline.play(true);
    el.querySelector('[data-action=skip]').onclick=timeline.finish;
    plot.addEventListener('pointerover',e=>{const item=e.target.closest('[data-year]');if(item)show(Number(item.dataset.year));});
    render();
    return timeline;
  }
  function sim(el,state,changed){
    el.innerHTML='<div class="sim-layout"><div class="sim-controls"><div class="preset"><button data-preset="0">기존 NC</button><button data-preset="1">73승 목표</button><button data-preset="2">75승 목표</button></div>'+
      [['runs','시즌 총득점'],['allowed','시즌 총실점']].map(([key,label])=>'<label><span>'+label+'</span><input aria-label="'+label+' 숫자" data-key="'+key+'" type="number" min="1" max="2000" step="1"><input aria-label="'+label+' 슬라이더" data-key="'+key+'" type="range" min="1" max="2000" step="1"></label>').join('')+
      '<div class="sim-metrics"><div><small>기대승수</small><strong data-wins></strong></div><div><small>기대승률</small><strong data-prob></strong></div></div><p class="sim-status" aria-live="polite"></p><p class="chart-info">P = R² / (R² + RA²) · 기대승수 = P × '+D.baseline.decided+'<br>실제 64승 · 모형 승수 RMSE '+fmt(D.rmse,2)+'승 (예측구간 아님)</p></div>'+
      '<div class="sim-map"><div data-map></div><p class="chart-info" data-hover>히트맵의 점을 누르면 가까운 정수 득실점을 적용합니다.</p></div></div>';
    const x=scale(0,1.5,61,481), y=scale(0,1.5,277,15);
    const B=D.baseline, bins=D.grid, lo=bins[0],hi=bins.at(-1);
    const tone=v=>{
      const t=(v-lo)/(hi-lo);
      return 'rgb('+[235,242,251].map((n,i)=>Math.round(n+([44,89,145][i]-n)*t)).join(',')+')';
    };
    const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
    const labels={mean_cutoff:'평균 컷오프',cutoff_2026:'2026 컷오프',wins_73:'기대 73승',wins_75:'기대 75승'};
    const styles={mean_cutoff:[navy,'1 0'],cutoff_2026:['#745219','8 5'],wins_73:['#63172d','3 4'],wins_75:[red,'1 0']};
    el.querySelector('[data-map]').innerHTML=svg(510,378,'득실점 개선과 기대승수 히트맵',
      bins.map((v,i)=>{
        const a=Math.floor(i/31)/20,b=(i%31)/20,at=x(clamp(a-.025,0,1.5)),top=y(clamp(b+.025,0,1.5));
        return rect(at,top,x(clamp(a+.025,0,1.5))-at+.06,y(clamp(b-.025,0,1.5))-top+.06,tone(v),'class="interactive-cell" data-cell="'+i+'"');
      }).join('')+
      D.boundaries.map((t,i)=>{
        const [c,d]=styles[t.id], rate=Math.sqrt((1-t.p)/t.p), yi=(B.runs_allowed-B.runs*rate)/B.games, xe=yi/rate;
        return '<g pointer-events="none">'+line(x(0),y(yi),x(xe),y(0),'white',4)+line(x(0),y(yi),x(xe),y(0),c,2,d)+'</g>'+
          line(62+(i%2)*215,334+Math.floor(i/2)*21,84+(i%2)*215,334+Math.floor(i/2)*21,c,2,d)+
          text(89+(i%2)*215,338+Math.floor(i/2)*21,labels[t.id]+' '+fmt(t.p,5),11,navy);
      }).join('')+
      [0,.5,1,1.5].map(v=>text(x(v),294,fmt(v,1),12,gray,'middle')+text(51,y(v)+4,fmt(v,1),12,gray,'end')).join('')+
      text(267,313,'경기당 득점 증가 (점)',12,gray,'middle')+
      '<g transform="translate(17 151) rotate(-90)">'+text(0,0,'경기당 실점 감소 (점)',12,gray,'middle')+'</g>'+
      Array.from({length:26},(_,i)=>rect(61+i*7,366,7.1,8,tone(lo+(hi-lo)*i/25))).join('')+
      text(256,374,fmt(lo,1)+'~'+fmt(hi,1)+' 기대승',11,gray)+dot(x(0),y(0),7,gold,'class="selection" stroke="'+navy+'" stroke-width="2" pointer-events="none"'));
    const selection=el.querySelector('.selection');
    let feedbackAnimations=[];
    function render(animate=false){
      const {runs,allowed}=state;
      const p=runs*runs/(runs*runs+allowed*allowed), w=p*B.decided, a=(runs-B.runs)/B.games,b=(B.runs_allowed-allowed)/B.games;
      el.querySelectorAll('input').forEach(n=>{if(n.value!==String(state[n.dataset.key])) n.value=state[n.dataset.key];});
      el.querySelector('[data-wins]').textContent=fmt(w,2)+'승';
      el.querySelector('[data-prob]').textContent=fmt(p);
      const target=w>=75?'기대 75승 도달':w>=73?'기대 73승 도달':'기대 73승 미달';
      const inside=a>=0&&b>=0&&a<=1.5&&b<=1.5;
      el.querySelector('.sim-status').textContent='경기당 득점 변화 '+signed(a,3)+' · 실점 감소 '+signed(b,3)+' · '+target+(inside?'':' · 히트맵 범위 밖');
      selection.setAttribute('visibility',inside?'visible':'hidden');
      selection.setAttribute('cx',x(a));selection.setAttribute('cy',y(b));
      feedbackAnimations.forEach(a=>a.cancel());
      feedbackAnimations=[];
      if(animate&&!reduced()&&!el.closest('[hidden]')){
        feedbackAnimations=[...el.querySelectorAll('[data-wins],[data-prob]')].map(node=>
          node.animate([{opacity:.82},{opacity:1}],{duration:timing.simulator/speed,easing:'ease-out'}));
      }
    }
    for(const input of el.querySelectorAll('input')){
      input.oninput=()=>{
        if(input.value==='')return;
        const v=Number(input.value);
        if(Number.isFinite(v)) changed(input.dataset.key,clamp(Math.round(v),1,2000));
      };
      input.onchange=()=>render();
    }
    el.querySelectorAll('[data-preset]').forEach(btn=>btn.onclick=()=>{
      const i=Number(btn.dataset.preset), p=i?D.expected[i-1]:B;
      changed('both',{runs:p.runs,allowed:p.runs_allowed});
    });
    el.addEventListener('pointerover',e=>{
      const i=e.target.dataset.cell;if(i===undefined)return;
      el.querySelector('[data-hover]').textContent='득점 +'+fmt(Math.floor(i/31)/20,2)+' · 실점 −'+fmt((i%31)/20,2)+' / 경기 · '+fmt(bins[i],2)+' 기대승';
    });
    el.addEventListener('click',e=>{
      const i=e.target.dataset.cell;if(i===undefined)return;
      changed('both',{runs:Math.round(B.runs+Math.floor(i/31)/20*B.games),allowed:Math.round(B.runs_allowed-(i%31)/20*B.games)});
    });
    render();return {render,stop(){feedbackAnimations.forEach(a=>a.cancel());feedbackAnimations=[];selection.getAnimations().forEach(a=>a.cancel());}};
  }
  function matrix(el){
    el.innerHTML='<h2>상관관계 히트맵</h2><p>Pearson r · 파랑은 양, 빨강은 음 · 고정 척도 −1~+1</p><div class="tools"><label>영역 <select id="matrix-area"></select></label>'+
      '<label>분석 <select id="matrix-mode"><option value="raw">원본 33 × 33</option><option value="z">시즌 표준화 33 × 33</option></select></label></div>'+
      '<p class="chart-info" id="matrix-info"></p><div class="chart-scroll"></div>';
    const area=el.querySelector('#matrix-area'),mode=el.querySelector('#matrix-mode'),plot=el.querySelector('.chart-scroll'),info=el.querySelector('#matrix-info');
    area.innerHTML=['전체','타격','투수','수비','주루','종합'].map(s=>'<option>'+s+'</option>').join('');
    const shade=v=>{
      const c=v<0?[166,53,71]:[49,92,145];
      return 'rgb('+c.map(n=>Math.round(250+(n-250)*Math.abs(v))).join(',')+')';
    };
    let animation;
    function render(){
      animation?.finish();
      const list=M.defs.map((d,i)=>({...d,i})).filter(d=>area.value==='전체'||d.area===area.value||d.id==='win_pct');
      const z=mode.value==='z',cols=list,rows=list;
      const values=z?M.adjusted:M.values;
      const w=29,left=128,top=116;
      const body=cols.map((c,j)=>'<g transform="translate('+(left+w*j+16)+' 109) rotate(-55)">'+text(0,0,c.label,11,gray)+'</g>').join('')+
        rows.map((r,i)=>text(left-5,top+i*w+19,r.label,12,gray,'end')+
          cols.map((c,j)=>{
            const value=values[r.i][c.i],detail=r.label+' × '+c.label+' · r='+value+' · n=60';
            return '<g class="interactive-cell" data-r="'+esc(detail)+'">'+rect(left+j*w,top+i*w,w-1,w-1,shade(value)).replace('/>','>'+title(detail)+'</rect>')+
              (cols.length<16?text(left+j*w+14,top+i*w+18,fmt(value,2),9,Math.abs(value)>.63?'white':navy,'middle'):'')+'</g>';
          }).join('')).join('');
      plot.innerHTML=svg(Math.max(400,left+cols.length*w+16),top+rows.length*w+18,'상관관계 행렬',body);
      plot.firstChild.classList.add('matrix');
      animation=sequence([effect(plot.firstChild,timing.heat,0,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}])]);
      info.textContent=z?'시즌 내 Z-score의 상관입니다. 승률 행·열은 Phase 6 결과와 일치합니다.':'셀에 마우스를 올리거나 클릭하면 정밀값과 표본 수를 확인할 수 있습니다.';
    }
    const feedback=e=>{const cell=e.target.closest('[data-r]');if(cell)info.textContent=cell.dataset.r;};
    plot.addEventListener('pointerover',feedback);plot.addEventListener('click',feedback);
    area.onchange=mode.onchange=()=>{render();animation.play(true);};render();
    return {play:reset=>animation.play(reset),stop:()=>animation.stop(),finish:()=>animation.finish()};
  }
  function radar(el){
    const ids=['ops','obp','era','bb9','hr9','errors_pg','sb_pct','oob_pg'];
    const list=ids.map(id=>D.benchmarks.find(x=>x.id===id)), cx=310,cy=181,r=122;
    const pts=(i,k)=>[cx+Math.sin(i*Math.PI*2/list.length)*r*k,cy-Math.cos(i*Math.PI*2/list.length)*r*k];
    const scores=list.map(b=>{
      const sd=b.favorable_z===0?0:(b.nc-b.league_mean)*b.favorable_direction/b.favorable_z;
      return [b.favorable_z,(b.qualified_2026_mean-b.league_mean)*b.favorable_direction/sd];
    });
    const magnitude=z=>(z+2.5)/5;
    const shape=(j,c)=>'<polygon class="radar-shape" points="'+scores.map((q,i)=>pts(i,magnitude(q[j])).join(',')).join(' ')+'" fill="'+c+'" fill-opacity=".14" stroke="'+c+'" stroke-width="2.6"/>';
    el.innerHTML='<h2>2026 NC 경쟁력 레이더</h2><p>유리한 방향으로 변환한 시즌 Z-score · 중앙 −2.5, 바깥 +2.5, 가운데 눈금은 리그 평균 0</p>'+
      svg(620,381,'NC와 2026 진출팀 평균 경쟁력',
        [.2,.5,.8,1].map(s=>poly([...list.map((_,i)=>pts(i,s)),pts(0,s)],grid)).join('')+
        list.map((b,i)=>line(cx,cy,...pts(i,1))+text(...pts(i,1.26),b.label,13,navy,'middle')).join('')+
        shape(0,blue)+shape(1,'#9a7433')+
        list.map((b,i)=>'<g data-r="'+esc(b.label+' · NC '+fmt(b.nc)+' / 진출 평균 '+fmt(b.qualified_2026_mean)+' '+b.unit+' · Z '+fmt(scores[i][0],2)+' / '+fmt(scores[i][1],2))+'">'+
          dot(...pts(i,magnitude(scores[i][0])),7,blue)+dot(...pts(i,magnitude(scores[i][1])),7,gold)+title(b.label+' · NC '+fmt(b.nc)+' / 진출 '+fmt(b.qualified_2026_mean))+'</g>').join('')+
        text(78,371,'● NC',14,blue)+text(175,371,'● 2026 진출 5팀 평균',14,'#866229'))+
      '<p class="chart-info" aria-live="polite">점에 마우스를 올리면 원단위와 Z-score가 표시됩니다.</p>';
    const inspect=e=>{const node=e.target.closest('[data-r]'); if(node)el.querySelector('.chart-info').textContent=node.dataset.r;};
    el.addEventListener('pointerover',inspect);el.addEventListener('click',inspect);
    return sequence([...el.querySelectorAll('.radar-shape,[data-r]')].map(node=>effect(node,timing.radar)));
  }
  function privateCharts(el,data){
    const ts=data.teams, names=new Map(ts.map(r=>[r[1],r[2]]));
    el.innerHTML='<h2>구단별 승률 순위</h2><div class="tools"><button data-race="play">재생</button><button data-race="pause">일시정지</button><button data-race="restart">다시 재생</button><button data-race="skip">건너뛰기</button><label>연도 <select id="race-year">'+cut.map(r=>'<option>'+r.season+'</option>').join('')+'</select></label></div><p class="chart-info">공식 최종 순위 · 막대 길이는 승률 · 동률 결정전 반영</p><div class="race"></div>'+
      '<h2>팀·시즌 산점도</h2><div class="tools"><label>지표 <select id="scatter-metric"><option value="5">OPS</option><option value="6">ERA</option><option value="7">경기당 득실점 차</option></select></label><label>시즌 <select id="scatter-year"><option value="">전체</option>'+cut.map(r=>'<option>'+r.season+'</option>').join('')+'</select></label>'+
      '<label>구단 <select id="scatter-team"><option value="">전체</option>'+[...names].map(([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('')+'</select></label></div><p class="chart-info" id="scatter-info"></p><div id="scatter-plot"></div>';
    const year=el.querySelector('#race-year'),race=el.querySelector('.race'), nodes=new Map();
    const seasons=cut.map(row=>new Map(ts.filter(r=>r[0]===row.season).map(r=>[r[1],r])));
    for(const [id,name] of names){
      const row=document.createElement('div');row.className='race-row'+(id==='NC'?' nc':'');
      row.innerHTML='<span>'+esc(name)+'</span><span><i></i></span><b></b>';race.append(row);nodes.set(id,row);
    }
    function update(index,fraction=1){
      const current=seasons[index],previous=seasons[Math.max(0,index-1)];
      for(const [id,[,,name,rank,p]] of current){
        const old=previous.get(id),node=nodes.get(id), settled=fraction===1;
        node.style.transform='translateY('+((old[3]+(rank-old[3])*fraction-1)*32)+'px)';
        node.firstChild.textContent=(settled?rank:old[3])+' '+(settled?name:old[2]);node.lastChild.textContent=fmt(settled?p:old[4]);
        node.querySelector('i').style.width=((old[4]+(p-old[4])*fraction)/0.70*100)+'%';
      }
    }
    const raceClock=clock(6*timing.race,time=>{
      const index=Math.min(5,Math.floor(time/timing.race));
      const fraction=time>=6*timing.race?1:Math.min(1,(time%timing.race)/timing.bar);
      year.selectedIndex=fraction<1?Math.max(0,index-1):index;
      update(index,fraction);
    });
    el.querySelector('[data-race=play]').onclick=()=>raceClock.play();
    el.querySelector('[data-race=pause]').onclick=raceClock.stop;
    el.querySelector('[data-race=restart]').onclick=()=>raceClock.play(true);
    el.querySelector('[data-race=skip]').onclick=raceClock.finish;
    year.onchange=()=>{raceClock.stop();update(year.selectedIndex);};update(0);
    const metric=el.querySelector('#scatter-metric'),sy=el.querySelector('#scatter-year'),team=el.querySelector('#scatter-team');
    const plot=el.querySelector('#scatter-plot'),info=el.querySelector('#scatter-info');
    let scatterMotion;
    function scatter(){
      scatterMotion?.finish();
      const k=Number(metric.value),data=ts.filter(r=>(!sy.value||r[0]===Number(sy.value))&&(!team.value||r[1]===team.value));
      const avg=(rs,ix)=>rs.reduce((s,r)=>s+r[ix],0)/rs.length;
      const xm=avg(data,k),ym=avg(data,4);
      const sum=fn=>data.reduce((s,r)=>s+fn(r),0);
      const xx=sum(r=>(r[k]-xm)**2), yy=sum(r=>(r[4]-ym)**2), xy=sum(r=>(r[k]-xm)*(r[4]-ym));
      const fit=data.length>=3&&xx>0&&yy>0, r=fit?xy/Math.sqrt(xx*yy):null;
      info.textContent='현재 필터 표본 n='+data.length+' · '+(fit?'Pearson r '+fmt(r)+' · R² '+fmt(r*r):'상관·회귀 표시에는 변동이 있는 관측치 3개 이상 필요');
      const lo=Math.min(...ts.map(r=>r[k])),hi=Math.max(...ts.map(r=>r[k])),x=scale(lo,hi,67,605),y=scale(.30,.67,292,19);
      const yhat=v=>ym+xy/xx*(v-xm);
      const xmin=Math.min(...data.map(r=>r[k])),xmax=Math.max(...data.map(r=>r[k]));
      const reg=fit?line(x(xmin),y(yhat(xmin)),x(xmax),y(yhat(xmax)),navy,2).replace('<line','<line class="fit" pathLength="1"'):'';
      plot.innerHTML=svg(660,341,'필터 적용 산점도와 단순 회귀선',
        '<defs><clipPath id="scatter-clip"><rect x="60" y="12" width="551" height="287"/></clipPath></defs>'+
        [.30,.40,.50,.60].map(v=>line(63,y(v),613,y(v))+text(52,y(v)+4,fmt(v,2),12,gray,'end')).join('')+
        [lo,(hi+lo)/2,hi].map(v=>text(x(v),312,fmt(v,2),12,gray,'middle')).join('')+
        '<g clip-path="url(#scatter-clip)">'+reg+data.map(r=>'<g class="plot-point">'+
          dot(x(r[k]),y(r[4]),r[1]==='NC'?6:4,r[1]==='NC'?(r[0]===2026?gold:blue):'#9aacc1')+
          title(r[0]+' '+r[2]+' · '+fmt(r[k])+' / 승률 '+fmt(r[4]))+'</g>').join('')+'</g>'+
        text(328,333,metric.selectedOptions[0].textContent+' · 파랑 NC / 골드 2026 NC',13,gray,'middle'));
      scatterMotion=scatterSequence(plot);
      scatterMotion.play(true);
    }
    metric.onchange=sy.onchange=team.onchange=scatter;scatter();
    return {play(reset){raceClock.play(reset);scatterMotion.play(reset);},
      stop(){raceClock.stop();scatterMotion.stop();},finish(){raceClock.finish();scatterMotion.finish();},scatter:()=>scatterMotion};
  }
  function waterfall(el,compact=false){
    const b=D.baseline,t=D.expected[1], w=(r,ra)=>r*r/(r*r+ra*ra)*b.decided;
    const start=w(b.runs,b.runs_allowed),middle=w(t.runs,b.runs_allowed),end=w(t.runs,t.runs_allowed);
    const y=scale(60,80,256,21),xs=[95,247,399,551], bands=[[60,start],[start,middle],[middle,end],[60,end]];
    el.innerHTML=(compact?'':'<h2>65.96에서 75.04 기대승까지</h2><p>득점을 먼저 +22, 실점을 다음에 −72 적용했습니다. 순서를 바꾸면 단계별 기여량이 달라집니다.</p>')+
      svg(720,305,'기대승수 워터폴',
        [60,65,70,75,80].map(v=>line(58,y(v),682,y(v))+text(48,y(v)+4,v+'승',12,gray,'end')).join('')+
        bands.map(([a,z],i)=>'<g class="waterfall-step">'+rect(xs[i],y(z),77,y(a)-y(z),[navy,blue,blue,gold][i])+
          text(xs[i]+38,y(z)-7,i===0||i===3?fmt(z,2):signed(z-a,2),15,navy,'middle')+
          text(xs[i]+38,280,['기존 기대','득점 +22','실점 −72','개선 기대'][i],14,navy,'middle')+
          (i<3?line(xs[i]+77,y(z),xs[i+1],y(z),gray,1,'3 4'):'')+'</g>').join('')+
        line(58,y(b.wins),682,y(b.wins),red,2,'5 4')+text(677,y(b.wins)-7,'실제 '+b.wins+'승',12,red,'end'))+
      (compact?'':'<p class="chart-info">세로축은 60승부터 표시합니다. 모든 변화량은 동일한 피타고리안 모형의 순차 재계산입니다.</p>');
    return sequence([...el.querySelectorAll('.waterfall-step')].map((node,i)=>effect(node,timing.waterfall,i*timing.waterfall)));
  }
  window.OctoberCharts={trend,sim,matrix,radar,privateCharts,waterfall,svg,line,text,poly,dot,scale,esc,fmt,timing,sequence,effect,fade,lift,grow,setSpeed,scatterSequence};
})();
