"use strict";
// All plots are drawn from aggregate data. The test set has no threshold control.
const $=id=>document.getElementById(id), pct=x=>(100*x).toFixed(1)+'%', fix=(x,n=2)=>x.toFixed(n);
const F=D.final, L=D.linear, P=D.policy, M=D.models, E=D.eda;
const pages=[
 ['Overview','Review performance','Held-out test • 114 records',P.name+' · All 30 measurements · Decision threshold '+fix(P.threshold),overview],
 ['Threshold lab','Explore the decision threshold','Validation • 114 records','Move the cutoff to compare missed cases, workload and false alarms.',lab],
 ['Models','Model comparison','Validation • 114 records',Object.keys(M).length+' candidate models evaluated on validation and 5-fold cross-validation.',models],
 ['Data explorer','Inside the dataset','Training analysis • 341 records','Wisconsin Diagnostic Breast Cancer dataset · UCI Machine Learning Repository',data],
 ['Simulator','Simulate a review decision','Offline • Synthetic inputs','Adjust a synthetic feature profile to see how the locked logistic model scores it.',simulator]
];
let current=0,exportRows=[],example=1,values=L.examples[1].slice();
const names=Object.keys(M);
function activate(i){
 current=i;
 document.querySelectorAll('nav button').forEach((b,j)=>{
  b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i);
 });
 $('section').textContent='AIC 354   /   Classification lab';
 document.querySelector('h1').textContent=pages[i][1];
 $('subtitle').textContent=pages[i][3];$('badge').textContent=pages[i][2];
 pages[i][4]();window.scrollTo(0,0);
}
function table(head,rows,mark=()=>false){
 return '<div class="scroll pad"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+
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
 return rows.slice(0,n).map(([label,v])=>'<div class="bar"><span>'+label+'</span><div class="track"><i style="width:'+
 (100*Math.abs(v)/(Math.abs(rows[0][1])||1))+'%;background:'+(v>=0?'#148579':'#d57848')+'"></i></div><b>'+
 (v>0?'+':'')+fix(v,3)+'</b></div>').join('');
}
// Draw contour rings for the decorative cell illustration.
function cellArt(){
 let s='<svg class="rings" viewBox="0 0 310 280" aria-hidden="true">';
 for(let i=0;i<31;i++){
  let pts=[];
  for(let j=0;j<=200;j++){
   let a=Math.PI*j/100,r=20+i*3.65+Math.sin(3*a+i*.07)*(3+i*.25)+Math.cos(5*a-i*.04)*(1+i*.13);
   pts.push([171+r*Math.cos(a)+11*Math.sin(i*.16),137+r*.92*Math.sin(a)].map(v=>v.toFixed(1)).join(','));
  }
  s+='<polygon fill="none" stroke="#baf5ba" stroke-width="1" opacity="'+(.78-i*.017)+'" points="'+pts.join(' ')+'"/>';
 }
 return s+'</svg>';
}
function plot(series,xlabel,ylabel,marker=null,points=[]){
 const W=480,H=228,X=x=>44+x*414,Y=y=>188-171*y;
 let s='<svg viewBox="0 0 '+W+' '+H+'" class="chart" role="img" aria-label="'+ylabel+' by '+xlabel+'">';
 for(let i=0;i<=4;i++){
  const a=i/4;
  s+='<path stroke="#dbe6e4" fill="none" d="M44 '+Y(a)+'H458 M'+X(a)+' 17V188"/>'+
  '<text x="35" y="'+(Y(a)+4)+'" text-anchor="end">'+a+'</text><text x="'+X(a)+'" y="205" text-anchor="middle">'+a+'</text>';
 }
 s+='<text x="44" y="11">'+ylabel+'</text><text x="251" y="225" text-anchor="middle">'+xlabel+'</text>';
 for(const [pairs,color,dashed] of series){
  s+='<polyline points="'+pairs.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="none" stroke="'+color+
  '" stroke-width="'+(dashed?1.5:3)+'" '+(dashed?'stroke-dasharray="4 4"':'')+'/>';
 }
 if(marker!==null)s+='<path stroke="#122e35" stroke-dasharray="4 3" d="M'+X(marker)+' 17V188"/>';
 points.forEach(([x,y,c])=>s+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.5" fill="'+c+'" stroke="white"/>');
 return s+'</svg>';
}
function overview(){
 const a=F.interval;
 $('page').innerHTML=`<div class="stack"><div class="grid">
 <section class="card hero">${cellArt()}<div><div class="label">Malignant case recall</div>
 <div class="big">${pct(F.recall)}</div><p>${F.tp} of ${F.tp+F.fn} malignant cases flagged for review</p></div>
 <div><p>95% recall interval &nbsp; ${pct(a[0])} – ${pct(a[1])}</p></div>
 ${metrics([['Accuracy',pct(F.accuracy)],['Precision',pct(F.precision)],['F1-score',pct(F.f1)]])}</section>
 <section class="card"><div class="row"><h2>Confusion matrix</h2><span class="tag">${F.flags} priority flags</span></div>
 ${matrix(F)}<p>Columns show the model’s decision. Both queues still receive human review.</p></section></div>
 <div class="note"${F.recall>=D.floor?' style="background:#e4f5ed;border-color:#b9dfd1;color:#106256"':''}><b>Recall ${F.recall>=D.floor?'met':'fell below'} the ${pct(D.floor)} validation goal.</b> The test set contained ${F.fn} missed cases and ${F.fp} false alarms. The cutoff stayed fixed for this evaluation.</div>
 <div class="grid"><section class="card"><div class="row"><h2>What drives the score?</h2><button class="textBtn" id="try">Try simulator →</button></div>
 <p>Largest standardized logistic coefficients</p>${bars(L.features,L.coef,6)}
 <small>Positive coefficients increase the score when other inputs stay fixed. Correlated measurements can share influence.</small></section>
 <section class="card"><div class="row"><h2>Ranking quality</h2><div class="seg">
 <button id="roc">ROC</button><button id="pr">Precision–recall</button></div></div>
 <div id="curve"></div></section></div></div>`;
 function curve(k){
  const roc=k==='roc',prev=(F.tp+F.fn)/(F.tp+F.fn+F.tn+F.fp);
  $('roc').classList.toggle('active',roc);$('pr').classList.toggle('active',!roc);
  $('curve').innerHTML='<p class="pad">'+(roc?'ROC-AUC &nbsp; <b>'+fix(F.roc,4)+'</b>':'PR-AUC &nbsp; <b>'+fix(F.pr_auc,4)+'</b> &nbsp; AP &nbsp; <b>'+fix(F.ap,4)+'</b>')+' &nbsp; Brier &nbsp; <b>'+fix(F.brier,4)+'</b> &nbsp; MCC &nbsp; <b>'+fix(F.mcc,4)+'</b></p>'+
   plot([[roc?[[0,0],[1,1]]:[[0,prev],[1,prev]],'#92aca7',true],[D.curves[k],'#087467']],
   roc?'False positive rate':'Recall',roc?'True positive rate':'Precision',null,
   [[roc?1-F.specificity:F.recall,roc?F.recall:F.precision,'#d06c38']])+
   '<small>Orange dot = locked cutoff. Dashed line = '+(roc?'chance ranking.':'positive fraction.')+'</small>';
 }
 $('roc').onclick=()=>curve('roc');$('pr').onclick=()=>curve('pr');curve('roc');$('try').onclick=()=>activate(4);
 exportRows=[{model:P.name,...F,interval:F.interval.join(' to ')}];
}
function lab(){
 $('page').innerHTML=`<div class="stack"><div class="grid"><section class="card">
 <div class="row"><h2>Threshold settings</h2><select aria-label="Select classifier" id="clf">${names.map(n=>'<option>'+n+'</option>').join('')}</select></div>
 <div class="row pad"><label for="threshold">Flag when score ≥</label><b class="bigNum" id="cut"></b></div>
 <input id="threshold" type="range" min="1" max="99" value="${Math.round(P.threshold*100)}">
 <div class="row"><small>0.01 · More flags</small><small>0.99 · Fewer flags</small></div>
 <div class="seg pad"><button id="default">Default 0.50</button><button id="best">Locked policy</button><button id="wide">High coverage 0.10</button></div>
 <p class="pad">The assumed cost is ${D.miss_cost} units per missed case and 1 per false alarm. Every case still goes to a reviewer.</p></section>
 <section class="card" id="labmatrix" aria-live="polite"></section></div>
 <section class="card" id="labmetrics"></section>
 <div class="grid"><section class="card"><h2>Recall and precision by threshold</h2><p><b style="color:#087467">● Recall</b> &nbsp; <b style="color:#b35524">● Precision</b> &nbsp; ┊ Selected cutoff</p><div id="sweep"></div></section>
 <section class="card"><h2>What changes?</h2><div id="impact"></div><p>These 99 cutoffs use validation predictions only. Exploring here leaves the test results and simulator unchanged.</p><button class="textBtn pad" id="compare">Compare all models →</button></section></div></div>`;
 $('clf').value=P.name;
 function update(){
  const n=$('clf').value,g=M[n].grid,r=g[+$('threshold').value-1],base=g[49];
  $('cut').textContent=fix(r.t);
  $('labmatrix').innerHTML='<div class="row"><h2>Validation decisions</h2><span class="tag">'+r.flags+' flags</span></div>'+matrix(r)+
   '<p>Cost = '+D.miss_cost+' × '+r.fn+' misses + '+r.fp+' false alarms = <b>'+r.cost+' units</b></p>';
  $('labmetrics').innerHTML=metrics([['Recall',pct(r.recall)],['Precision',pct(r.precision)],['F1-score',pct(r.f1)],['Accuracy',pct(r.accuracy)]]);
  $('sweep').innerHTML=plot(['recall','precision'].map((k,i)=>[g.map(a=>[a.t,a[k]]),i?'#d57848':'#087467']),'Threshold','Metric',r.t);
  $('impact').innerHTML=table(['Outcome','At 0.50','Selected'],[['Missed cases',base.fn,r.fn],['False alarms',base.fp,r.fp],['Cost',base.cost,r.cost]])+
  '<p class="pad"><b>'+(r.recall>=D.floor?'Meets':'Below')+' the '+pct(D.floor)+' recall goal.</b> '+(r.flags?'':'Precision is set to zero when there are no flags.')+'</p>';
  exportRows=g.map(x=>({model:n,...x}));
 }
 $('threshold').oninput=update;$('clf').onchange=update;
 $('default').onclick=()=>{$('threshold').value=50;update()};
 $('best').onclick=()=>{$('clf').value=P.name;$('threshold').value=Math.round(P.threshold*100);update()};
 $('wide').onclick=()=>{$('threshold').value=10;update()};$('compare').onclick=()=>activate(2);update();
}
function models(){
 const rows=names.map(n=>{let m=M[n],r=m.grid[49];return [n,...['accuracy','precision','recall','f1'].map(k=>pct(r[k])),fix(r.mcc,4),r.fp,r.fn,fix(m.roc,4),fix(m.pr_auc,4),fix(m.ap,4),fix(m.brier,4)]});
 $('page').innerHTML=`<div class="stack"><section class="card"><div class="row"><h2>Common cutoff · 0.50</h2><button id="goLab" class="textBtn">Explore thresholds →</button></div>
 ${table(['Model','Accuracy','Precision','Recall','F1','MCC','FP','FN','ROC-AUC','PR-AUC','AP','Brier'],rows,i=>names[i]===P.name)}
 <p>The highlighted model was selected after threshold search across validation and 5-fold out-of-fold predictions. Lower Brier score indicates better probability calibration. AP uses recall-weighted steps; trapezoidal PR-AUC can overstate performance for tied scores.</p></section>
 <div class="grid"><section class="card"><h2>Training and inference</h2><p>Median milliseconds per fit and per 114-row batch</p>
 ${table(['Model','Fit (ms)','Batch (ms)'],names.map(n=>[n,fix(M[n].fit_ms,3),fix(M[n].batch_ms,3)]))}
 <p>Three refits and 15 prediction runs. Cross-validation time is excluded. Timings vary across devices.</p></section>
 <section class="card"><h2>Why this policy?</h2><p>We required at least ${pct(D.floor)} recall on both validation and 5-fold out-of-fold training predictions, then minimized combined weighted mistakes. A logistic model could cost up to four extra combined units for easier auditing.</p>
 <p class="pad"><b>${P.name} at ${fix(P.threshold)}</b> achieved a validation cost of ${P.cost} (combined dev cost ${P.dev_cost}). Ties favor fewer misses and then the cutoff nearest 0.50.</p>
 <h3 class="pad">If the cost of a miss changes</h3>
 ${table(['Miss cost','Model','Cutoff','Val cost'],D.sensitivity.map(s=>[s.miss_cost,s.name,fix(s.threshold),s.cost]),i=>D.sensitivity[i].miss_cost===D.miss_cost)}
 </section></div>
 <section class="card"><h2>Hyperparameter search</h2><p>Five stratified training folds · highest mean average precision per model highlighted</p>
 ${table(['Model','Settings','Train AP','CV AP','Fold SD'],D.tuning.map(s=>[s.model,s.params,fix(s.train_ap,4),fix(s.cv_ap,4),fix(s.sd,4)]),i=>D.tuning[i].chosen)}</section></div>`;
 $('goLab').onclick=()=>activate(1);
 exportRows=names.map(n=>{const {grid,...v}=M[n];return {model:n,...grid[49],...v}});
}
function pcaChart(){
 const x=E.bins.map(b=>b[0]),y=E.bins.map(b=>b[1]);
 const xmin=Math.floor(Math.min(...x))-1,xmax=Math.ceil(Math.max(...x))+1;
 const ymin=Math.floor(Math.min(...y))-1,ymax=Math.ceil(Math.max(...y))+1;
 const X=v=>40+455*(v-xmin)/(xmax-xmin),Y=v=>265-235*(v-ymin)/(ymax-ymin);
 let s='<svg viewBox="0 0 520 310" class="chart" role="img" aria-label="Binned PCA projection"><text x="40" y="15">PC2 · '+pct(E.variance[1])+'</text>';
 for(let i=xmin;i<=xmax;i++)if(i%5===0)s+='<path stroke="#d8e5e1" d="M'+X(i)+' 25V265"/><text x="'+X(i)+'" y="282" text-anchor="middle">'+i+'</text>';
 for(let i=ymin;i<=ymax;i++)if(i%4===0)s+='<path stroke="#d8e5e1" d="M40 '+Y(i)+'H495"/><text x="28" y="'+(Y(i)+4)+'" text-anchor="end">'+i+'</text>';
 E.bins.forEach(([a,b,c,n])=>s+='<circle cx="'+X(a)+'" cy="'+Y(b)+'" r="'+(2+Math.sqrt(n)*1.9)+'" fill="'+(c?'#cd642c':'#058474')+'" opacity=".67"><title>'+n+(c?' malignant':' benign')+'</title></circle>');
 return s+'<text x="267" y="305" text-anchor="middle">PC1 · '+pct(E.variance[0])+'</text></svg>';
}
function data(){
 $('page').innerHTML=`<div class="stack"><section class="card">${metrics([['Total records','569'],['Benign · 0','357'],['Malignant · 1','212'],['Numeric features','30']])}</section>
 <div class="grid"><section class="card"><h2>Principal component analysis</h2><p><b style="color:#087467">● Benign</b> &nbsp; <b style="color:#b35524">● Malignant</b> &nbsp; Larger circles represent more records per bin.</p>
 ${pcaChart()}<p>Two components retain ${pct(E.variance[0]+E.variance[1])} of standardized training variance. Labels color the projection after fitting. Overlap limits separation in two dimensions.</p></section>
 <section class="card"><h2>Stratified split</h2>${table(['Subset','Benign','Malignant','Total'],D.split.map((s,i)=>[['Training','Validation','Test'][i],s.negative,s.positive,s.n]))}
 <h3 class="pad">Quality checks</h3><p>No missing cells or duplicate feature rows were found. The 1.5 × IQR rule flagged ${E.cells} values across ${E.outliers} training records. Extreme measurements were retained because unusual cases may carry signal.</p>
 <h3 class="pad">Feature scaling</h3><p>At the same k and 0.50 cutoff, KNN recall changed from ${pct(D.raw.recall)} without scaling to ${pct(M.KNN.grid[49].recall)} after standardization.</p></section></div>
 <section class="card"><h2>Shared information</h2><p>${E.correlated} training feature pairs have |Pearson r| ≥ 0.90. The eight strongest pairs appear below.</p>
 ${table(['First measurement','Second measurement','Correlation'],E.pairs.map(([a,b,r])=>[a,b,fix(r,4)]))}
 <p>Source · Wolberg et al. (1993), <a href="https://doi.org/10.24432/C5DW2B" target="_blank" rel="noopener">UCI WDBC</a>. Accessed 25 December 2026 via scikit-learn. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. ID omitted, positive label recoded, results aggregated.</p></section></div>`;
 exportRows=E.variance.map((v,i)=>({component:i+1,variance:v,cumulative:E.variance.slice(0,i+1).reduce((a,b)=>a+b,0)}));
}
function simulator(){
 $('page').innerHTML=`<div class="stack"><div class="note"><b>Classroom examples only.</b> Use synthetic measurements. Never enter patient information. Scores are uncalibrated and cannot establish a diagnosis.</div>
 <div class="grid"><section class="card"><div class="row"><h2>Example profile</h2><button class="textBtn" id="reset">Reset profile</button></div>
 <div class="seg pad" id="presets">${['Lower score','Near cutoff','Higher score'].map((v,i)=>'<button data-id="'+i+'">'+v+'</button>').join('')}</div>
 <p>Examples blend training class averages. Each field accepts values within its observed training range.</p>
 <div id="entries">${['Mean values','Standard errors','Largest values · mean of top three'].map((title,j)=>
 '<details '+(j===0?'open':'')+'><summary>'+title+'</summary><div class="fields">'+
 L.features.slice(j*10,j*10+10).map((f,k)=>{let i=k+j*10;return '<label>'+f+'<input type="number" required step="any" id="x'+i+'" min="'+L.minimum[i]+'" max="'+L.maximum[i]+'"><small>'+L.minimum[i]+' – '+L.maximum[i]+'</small></label>'}).join('')+'</div></details>').join('')}</div>
 </section><div><section class="card" id="score" aria-live="polite"></section>
 <section class="card pad"><h2>How the score works</h2><p>Each measurement is centered on the training mean and divided by its training standard deviation. Multiplying by its coefficient gives a contribution to the log-odds.</p><p>Sum these contributions and the intercept, then apply the sigmoid. A score ≥ ${fix(P.threshold)} puts the example in the priority queue.</p></section></div></div></div>`;
 const inputs=L.features.map((f,i)=>$('x'+i));
 function compute(){
  const bad=inputs.findIndex(x=>!x.validity.valid||!Number.isFinite(x.valueAsNumber));
  $('download').disabled=bad!==-1;
  if(bad!==-1){$('score').innerHTML='<h2>Check '+L.features[bad]+'</h2><p>Enter a number from '+L.minimum[bad]+' to '+L.maximum[bad]+'.</p>';exportRows=[];return}
  values=inputs.map(x=>x.valueAsNumber);
  const parts=values.map((x,i)=>(x-L.mean[i])/L.scale[i]*L.coef[i]);
  const logit=parts.reduce((a,b)=>a+b,L.intercept),score=1/(1+Math.exp(-logit));
  const decision=score>=P.threshold?'Priority review':'Routine review';
  $('score').innerHTML='<div class="label">Model score</div><div class="bigNum" id="number">'+fix(score,6)+'</div><div class="track"><i style="width:'+pct(score)+'"></i></div><div class="row pad"><h2>'+decision+'</h2><span class="tag">Cutoff '+fix(P.threshold)+'</span></div><p>Both queues require human review. The decision uses the unrounded score.</p><h3 class="pad">Largest contributions to log-odds</h3>'+bars(L.features,parts,6)+'<p>Green raises the score. Orange lowers it. Intercept = '+fix(L.intercept,3)+'. Total log-odds = '+fix(logit,3)+'.</p>';
  exportRows=[{score,decision,threshold:P.threshold,logit}];
 }
 function load(i){
  example=i;inputs.forEach((x,j)=>x.value=L.examples[i][j]);
  document.querySelectorAll('#presets button').forEach((b,j)=>b.classList.toggle('active',i===j));compute();
 }
 document.querySelectorAll('#presets button').forEach(b=>b.onclick=()=>load(+b.dataset.id));
 $('reset').onclick=()=>load(example);$('entries').oninput=compute;load(example);
}
$('download').onclick=()=>{
 if(!exportRows.length)return;
 const keys=Object.keys(exportRows[0]);
 const csv=[keys,...exportRows.map(row=>keys.map(k=>row[k]))].map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='CellScope_'+['test','thresholds','models','pca','demo'][current]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
pages.forEach(([name],i)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>activate(i);document.querySelector('nav').appendChild(b);
});
document.querySelector('nav').addEventListener('click',()=>{$('download').disabled=false});
activate(0);
