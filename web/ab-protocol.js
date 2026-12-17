(() => {
  'use strict';
  const version='october-phase9-v1';
  const questions=[
    'NC의 승률이 가장 높았던 연도는?',
    '정규시즌 5위 컷오프 승률이 가장 높았던 연도는?',
    'NC와 5위 구단의 승률이 같았던 연도는?',
    'NC와 5위 구단의 승률 격차가 가장 컸던 연도는?',
  ];
  const easeLabels=['매우 어려웠다','어려웠다','보통이다','쉬웠다','매우 쉬웠다'];
  const fields=['participant_id','experiment_version','variant','started_at','completed_at','elapsed_seconds',
    'q1_answer','q2_answer','q3_answer','q4_answer','correct_count','accuracy','ease_score','completion_status',
    'objective_submitted_at','ease_elapsed_seconds'];
  function answerKey(cut){
    const max=f=>cut.reduce((a,b)=>f(a)>f(b)?a:b).season;
    const ties=cut.filter(r=>r.nc_precise.toFixed(3)===r.cutoff_precise.toFixed(3));
    if(ties.length!==1||ties[0].nc_precise!==ties[0].cutoff_precise)throw new Error('컷오프 동률 문항 검증 실패');
    return [max(r=>r.nc_precise),max(r=>r.cutoff_precise),ties[0].season,max(r=>Math.abs(r.nc_precise-r.cutoff_precise))];
  }
  const count=(answers,key)=>answers.filter((a,i)=>Number(a)===key[i]).length;
  globalThis.OctoberProtocol={version,questions,easeLabels,fields,answerKey,count,objectiveLimit:120};
})();
