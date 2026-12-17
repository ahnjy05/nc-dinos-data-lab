(() => {
  'use strict';
  const D=window.OCTOBER_DATA,C=window.OctoberCharts,P=window.OctoberProtocol, cut=D.cutoffs;
  const key=P.version, limit=P.objectiveLimit*1000, answers=P.answerKey(cut);
  const options=cut.map(r=>r.season);
  const now=()=>Date.now(), iso=t=>t==null?null:new Date(t).toISOString();
  const uuid=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
  function stimulus(v){
    if(v==='A')return '<table><thead><tr><th>시즌</th><th>NC 승률</th><th>5위 승률</th></tr></thead><tbody>'+
      cut.map(r=>'<tr><th scope="row">'+r.season+'</th><td>'+C.fmt(r.nc_precise)+'</td><td>'+C.fmt(r.cutoff_precise)+'</td></tr>').join('')+'</tbody></table>';
    const x=C.scale(2021,2026,57,543),y=C.scale(.41,.55,216,24);
    return C.svg(600,254,'연도별 NC 및 5위 승률',
      [.42,.46,.50,.54].map(v=>C.line(42,y(v),558,y(v))+C.text(37,y(v)+4,C.fmt(v,2),13,'#526279','end')).join('')+
      C.poly(cut.map(r=>[x(r.season),y(r.nc_precise)]),'#315c91',3)+
      C.poly(cut.map(r=>[x(r.season),y(r.cutoff_precise)]),'#927039',3,'7 4')+
      cut.map(r=>{
        const a=y(r.nc_precise),b=y(r.cutoff_precise),top=a<=b;
        return C.dot(x(r.season),a,4,'#315c91')+C.dot(x(r.season),b,4,'#927039')+
          C.text(x(r.season),a+(top?-8:16),C.fmt(r.nc_precise),14,'#315c91','middle')+
          C.text(x(r.season),b+(top?16:-8),C.fmt(r.cutoff_precise),14,'#765821','middle')+
          C.text(x(r.season),241,r.season,14,'#526279','middle');
      }).join(''));
  }
  function download(format,r){
    const csvCell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
    const payload=format==='json'?JSON.stringify(r,null,2):'\uFEFF'+P.fields.join(',')+'\r\n'+P.fields.map(k=>csvCell(r[k])).join(',')+'\r\n';
    const url=URL.createObjectURL(new Blob([payload],{type:format==='json'?'application/json':'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='october-'+r.participant_id+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function mount(el){
    let available=true,state=null,clock=0,painting=0,sending=false;
    const load=()=>JSON.parse(localStorage.getItem(key));
    try{localStorage.setItem(key+'-check','1');localStorage.removeItem(key+'-check');state=load();}
    catch{available=false;}
    const save=()=>localStorage.setItem(key,JSON.stringify(state));
    function mutate(action){
      if(sending)return;
      sending=true;
      const apply=()=>{
        const recent=load();
        if(recent)state=recent;
        if(!state?.result)action();
      };
      const operation=navigator.locks?navigator.locks.request(key,apply):Promise.resolve().then(apply);
      return operation.catch(()=>{available=false;}).finally(()=>{sending=false;paint();});
    }
    function record(status, at=now()){
      const q=state.draft??[null,null,null,null], complete=status==='completed';
      const observed=state.objective??(status==='timed_out'?state.start+limit:null);
      const score=complete?P.count(q,answers):null;
      state.result={participant_id:state.id,experiment_version:P.version,variant:state.variant,
        started_at:iso(state.start),completed_at:iso(at),
        elapsed_seconds:observed===null?null:(observed-state.start)/1000,
        ...Object.fromEntries(q.map((v,i)=>['q'+(i+1)+'_answer',v])),
        correct_count:score,accuracy:complete?score/4:null,ease_score:complete?state.ease:null,completion_status:status,
        objective_submitted_at:iso(state.objective??null),ease_elapsed_seconds:complete?(at-state.objective)/1000:null};
      save();
    }
    function paint(){
      clearInterval(clock);const token=++painting;
      if(!available){
        el.innerHTML='<div class="analysis-panel"><h2>브라우저 저장소 필요</h2><p>이 환경에서는 배정을 보존할 수 없습니다. 브라우저에서 사이트 데이터 저장을 허용한 뒤 다시 접속해 주세요.</p></div>';return;
      }
      if(state?.result){
        el.innerHTML='<div class="analysis-panel"><h2>'+(state.result.completion_status==='completed'?'응답 접수 완료':'응답 종료')+'</h2><p>응답 파일을 한 형식으로 내려받아 진행자에게 전달해 주세요.</p><div class="experiment-actions"><button data-export="json">JSON 내보내기</button><button data-export="csv">CSV 내보내기</button></div></div>';
        el.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>download(b.dataset.export,state.result));return;
      }
      if(!state){
        el.innerHTML='<div class="analysis-panel"><h2>실험 참여 안내</h2><p>표와 꺾은선 그래프의 정보 전달을 비교합니다. 무작위로 한 화면을 배정하고, 객관식 4문항에 120초를 제공합니다. 이후 이해 용이성 1문항에 응답합니다.</p><p>참여는 자발적이며 언제든 중단할 수 있습니다. 이름, 학번, 이메일을 받지 않습니다. 임의 응답 ID, 배정, 답과 시간만 브라우저에 저장합니다. 연구에 참여하려면 종료 후 파일을 진행자에게 제출해 주세요.</p><p>이 브라우저에서 한 번만 참여해 주세요. 브라우저 저장소는 다른 참여자의 응답을 모으지 않습니다.</p><label><input id="ab-consent" type="checkbox"> 위 안내를 읽고 자발적으로 참여에 동의합니다.</label><p><button id="ab-start" disabled>동의하고 시작</button></p></div>';
        const consent=el.querySelector('#ab-consent'),button=el.querySelector('#ab-start');
        consent.onchange=()=>button.disabled=!consent.checked;
        button.onclick=()=>{if(consent.checked)mutate(()=>{
          if(state)return;
          state={id:uuid(),variant:crypto.getRandomValues(new Uint8Array(1))[0]%2?'A':'B',start:null,draft:[null,null,null,null]};
          save();
        });};return;
      }
      if(state.objective){
        el.innerHTML='<div class="analysis-panel"><h2>이해 용이성</h2><form><fieldset class="experiment-question"><legend>Q5. 제시된 데이터를 이해하기 쉬웠습니까?</legend>'+
          P.easeLabels.map((label,i)=>'<label><input type="radio" name="ease" value="'+(i+1)+'" required> '+(i+1)+'점 · '+label+'</label>').join('')+
          '</fieldset><button type="submit">실험 응답 제출</button> <button type="button" data-ab-stop>참여 중단</button></form></div>';
        const form=el.querySelector('form');
        form.onsubmit=e=>{
          e.preventDefault();const ease=Number(new FormData(form).get('ease'));
          if(ease>=1&&ease<=5)mutate(()=>{state.ease=ease;record('completed');});
        };
        el.querySelector('[data-ab-stop]').onclick=()=>mutate(()=>record('abandoned'));return;
      }
      el.innerHTML='<div class="analysis-panel"><h2>연도별 NC 승률과 5위 승률</h2><p>제시된 자료를 보고 네 문항에 응답하세요. <strong id="ab-time"></strong></p><p class="chart-info"><span class="ab-nc">NC 승률</span> · <span class="ab-cut">5위 승률</span></p>'+
        '<div class="experiment-data">'+stimulus(state.variant)+'</div><form>'+P.questions.map((question,i)=>
          '<fieldset class="experiment-question"><legend>Q'+(i+1)+'. '+question+'</legend>'+options.map(year=>
            '<label><input type="radio" required name="q'+i+'" value="'+year+'"'+(state.draft[i]===year?' checked':'')+'> '+year+'년</label>').join('')+'</fieldset>').join('')+
        '<button type="submit" disabled>객관식 제출</button> <button type="button" data-ab-stop>참여 중단</button></form></div>';
      const form=el.querySelector('form'),time=el.querySelector('#ab-time');
      const readAnswers=()=>{
        const data=new FormData(form);
        return state.draft.map((_,i)=>Number(data.get('q'+i))||null);
      };
      form.onchange=()=>{
        const current=load();
        if(current?.result||current?.objective){state=current;paint();return;}
        state.draft=readAnswers();save();
      };
      form.onsubmit=e=>{
        e.preventDefault();const q=readAnswers(),at=now();
        if(!q.every(v=>options.includes(v)))return;
        mutate(()=>{
          if(state.objective||state.start===null)return;
          state.draft=q;
          if(at-state.start>=limit)record('timed_out',state.start+limit);
          else{state.objective=at;save();}
        });
      };
      el.querySelector('[data-ab-stop]').onclick=()=>mutate(()=>record('abandoned'));
      function tick(){
        if(state.start===null)return;
        const remaining=limit-(now()-state.start);
        time.textContent=Math.max(0,Math.ceil(remaining/1000))+'초 남음';
        if(remaining<=0){clearInterval(clock);mutate(()=>{if(!state.objective)record('timed_out',state.start+limit);});}
      }
      function arm(){
        if(token!==painting||el.closest('[hidden]')||document.visibilityState==='hidden')return;
        const current=load();
        if(current?.objective||current?.result){state=current;paint();return;}
        if(current?.start!=null)state=current;
        if(state.start===null){state.start=now();save();}
        form.querySelector('[type=submit]').disabled=false;
        tick();clock=setInterval(tick,250);
      }
      requestAnimationFrame(()=>requestAnimationFrame(arm));
    }
    function refresh(){if(state&&!state.result&&state.start===null&&!el.closest('[hidden]'))paint();}
    addEventListener('hashchange',()=>setTimeout(refresh,0));
    document.addEventListener('visibilitychange',refresh);
    addEventListener('storage',e=>{
      if(e.key!==key)return;
      const next=load();
      if(next?.result||next?.objective&&!state?.objective||!state){state=next;paint();}
    });
    paint();
  }
  function results(el,data){
    if(!el)return;
    const rows=data?.groups;
    if(!Array.isArray(rows)||rows.length!==2||new Set(rows.map(r=>r.version)).size!==2||
        rows.some(r=>!['A','B'].includes(r.version)||!Number.isInteger(r.n)||r.n<1||
          !Number.isFinite(r.accuracy)||r.accuracy<0||r.accuracy>1||
          !Number.isFinite(r.mean_seconds)||r.mean_seconds<0||r.mean_seconds>120||
          !Number.isFinite(r.ease)||r.ease<1||r.ease>5))return;
    if(data.demo===true){
      if(data.actual_response_count!==0||rows.some(r=>r.n!==5)||!Number.isFinite(rows[0].median_seconds)||!Number.isFinite(rows[1].median_seconds))return;
      const group=v=>rows.find(r=>r.version===v),a=group('A'),b=group('B');
      const metric=(label,key,max,digits,suffix)=>'<div class="ab-demo-metric"><strong>'+label+'</strong>'+['A','B'].map(v=>{const r=v==='A'?a:b,n=r[key],width=Math.max(0,Math.min(100,n/max*100));return '<div class="ab-demo-barrow"><span>'+v+'</span><i><b class="'+(v==='B'?'is-b':'')+'" style="width:'+width+'%"></b></i><em>'+n.toFixed(digits)+suffix+'</em></div>';}).join('')+'</div>';
      el.innerHTML='<div class="ab-demo-label">모의 응답 기반 분석 시연 · 실제 참여자 응답 0건</div><table class="ab-demo-summary"><thead><tr><th>표현 방식</th><th>모의 응답 n</th><th>평균 정답률</th><th>평균 시간</th><th>중앙값 시간</th><th>이해 용이성</th></tr></thead><tbody>'+rows.map(r=>'<tr><th>'+(r.version==='A'?'A안 · 표':'B안 · 선 그래프')+'</th><td>'+r.n+'</td><td>'+(r.accuracy*100).toFixed(0)+'%</td><td>'+r.mean_seconds.toFixed(1)+'초</td><td>'+r.median_seconds.toFixed(0)+'초</td><td>'+r.ease.toFixed(1)+'/5</td></tr>').join('')+'</tbody></table><div class="ab-demo-metrics">'+metric('평균 정답률','accuracy',1,0,'%')+metric('평균 응답 시간','mean_seconds',60,1,'초')+metric('평균 이해 용이성','ease',5,1,'점')+'</div><p class="ab-demo-caution">모의 응답 기반 분석 시연입니다. 모의 데이터의 차이를 실제 실험 효과로 해석하지 않습니다.</p>';
      return;
    }
    el.innerHTML='<table><thead><tr><th>안</th><th>n</th><th>정답률</th><th>평균 시간</th><th>이해 용이성</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><th>'+r.version+'</th><td>'+r.n+'</td><td>'+(r.accuracy*100).toFixed(1)+'%</td><td>'+r.mean_seconds.toFixed(1)+'초</td><td>'+r.ease.toFixed(2)+'/5</td></tr>').join('')+'</tbody></table>';
  }
  window.OctoberExperiment={mount,results};
})();
