// Node.js functional test of the packaged dashboard using a small DOM test double.
// This checks logic and generated content. It does not measure browser layout.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','CellScope.html'),'utf8');
const elements={},presets=[],nav=[],costPills=[],metricBtns=[];
function create(){
 return {dataset:{},classList:{toggle(){}},setAttribute(){},addEventListener(){},
   appendChild(b){nav.push(b)},click(){this.onclick?.()},get valueAsNumber(){return +this.value},
   get validity(){return {valid:this.value!==''&&Number.isFinite(+this.value)}},
   get innerHTML(){return this.markup||''},set innerHTML(v){
    this.markup=v;
    for(const [_,id] of v.matchAll(/ id="(\w+)"/g))elements[id]=create();
    if(v.includes('id="threshold"'))elements.threshold.value=v.match(/type="range"[^>]+value="(\d+)"/)[1];
    if(v.includes('id="presets"')){
      presets.length=0;
      for(const [_,id] of v.matchAll(/data-id="(\d+)"/g))presets.push({...create(),dataset:{id}});
    }
    if(v.includes('id="costPills"')){
      costPills.length=0;
      for(const [_,c] of v.matchAll(/data-cost="(\d+)"/g))costPills.push({...create(),dataset:{cost:c}});
    }
    if(v.includes('id="metricBtns"')){
      metricBtns.length=0;
      for(const [_,m] of v.matchAll(/data-m="([^"]+)"/g))metricBtns.push({...create(),dataset:{m}});
    }
   }};
}
for(const [_,id] of html.split('<script>')[0].matchAll(/ id="(\w+)"/g))elements[id]=create();
const docEl={attrs:{},setAttribute(k,v){this.attrs[k]=v}};
const document={
 documentElement:docEl,
 getElementById:id=>elements[id],
 createElement:create,
 querySelector:k=>elements[k]??=create(),
 querySelectorAll:k=>{
  if(k==='nav button')return nav;
  if(k==='#presets button')return presets;
  if(k==='#costPills button')return costPills;
  if(k==='#metricBtns button')return metricBtns;
  return [];
 }
};
const context=vm.createContext({document,window:{scrollTo(){}},assert,Blob,URL,setTimeout});
vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
assert.equal(nav.length,5);
assert.equal(docEl.attrs['data-theme'],'light');
elements.themeToggle.click();
assert.equal(docEl.attrs['data-theme'],'dark');
elements.themeToggle.click();
assert.equal(docEl.attrs['data-theme'],'light');
const D=vm.runInContext('D',context);
const pGrid=D.models[D.policy.name].grid;
const pIdx=Math.round(D.policy.threshold*100)-1;
const modelNames=vm.runInContext('names',context);
assert(elements.page.innerHTML.includes((100*D.final.recall).toFixed(1)+'%'));
elements.pr.click();assert(elements.curve.innerHTML.includes('PR-AUC'));
elements.toggleDrivers.click();assert(elements.page.innerHTML.includes('Top 8'));
nav[1].click();assert.equal(elements.cut.textContent,D.policy.threshold.toFixed(2));
elements.wide.click();assert(elements.labmatrix.innerHTML.includes(pGrid[9].flags+' flags'));
elements.default.click();assert(elements.labmatrix.innerHTML.includes(pGrid[49].flags+' flags'));
elements.modeCost.click();assert(elements.sweep.innerHTML.includes('Cost units'));
elements.modeRP.click();assert(elements.sweep.innerHTML.includes('Metric'));
if(costPills.length){costPills[costPills.length-1].click();assert(elements.labmatrix.innerHTML.includes('20 ×'));}
for(const model of modelNames){
 elements.clf.value=model;elements.clf.onchange();
 for(let t=1;t<=99;t++){
  elements.threshold.value=t;elements.threshold.oninput();
  assert(!elements.labmetrics.innerHTML.includes('NaN'));
  assert.equal(elements.cut.textContent,(t/100).toFixed(2));
 }
}
elements.best.click();assert(elements.labmatrix.innerHTML.includes(pGrid[pIdx].flags+' flags'));
nav[2].click();
for(const expected of ['Random forest','ElasticNet logistic','RBF SVM','Gradient boosting','Log-balanced logistic','MLP neural net','Soft voting']){
 assert(elements.page.innerHTML.includes(expected),'Missing model '+expected);
}
if(metricBtns.length){metricBtns[4].click();assert(elements.modelBars.innerHTML.includes('chosenBar'));}
nav[3].click();assert(elements.page.innerHTML.includes('63.8%'));
assert(elements.page.innerHTML.includes('Feature audit'));
nav[4].click();assert(elements.score.innerHTML.includes('Routine review'));
presets[2].click();assert(elements.score.innerHTML.includes('Priority review'));
elements.x0.value='';elements.entries.oninput();assert(elements.download.disabled);
elements.reset.click();assert(!elements.download.disabled);
for(const p of presets){p.click();console.log('Simulator',elements.score.innerHTML.match(/id="number">([0-9.]+)/)[1]);}
console.log('Passed five views, theme toggle, curves, cost mode, '+(modelNames.length*99)+' validation settings, simulator and reset.');
