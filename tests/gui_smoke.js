// Node.js functional test of the packaged dashboard using a small DOM test double.
// This checks logic and generated content. It does not measure browser layout.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','CellScope.html'),'utf8');
const elements={},presets=[],nav=[];
function create(){
 return {classList:{toggle(){}},setAttribute(){},addEventListener(){},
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
   }};
}
for(const [_,id] of html.split('<script>')[0].matchAll(/ id="(\w+)"/g))elements[id]=create();
const document={getElementById:id=>elements[id],createElement:create,
 querySelector:k=>elements[k]??=create(),querySelectorAll:k=>k==='nav button'?nav:presets};
const context=vm.createContext({document,window:{scrollTo(){}},assert,Blob,URL,setTimeout});
vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
assert.equal(nav.length,5);
assert(elements.page.innerHTML.includes('92.9%'));
elements.pr.click();assert(elements.curve.innerHTML.includes('PR-AUC'));
nav[1].click();assert.equal(elements.cut.textContent,'0.68');
elements.wide.click();assert(elements.labmatrix.innerHTML.includes('56 flags'));
elements.default.click();assert(elements.labmatrix.innerHTML.includes('44 flags'));
for(const model of vm.runInContext('names',context)){
 elements.clf.value=model;elements.clf.onchange();
 for(let t=1;t<=99;t++){
  elements.threshold.value=t;elements.threshold.oninput();
  assert(!elements.labmetrics.innerHTML.includes('NaN'));
  assert.equal(elements.cut.textContent,(t/100).toFixed(2));
 }
}
elements.best.click();assert(elements.labmatrix.innerHTML.includes('42 flags'));
nav[2].click();assert(elements.page.innerHTML.includes('Random forest'));
nav[3].click();assert(elements.page.innerHTML.includes('63.8%'));
nav[4].click();assert(elements.score.innerHTML.includes('Routine review'));
presets[2].click();assert(elements.score.innerHTML.includes('Priority review'));
elements.x0.value='';elements.entries.oninput();assert(elements.download.disabled);
elements.reset.click();assert(!elements.download.disabled);
for(const p of presets){p.click();console.log('Simulator',elements.score.innerHTML.match(/id="number">([0-9.]+)/)[1]);}
console.log('Passed five views, both curves, 693 validation settings, simulator and reset.');
