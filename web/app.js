"use strict";
// All plots are drawn from aggregate data. The test set has no threshold control.
const $=id=>document.getElementById(id), pct=x=>(100*x).toFixed(1)+'%', fix=(x,n=2)=>Number(x).toFixed(n);
const F=D.final, L=D.linear, P=D.policy, M=D.models, E=D.eda;
const names=Object.keys(M);
const pages=[
 ['Overview','Review performance','Held-out test • 114 records',P.name+' · All 30 measurements · Decision threshold '+fix(P.threshold),overview],
 ['Threshold lab','Explore the decision threshold','Validation • 114 records','Move the cutoff and miss-cost multiplier to compare misses, workload and cost.',lab],
 ['Models','Model comparison','Validation • 114 records',names.length+' candidate models evaluated on validation and 5-fold cross-validation.',models],
 ['Data explorer','Inside the dataset','Training analysis • 341 records','Wisconsin Diagnostic Breast Cancer dataset · UCI Machine Learning Repository',data],
 ['Simulator','Simulate a review decision','Offline • Synthetic inputs','Adjust a synthetic feature profile to see how the locked '+P.name.toLowerCase()+' model scores it.',simulator]
];
let current=0,exportRows=[],example=1,values=L.examples[1].slice();
let showAllDrivers=false, labMissCost=D.miss_cost, labChartMode='rp';
let sortState={col:null,dir:-1}, modelChartMetric='roc', tuneFilter='all', tuneChosenOnly=false;
let theme='light';

function applyTheme(next){
 theme=next==='dark'?'dark':'light';
 document.documentElement?.setAttribute?.('data-theme',theme);
 const btn=$('themeToggle');
 if(btn){
  btn.textContent=theme==='dark'?'Light':'Dark';
  btn.setAttribute?.('aria-label',theme==='dark'?'Switch to light mode':'Switch to dark mode');
 }
 try{localStorage.setItem('cellscope_theme',theme)}catch{}
}
(function initTheme(){
 let saved='light';
 try{saved=localStorage.getItem('cellscope_theme')||'light'}catch{}
 applyTheme(saved);
 const btn=$('themeToggle');
 if(btn)btn.onclick=()=>applyTheme(theme==='dark'?'light':'dark');
})();

function activate(i){
 current=i;
 document.querySelectorAll('nav button').forEach((b,j)=>{
  b.classList?.toggle?.('active',j===i);b.setAttribute?.('aria-pressed',j===i);
 });
 $('section').textContent='AIC 354   /   Classification lab';
 document.querySelector('h1').textContent=pages[i][1];
 $('subtitle').textContent=pages[i][3];$('badge').textContent=pages[i][2];
 pages[i][4]();window.scrollTo?.(0,0);
}
function esc(s){
 return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function table(head,rows,mark=()=>false,cls=()=>''){
 return '<div class="scroll padSm"><table><thead><tr>'+head.map((h,i)=>{
  if(typeof h==='object')return '<th class="'+h.cls+'" data-col="'+i+'">'+h.label+'</th>';
  return '<th class="'+cls(i)+'">'+h+'</th>';
 }).join('')+
 '</tr></thead><tbody>'+rows.map((row,i)=>'<tr class="'+(mark(i)?'chosen':'')+'">'+
 row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function matrix(r){
 return '<div class="matrix"><small>Actual ↓</small><small>Routine</small><small>Priority</small>'+
 ['Benign','Malignant'].map((label,i)=>'<small>'+label+'</small>'+
 (i?[['fn','Missed'],['tp','Detected']]:[['tn','Correct'],['fp','False alarm']]).map(([k,s])=>
 '<div class="cell '+(k[0]==='f'?'warn':'')+'"><b>'+r[k]+'</b>'+s+' · '+k.toUpperCase()+'</div>').join('')).join('')+'</div>';
}
function metrics(items){
 return '<div class="metrics">'+items.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>';
}
function bars(labels,vals,n){
 const rows=vals.map((v,i)=>[labels[i],v]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
 const maxV=Math.abs(rows[0][1])||1;
 return rows.slice(0,n).map(([label,v])=>'<div class="bar"><span>'+esc(label)+'</span><div class="track"><i style="width:'+
 (100*Math.abs(v)/maxV).toFixed(2)+'%;background:'+(v>=0?'var(--green)':'var(--orange-bar)')+'"></i></div><b>'+
 (v>0?'+':'')+fix(v,3)+'</b></div>').join('');
}
function cellArt(){
 let s='<svg class="rings" viewBox="0 0 310 280" aria-hidden="true">';
 for(let i=0;i<31;i++){
  let pts=[];
  for(let j=0;j<=180;j++){
   let a=Math.PI*j/90,r=20+i*3.65+Math.sin(3*a+i*.07)*(3+i*.25)+Math.cos(5*a-i*.04)*(1+i*.13);
   pts.push([171+r*Math.cos(a)+11*Math.sin(i*.16),137+r*.92*Math.sin(a)].map(v=>v.toFixed(1)).join(','));
  }
  s+='<polygon fill="none" stroke="#baf5ba" stroke-width="1" opacity="'+(.72-i*.016).toFixed(3)+'" points="'+pts.join(' ')+'"/>';
 }
 return s+'</svg>';
}
function plot(series,xlabel,ylabel,marker=null,points=[],opts={}){
 const W=480,H=232,X=x=>46+x*412,Y=y=>188-168*y;
 let s='<svg viewBox="0 0 '+W+' '+H+'" class="chart" role="img" aria-label="'+esc(ylabel)+' by '+esc(xlabel)+'">';
 if(opts.band){
  const [y0,y1,fill]=opts.band;
  s+='<rect x="46" y="'+Y(y1)+'" width="412" height="'+(Y(y0)-Y(y1))+'" fill="'+fill+'"/>';
 }
 const yMax=opts.yMax??1;
 const yTicks=opts.yTicks??[0,.25,.5,.75,1];
 for(const a of yTicks){
  const yn=a/yMax;
  s+='<path stroke="var(--grid)" fill="none" d="M46 '+Y(yn)+'H458"/>'+
  '<text x="38" y="'+(Y(yn)+4)+'" text-anchor="end">'+(yMax>1?Math.round(a):a)+'</text>';
 }
 for(let i=0;i<=4;i++){
  const a=i/4;
  s+='<path stroke="var(--grid)" fill="none" d="M'+X(a)+' 20V188"/>'+
  '<text x="'+X(a)+'" y="206" text-anchor="middle">'+a+'</text>';
 }
 s+='<text x="46" y="12" class="axisTitle">'+esc(ylabel)+'</text><text x="252" y="226" text-anchor="middle" class="axisTitle">'+esc(xlabel)+'</text>';
 for(const [pairs,color,dashed] of series){
  s+='<polyline points="'+pairs.map(([x,y])=>X(x)+','+Y(y/yMax)).join(' ')+'" fill="none" stroke="'+color+
  '" stroke-width="'+(dashed?1.6:2.8)+'" stroke-linejoin="round" '+(dashed?'stroke-dasharray="4 4"':'')+'/>';
 }
 if(marker!==null)s+='<path stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3" d="M'+X(marker)+' 20V188"/>';
 points.forEach(([x,y,c])=>s+='<circle cx="'+X(x)+'" cy="'+Y(y/yMax)+'" r="5" fill="'+c+'" stroke="var(--surface)" stroke-width="1.8"/>');
 return s+'</svg>';
}
function overview(){
 const a=F.interval, metGoal=F.recall>=D.floor;
 $('page').innerHTML=`<div class="stack"><div class="grid">
 <section class="card hero">${cellArt()}
 <div class="heroTop"><div><div class="label">Malignant case recall</div>
 <div class="big">${pct(F.recall)}</div><p>${F.tp} of ${F.tp+F.fn} malignant cases flagged for priority review</p></div>
 <span class="heroCost">Cost ${F.cost} units · ${F.fp} FP / ${F.fn} FN</span></div>
 <div class="ciWrap">
  <div class="ciBar" role="img" aria-label="95% Wilson confidence interval from ${pct(a[0])} to ${pct(a[1])}">
   <span class="ciSpan" style="left:${pct(a[0])};width:${pct(Math.max(0.005,a[1]-a[0]))}"></span>
   <span class="ciGoal" style="left:${pct(D.floor)}" title="${pct(D.floor)} goal"></span>
   <span class="ciDot" style="left:${pct(F.recall)}"></span>
  </div>
  <div class="ciLegend"><span>95% Wilson CI: ${pct(a[0])} – ${pct(a[1])}</span><span>Goal: ${pct(D.floor)}</span></div>
 </div>
 ${metrics([['Accuracy',pct(F.accuracy)],['Precision',pct(F.precision)],['F1-score',pct(F.f1)],['MCC',fix(F.mcc,3)]])}</section>
 <section class="card"><div class="row"><h2>Confusion matrix</h2><span class="tag">${F.flags} priority flags</span></div>
 ${matrix(F)}<p>Columns show the model’s decision at threshold <b>${fix(P.threshold)}</b>. Specificity: <b>${pct(F.specificity)}</b>. Both queues still receive human review.</p></section></div>
 <div class="note ${metGoal?'ok':''}"><b>Recall ${metGoal?'met':'fell below'} the ${pct(D.floor)} validation goal.</b><span>The test set contained ${F.fn} missed case${F.fn===1?'':'s'} and ${F.fp} false alarm${F.fp===1?'':'s'}. The cutoff stayed fixed for this evaluation.</span></div>
 <div class="grid"><section class="card"><div class="row"><h2>What drives the score?</h2><div class="controls"><button class="segBtn textBtn" id="toggleDrivers">${showAllDrivers?'Top 8':'Show all 30'}</button><button class="textBtn" id="try">Try simulator →</button></div></div>
 <p>Standardized ${esc(P.name)} coefficients${L.transform==='log1p'?' (applied after log1p transform)':''}</p>
 <div class="${showAllDrivers?'driverList':''}" id="drivers">${bars(L.features,L.coef,showAllDrivers?L.features.length:8)}</div>
 <small>Green increases log-odds when other inputs stay fixed; orange lowers it. Correlated measurements can share influence.</small></section>
 <section class="card"><div class="row"><h2>Ranking & calibration</h2><div class="seg">
 <button id="roc" type="button">ROC</button><button id="pr" type="button">Precision–recall</button></div></div>
 <div id="curve"></div></section></div></div>`;
 function curve(k){
  const roc=k==='roc',prev=(F.tp+F.fn)/(F.tp+F.fn+F.tn+F.fp);
  $('roc').classList?.toggle?.('active',roc);$('pr').classList?.toggle?.('active',!roc);
  $('curve').innerHTML='<p class="padSm">'+(roc?'ROC-AUC &nbsp; <b>'+fix(F.roc,4)+'</b>':'PR-AUC &nbsp; <b>'+fix(F.pr_auc,4)+'</b> &nbsp; AP &nbsp; <b>'+fix(F.ap,4)+'</b>')+
   ' &nbsp; Brier &nbsp; <b>'+fix(F.brier,4)+'</b> &nbsp; Log loss &nbsp; <b>'+fix(F.log_loss,4)+'</b></p>'+
   plot([[roc?[[0,0],[1,1]]:[[0,prev],[1,prev]],'#8aa7a2',true],[D.curves[k],'var(--green)']],
   roc?'False positive rate':'Recall',roc?'True positive rate':'Precision',null,
   [[roc?1-F.specificity:F.recall,roc?F.recall:F.precision,'var(--orange-bar)']])+
   '<small>Orange dot = locked cutoff ('+fix(P.threshold)+'). Dashed line = '+(roc?'chance ranking.':'positive prevalence ('+pct(prev)+').')+'</small>';
 }
 $('roc').onclick=()=>curve('roc');$('pr').onclick=()=>curve('pr');curve('roc');
 $('try').onclick=()=>activate(4);
 $('toggleDrivers').onclick=()=>{showAllDrivers=!showAllDrivers;overview()};
 exportRows=[{model:P.name,...F,interval:F.interval.join(' to ')}];
}
function lab(){
 $('page').innerHTML=`<div class="stack"><div class="grid"><section class="card">
 <div class="row"><h2>Threshold settings</h2><select aria-label="Select classifier" id="clf">${names.map(n=>'<option>'+esc(n)+'</option>').join('')}</select></div>
 <div class="row pad"><label for="threshold">Flag when score ≥</label><b class="bigNum" id="cut"></b></div>
 <input id="threshold" type="range" min="1" max="99" value="${Math.round(P.threshold*100)}">
 <div class="row"><small>0.01 · More flags</small><small>0.99 · Fewer flags</small></div>
 <div class="seg padSm"><button id="default" type="button">Default 0.50</button><button id="best" type="button">Locked policy</button><button id="wide" type="button">High coverage 0.10</button></div>
 <div class="padSm"><small><b>Miss-cost multiplier</b> (per missed malignant case vs 1 per false alarm)</small>
 <div class="seg padSm" id="costPills">${[1,2,5,10,20].map(c=>'<button type="button" data-cost="'+c+'">'+c+'×</button>').join('')}</div></div></section>
 <section class="card" id="labmatrix" aria-live="polite"></section></div>
 <section class="card" id="labmetrics"></section>
 <div class="grid"><section class="card"><div class="row"><h2>Threshold curve</h2><div class="seg"><button type="button" id="modeRP">Recall &amp; precision</button><button type="button" id="modeCost">Cost &amp; F1</button></div></div>
 <p id="sweepLegend"></p><div id="sweep"></div></section>
 <section class="card"><h2>What changes?</h2><div id="impact"></div><p class="padSm">These 99 cutoffs use validation predictions only. Exploring here leaves the test results and simulator unchanged.</p><button class="textBtn padSm" id="compare">Compare all models →</button></section></div></div>`;
 $('clf').value=P.name;
 function syncCostPills(){
  document.querySelectorAll('#costPills button').forEach(b=>b.classList?.toggle?.('active',+b.dataset?.cost===labMissCost));
 }
 function update(){
  const n=$('clf').value,g=M[n].grid,r=g[+$('threshold').value-1],base=g[49];
  const cost=labMissCost*r.fn+r.fp, baseCost=labMissCost*base.fn+base.fp;
  $('cut').textContent=fix(r.t);
  $('labmatrix').innerHTML='<div class="row"><h2>Validation decisions</h2><span class="tag '+(r.recall>=D.floor?'okTag':'warnTag')+'">'+r.flags+' flags</span></div>'+matrix(r)+
   '<p>Cost = '+labMissCost+' × '+r.fn+' misses + '+r.fp+' false alarms = <b>'+cost+' units</b>'+(r.oof_recall!==undefined?' &nbsp;·&nbsp; OOF recall: <b>'+pct(r.oof_recall)+'</b>':'')+'</p>';
  $('labmetrics').innerHTML=metrics([['Recall',pct(r.recall)],['Precision',pct(r.precision)],['F1-score',pct(r.f1)],['MCC',fix(r.mcc??0,3)]]);
  $('modeRP').classList?.toggle?.('active',labChartMode==='rp');
  $('modeCost').classList?.toggle?.('active',labChartMode==='cost');
  if(labChartMode==='rp'){
   $('sweepLegend').innerHTML='<b style="color:var(--green)">● Recall</b> &nbsp; <b style="color:var(--orange-bar)">● Precision</b> &nbsp; ┊ Cutoff &nbsp; <span style="background:var(--band-bg);padding:1px 6px;border-radius:4px">≥'+pct(D.floor)+' zone</span>';
   $('sweep').innerHTML=plot(['recall','precision'].map((k,i)=>[g.map(a=>[a.t,a[k]]),i?'var(--orange-bar)':'var(--green)']),'Threshold','Metric',r.t,[],{band:[D.floor,1,'var(--band-bg)']});
  }else{
   const costs=g.map(a=>labMissCost*a.fn+a.fp);
   const rawMax=Math.max(10,...costs);
   const step=Math.max(10,Math.ceil(rawMax/4/10)*10);
   const yMax=step*4;
   const yTicks=[0,step,step*2,step*3,yMax];
   $('sweepLegend').innerHTML='<b style="color:var(--orange-bar)">● Weighted cost ('+labMissCost+'×FN+FP)</b> &nbsp; <b style="color:var(--green)">● F1 (scaled)</b> &nbsp; ┊ Selected cutoff';
   $('sweep').innerHTML=plot([[g.map((a,idx)=>[a.t,costs[idx]]),'var(--orange-bar)'],[g.map(a=>[a.t,a.f1*yMax]),'var(--green)',true]],'Threshold','Cost units',r.t,[[r.t,cost,'var(--orange-bar)']],{yMax,yTicks});
  }
  $('impact').innerHTML=table(['Outcome','At 0.50','Selected'],[['Missed cases',base.fn,r.fn],['False alarms',base.fp,r.fp],['Cost ('+labMissCost+'×)',baseCost,cost]])+
  '<p class="padSm"><b>'+(r.recall>=D.floor?'Meets':'Below')+' the '+pct(D.floor)+' recall goal.</b> '+(r.flags?'':'Precision is set to zero when there are no flags.')+'</p>';
  exportRows=g.map(x=>({model:n,miss_cost:labMissCost,dynamic_cost:labMissCost*x.fn+x.fp,...x}));
  syncCostPills();
 }
 $('threshold').oninput=update;$('clf').onchange=update;
 $('default').onclick=()=>{$('threshold').value=50;update()};
 $('best').onclick=()=>{$('clf').value=P.name;$('threshold').value=Math.round(P.threshold*100);labMissCost=D.miss_cost;update()};
 $('wide').onclick=()=>{$('threshold').value=10;update()};
 $('modeRP').onclick=()=>{labChartMode='rp';update()};
 $('modeCost').onclick=()=>{labChartMode='cost';update()};
 document.querySelectorAll('#costPills button').forEach(b=>b.onclick=()=>{labMissCost=+b.dataset.cost;update()});
 $('compare').onclick=()=>activate(2);update();
}
function models(){
 const colDefs=[
  {key:'name',label:'Model',num:false},
  {key:'accuracy',label:'Accuracy',num:true},
  {key:'precision',label:'Precision',num:true},
  {key:'recall',label:'Recall',num:true},
  {key:'f1',label:'F1',num:true},
  {key:'mcc',label:'MCC',num:true},
  {key:'fp',label:'FP',num:true},
  {key:'fn',label:'FN',num:true},
  {key:'roc',label:'ROC-AUC',num:true},
  {key:'pr_auc',label:'PR-AUC',num:true},
  {key:'ap',label:'AP',num:true},
  {key:'brier',label:'Brier',num:true}
 ];
 const rawRows=names.map(n=>{
  const m=M[n],r=m.grid[49];
  return {name:n,accuracy:r.accuracy,precision:r.precision,recall:r.recall,f1:r.f1,mcc:r.mcc??0,fp:r.fp,fn:r.fn,roc:m.roc,pr_auc:m.pr_auc,ap:m.ap,brier:m.brier,fit_ms:m.fit_ms,batch_ms:m.batch_ms};
 });
 const metricOpts=[
  ['roc','ROC-AUC',false,4],['ap','Average Precision',false,4],['f1','F1-score',false,4],
  ['mcc','MCC',false,4],['brier','Brier (lower better)',true,4],['fit_ms','Fit time (ms)',true,2]
 ];
 const tuneModels=['all',...new Set(D.tuning.map(s=>s.model))];
 $('page').innerHTML=`<div class="stack">
 <section class="card"><div class="row"><h2>Visual model comparison</h2><div class="seg" id="metricBtns">${metricOpts.map(([k,label])=>'<button type="button" data-m="'+k+'">'+label+'</button>').join('')}</div></div>
 <p>Comparing all ${names.length} models on validation (common cutoff 0.50 for F1/MCC). Locked policy model highlighted.</p>
 <div id="modelBars" class="padSm"></div></section>
 <section class="card"><div class="row"><h2>Common cutoff · 0.50 (click headers to sort)</h2><button id="goLab" class="textBtn">Explore thresholds →</button></div>
 <div id="modelTable"></div>
 <p class="padSm">The highlighted model was selected after threshold search across validation and 5-fold out-of-fold predictions. Lower Brier score indicates better probability calibration.</p></section>
 <div class="gridEqual"><section class="card"><h2>Training and inference</h2><p>Median milliseconds per fit and per 114-row batch</p>
 ${table(['Model','Fit (ms)','Batch (ms)'],names.map(n=>[esc(n),fix(M[n].fit_ms,3),fix(M[n].batch_ms,3)]),i=>names[i]===P.name)}
 <p class="padSm">Three refits and 15 prediction runs. Cross-validation time is excluded. Timings vary across devices.</p></section>
 <section class="card"><h2>Why this policy?</h2><p>We required at least ${pct(D.floor)} recall on both validation and 5-fold out-of-fold training predictions, then minimized combined weighted mistakes. A logistic model could cost up to four extra combined units for easier auditing.</p>
 <p class="padSm"><b>${esc(P.name)} at ${fix(P.threshold)}</b> achieved a validation cost of ${P.cost} (combined dev cost ${P.dev_cost}). Ties favor fewer misses and then the cutoff nearest 0.50.</p>
 <h3 class="padSm">If the cost of a miss changes</h3>
 ${table(['Miss cost','Model','Cutoff','Val cost','Dev cost'],D.sensitivity.map(s=>[s.miss_cost,esc(s.name),fix(s.threshold),s.cost,s.dev_cost??'—']),i=>D.sensitivity[i].miss_cost===D.miss_cost)}
 </section></div>
 <section class="card"><div class="row"><h2>Hyperparameter search</h2><div class="controls">
 <select id="tuneFilter" aria-label="Filter tuning by model">${tuneModels.map(m=>'<option value="'+esc(m)+'">'+(m==='all'?'All models ('+D.tuning.length+')':esc(m))+'</option>').join('')}</select>
 <label class="checkLabel"><input type="checkbox" id="tuneChosen"> Chosen only</label></div></div>
 <p>Five stratified training folds · highest mean average precision per model highlighted</p>
 <div id="tuneTable"></div></section></div>`;

 function renderBars(){
  const opt=metricOpts.find(o=>o[0]===modelChartMetric)||metricOpts[0];
  const [key,,lowerBetter,dec]=opt;
  document.querySelectorAll('#metricBtns button').forEach(b=>b.classList?.toggle?.('active',b.dataset?.m===key));
  const sorted=[...rawRows].sort((a,b)=>lowerBetter?(a[key]-b[key]):(b[key]-a[key]));
  const maxV=Math.max(1e-9,...sorted.map(r=>Math.abs(r[key])));
  $('modelBars').innerHTML=sorted.map(r=>'<div class="bar modelBar '+(r.name===P.name?'chosenBar':'')+'"><span>'+esc(r.name)+(r.name===P.name?' ★':'')+'</span><div class="track"><i style="width:'+
   (100*Math.max(0,r[key])/maxV).toFixed(2)+'%;background:'+(r.name===P.name?'var(--green)':r.name==='Majority'?'#8aa7a2':'#4f9c92')+'"></i></div><b>'+fix(r[key],dec)+'</b></div>').join('');
 }
 function renderModelTable(){
  const list=[...rawRows];
  if(sortState.col!==null){
   const cd=colDefs[sortState.col];
   list.sort((a,b)=>cd.num?sortState.dir*(a[cd.key]-b[cd.key]):sortState.dir*a[cd.key].localeCompare(b[cd.key]));
  }
  const head=colDefs.map((cd,i)=>({
   label:cd.label+(sortState.col===i?(sortState.dir>0?' ▲':' ▼'):''),
   cls:'sortable'+(sortState.col===i?' sorted':'')
  }));
  const body=list.map(r=>[esc(r.name),pct(r.accuracy),pct(r.precision),pct(r.recall),pct(r.f1),fix(r.mcc,4),r.fp,r.fn,fix(r.roc,4),fix(r.pr_auc,4),fix(r.ap,4),fix(r.brier,4)]);
  $('modelTable').innerHTML=table(head,body,i=>list[i].name===P.name);
  document.querySelectorAll('#modelTable th.sortable').forEach(th=>{
   th.onclick=()=>{
    const c=+th.dataset.col;
    sortState=sortState.col===c?{col:c,dir:-sortState.dir}:{col:c,dir:colDefs[c].num?-1:1};
    renderModelTable();
   };
  });
 }
 function renderTune(){
  const rows=D.tuning.filter(s=>(tuneFilter==='all'||s.model===tuneFilter)&&(!tuneChosenOnly||s.chosen));
  $('tuneTable').innerHTML=table(['Model','Settings','Train AP','CV AP','Fold SD'],rows.map(s=>[esc(s.model),esc(s.params),fix(s.train_ap,4),fix(s.cv_ap,4),fix(s.sd,4)]),i=>rows[i].chosen);
 }
 document.querySelectorAll('#metricBtns button').forEach(b=>b.onclick=()=>{modelChartMetric=b.dataset.m;renderBars()});
 $('tuneFilter').value=tuneFilter;
 $('tuneFilter').onchange=()=>{tuneFilter=$('tuneFilter').value;renderTune()};
 $('tuneChosen').checked=tuneChosenOnly;
 $('tuneChosen').onchange=()=>{tuneChosenOnly=Boolean($('tuneChosen').checked);renderTune()};
 $('goLab').onclick=()=>activate(1);
 renderBars();renderModelTable();renderTune();
 exportRows=names.map(n=>{const {grid,...v}=M[n];return {model:n,...grid[49],...v}});
}
function pcaChart(){
 const x=E.bins.map(b=>b[0]),y=E.bins.map(b=>b[1]);
 const xmin=Math.floor(Math.min(...x))-1,xmax=Math.ceil(Math.max(...x))+1;
 const ymin=Math.floor(Math.min(...y))-1,ymax=Math.ceil(Math.max(...y))+1;
 const X=v=>42+452*(v-xmin)/(xmax-xmin),Y=v=>262-232*(v-ymin)/(ymax-ymin);
 let s='<svg viewBox="0 0 520 306" class="chart" role="img" aria-label="Binned PCA projection"><text x="42" y="16" class="axisTitle">PC2 · '+pct(E.variance[1])+'</text>';
 for(let i=xmin;i<=xmax;i++)if(i%5===0)s+='<path stroke="var(--grid)" d="M'+X(i)+' 26V262"/><text x="'+X(i)+'" y="280" text-anchor="middle">'+i+'</text>';
 for(let i=ymin;i<=ymax;i++)if(i%4===0)s+='<path stroke="var(--grid)" d="M42 '+Y(i)+'H494"/><text x="32" y="'+(Y(i)+4)+'" text-anchor="end">'+i+'</text>';
 E.bins.forEach(([a,b,c,n])=>s+='<circle cx="'+X(a)+'" cy="'+Y(b)+'" r="'+(2.2+Math.sqrt(n)*1.9).toFixed(2)+'" fill="'+(c?'#d46930':'#0d9484')+'" opacity=".72"><title>'+n+(c?' malignant':' benign')+'</title></circle>');
 return s+'<text x="268" y="302" text-anchor="middle" class="axisTitle">PC1 · '+pct(E.variance[0])+'</text></svg>';
}
function screeChart(){
 const vals=E.variance.slice(0,10);
 let cum=0;const cumPts=[];
 const W=480,H=232,X=i=>48+i*42,Y=v=>190-166*v;
 let s='<svg viewBox="0 0 '+W+' '+H+'" class="chart" role="img" aria-label="PCA cumulative variance scree plot">';
 for(const a of [0,.25,.5,.75,1]){
  s+='<path stroke="var(--grid)" d="M40 '+Y(a)+'H458"/><text x="34" y="'+(Y(a)+4)+'" text-anchor="end">'+Math.round(a*100)+'%</text>';
 }
 vals.forEach((v,i)=>{
  cum+=v;cumPts.push([X(i)+14,Y(cum)]);
  const h=166*v;
  s+='<rect x="'+X(i)+'" y="'+(190-h)+'" width="28" height="'+h+'" rx="4" fill="#4f9c92" opacity="0.82"><title>PC'+(i+1)+': '+pct(v)+'</title></rect>'+
  '<text x="'+(X(i)+14)+'" y="207" text-anchor="middle">PC'+(i+1)+'</text>';
 });
 s+='<polyline points="'+cumPts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="var(--orange-bar)" stroke-width="2.6" stroke-linejoin="round"/>';
 cumPts.forEach(([px,py],i)=>s+='<circle cx="'+px+'" cy="'+py+'" r="4" fill="var(--orange-bar)" stroke="var(--surface)" stroke-width="1.5"><title>Cumulative PC1–'+(i+1)+': '+pct(E.variance.slice(0,i+1).reduce((a,b)=>a+b,0))+'</title></circle>');
 return s+'<text x="40" y="13" class="axisTitle">Explained variance</text><text x="250" y="226" text-anchor="middle" class="axisTitle">First 10 principal components</text></svg>';
}
function data(){
 const summary=E.feature_summary||[];
 $('page').innerHTML=`<div class="stack"><section class="card">${metrics([['Total records','569'],['Benign · 0','357'],['Malignant · 1','212'],['Numeric features','30']])}</section>
 <div class="gridEqual"><section class="card"><h2>Principal component analysis</h2><p><b style="color:var(--green)">● Benign</b> &nbsp; <b style="color:var(--orange-bar)">● Malignant</b> &nbsp; Circle size reflects bin count.</p>
 ${pcaChart()}<p>Two components retain <b>${pct(E.variance[0]+E.variance[1])}</b> of standardized training variance. Labels color the projection after fitting.</p></section>
 <section class="card"><h2>Cumulative variance (scree)</h2><div class="screeLegend"><span><b style="color:#4f9c92">▮</b> Individual PC</span><span><b style="color:var(--orange-bar)">●</b> Cumulative</span></div>
 ${screeChart()}<p>First 10 components capture <b>${pct(E.variance.slice(0,10).reduce((a,b)=>a+b,0))}</b> of training variance. All 30 features remain available to the classifiers.</p></section></div>
 <div class="gridEqual"><section class="card"><h2>Stratified split</h2>${table(['Subset','Benign','Malignant','Total'],D.split.map((s,i)=>[['Training','Validation','Test'][i],s.negative,s.positive,s.n]))}
 <h3 class="padSm">Quality checks</h3><p>No missing cells or duplicate feature rows were found. The 1.5 × IQR rule flagged <b>${E.cells}</b> values across <b>${E.outliers}</b> training records. Extreme measurements were retained because unusual cases may carry signal.</p>
 <h3 class="padSm">Feature scaling</h3><p>At the same k and 0.50 cutoff, KNN recall changed from <b>${pct(D.raw.recall)}</b> without scaling to <b>${pct(M.KNN.grid[49].recall)}</b> after standardization.</p></section>
 <section class="card"><h2>Shared information</h2><p>${E.correlated} training feature pairs have |Pearson r| ≥ 0.90. The eight strongest pairs appear below.</p>
 ${table(['First measurement','Second measurement','Correlation'],E.pairs.map(([a,b,r])=>[esc(a),esc(b),fix(r,4)]))}</section></div>
 ${summary.length?`<section class="card"><div class="row"><h2>Feature audit (training set)</h2><input type="search" id="featSearch" class="searchInput" placeholder="Search 30 features…" aria-label="Search features"></div><div id="featTable"></div></section>`:''}
 <section class="card"><p>Source · Wolberg et al. (1993), <a href="https://doi.org/10.24432/C5DW2B" target="_blank" rel="noopener">UCI WDBC</a>. Accessed 25 December 2026 via scikit-learn. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. ID omitted, positive label recoded, results aggregated.</p></section></div>`;
 function renderFeatures(q=''){
  const term=q.trim().toLowerCase();
  const rows=summary.filter(f=>f.feature.toLowerCase().includes(term));
  const el=$('featTable');
  if(!el)return;
  el.innerHTML=rows.length?table(['Feature','Min','Benign median','Malignant median','Max','IQR flags'],
   rows.map(f=>[esc(f.feature),fix(f.min,4),fix(f.benign_median,4),fix(f.malignant_median,4),fix(f.max,4),f.iqr_flags])):'<p class="padSm">No features match “'+esc(q)+'”.</p>';
 }
 if(summary.length){
  renderFeatures();
  const inp=$('featSearch');
  if(inp)inp.oninput=()=>renderFeatures(inp.value);
 }
 exportRows=E.variance.map((v,i)=>({component:i+1,variance:v,cumulative:E.variance.slice(0,i+1).reduce((a,b)=>a+b,0)}));
}
function simulator(){
 const isLog=L.transform==='log1p';
 $('page').innerHTML=`<div class="stack"><div class="note"><b>Classroom examples only.</b><span>Use synthetic measurements. Never enter patient information. Scores are uncalibrated and cannot establish a diagnosis.</span></div>
 <div class="grid"><section class="card"><div class="row"><h2>Example profile</h2><button class="textBtn" id="reset" type="button">Reset profile</button></div>
 <div class="seg padSm" id="presets">${['Lower score','Near cutoff','Higher score'].map((v,i)=>'<button type="button" data-id="'+i+'">'+v+'</button>').join('')}</div>
 <p class="padSm">Examples blend training class averages. Adjust any number box or synced slider within its observed training range.</p>
 <div id="entries" class="padSm">${['Mean values','Standard errors','Largest values · mean of top three'].map((title,j)=>
 '<details '+(j===0?'open':'')+'><summary>'+title+'</summary><div class="fields">'+
 L.features.slice(j*10,j*10+10).map((f,k)=>{
  const i=k+j*10,step=(L.maximum[i]-L.minimum[i])/200;
  return '<div class="fieldCard"><label for="x'+i+'">'+esc(f)+'</label>'+
  '<input type="number" required step="any" id="x'+i+'" min="'+L.minimum[i]+'" max="'+L.maximum[i]+'">'+
  '<input type="range" class="miniSlider" id="r'+i+'" min="'+L.minimum[i]+'" max="'+L.maximum[i]+'" step="'+step.toExponential(4)+'" aria-label="'+esc(f)+' slider">'+
  '<div class="fieldMeta"><span>'+L.minimum[i]+'</span><span>'+L.maximum[i]+'</span></div></div>';
 }).join('')+'</div></details>').join('')}</div>
 </section><div><section class="card" id="score" aria-live="polite"></section>
 <section class="card pad"><h2>How the score works</h2><p>${isLog?'Each measurement is transformed with <code>log(1 + x)</code> to reduce right skew, then centered on the training mean and divided by its training standard deviation.':'Each measurement is centered on the training mean and divided by its training standard deviation.'} Multiplying by its coefficient gives a contribution to the log-odds.</p><p class="padSm">Sum these contributions and the intercept, then apply the sigmoid. A score ≥ <b>${fix(P.threshold)}</b> puts the example in the priority queue.</p></section></div></div></div>`;
 const inputs=L.features.map((f,i)=>$('x'+i));
 const sliders=L.features.map((f,i)=>$('r'+i));
 function compute(){
  const bad=inputs.findIndex(x=>!x.validity.valid||!Number.isFinite(x.valueAsNumber));
  $('download').disabled=bad!==-1;
  if(bad!==-1){$('score').innerHTML='<h2>Check '+esc(L.features[bad])+'</h2><p>Enter a number from '+L.minimum[bad]+' to '+L.maximum[bad]+'.</p>';exportRows=[];return}
  values=inputs.map(x=>x.valueAsNumber);
  const parts=values.map((x,i)=>{
   const v=isLog?Math.log1p(x):x;
   return (v-L.mean[i])/L.scale[i]*L.coef[i];
  });
  const logit=parts.reduce((a,b)=>a+b,L.intercept),score=1/(1+Math.exp(-logit));
  const priority=score>=P.threshold,decision=priority?'Priority review':'Routine review';
  $('score').innerHTML='<div class="row"><div class="label">Model score</div><span class="tag '+(priority?'warnTag':'okTag')+'">'+decision+'</span></div>'+
   '<div class="bigNum" id="number">'+fix(score,6)+'</div>'+
   '<div class="gaugeWrap"><div class="gauge"><span class="gaugeFill" style="width:'+pct(score)+';background:'+(priority?'var(--orange-bar)':'var(--green)')+'"></span><span class="gaugeCut" style="left:'+pct(P.threshold)+'" title="Cutoff '+fix(P.threshold)+'"></span></div>'+
   '<div class="gaugeLabels"><span>0.00</span><span>Cutoff '+fix(P.threshold)+'</span><span>1.00</span></div></div>'+
   '<p>Both queues require human review. The decision uses the unrounded score.</p><h3 class="pad">Largest contributions to log-odds</h3>'+bars(L.features,parts,8)+'<p>Green raises the score. Orange lowers it. Intercept = '+fix(L.intercept,3)+'. Total log-odds = '+fix(logit,3)+'.</p>';
  exportRows=[{score,decision,threshold:P.threshold,logit,transform:L.transform||'none'}];
 }
 function load(i){
  example=i;
  inputs.forEach((x,j)=>{x.value=L.examples[i][j];if(sliders[j])sliders[j].value=L.examples[i][j]});
  document.querySelectorAll('#presets button').forEach((b,j)=>b.classList?.toggle?.('active',i===j));
  compute();
 }
 sliders.forEach((sl,j)=>{if(sl)sl.oninput=()=>{const raw=Number(sl.value);const clamped=Math.min(L.maximum[j],Math.max(L.minimum[j],raw));inputs[j].value=clamped===raw?Number(raw.toPrecision(6)):clamped;if(Number(inputs[j].value)<L.minimum[j]||Number(inputs[j].value)>L.maximum[j])inputs[j].value=clamped;compute()}});
 document.querySelectorAll('#presets button').forEach(b=>b.onclick=()=>load(+b.dataset.id));
 $('reset').onclick=()=>load(example);
 $('entries').oninput=e=>{
  if(e?.target?.id?.startsWith?.('x')){
   const idx=+e.target.id.slice(1);
   if(sliders[idx]&&inputs[idx].validity.valid)sliders[idx].value=inputs[idx].value;
  }
  compute();
 };
 load(example);
}
$('download').onclick=()=>{
 if(!exportRows.length)return;
 const keys=Object.keys(exportRows[0]);
 const csv=[keys,...exportRows.map(row=>keys.map(k=>row[k]))].map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='CellScope_'+['test','thresholds','models','pca','demo'][current]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
pages.forEach(([name],i)=>{
 const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>activate(i);document.querySelector('nav').appendChild(b);
});
document.querySelector('nav').addEventListener('click',()=>{$('download').disabled=false});
activate(0);
