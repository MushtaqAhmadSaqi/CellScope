"""Typeset the Fall 2026 report snapshot. Narrative and charts reflect the submitted run.
For new experiments, revise the text and fixed figures before printing.
Requires reportlab. DM Sans fonts distributed under the OFL in docs.
"""
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from pathlib import Path
import math,json,csv
for k,p in [('body','400Regular'),('bold','700Bold')]:
 font = Path(__file__).parent / 'docs' / ('DMSans_'+p+'.ttf')
 fm.registerFont(TTFont(k,str(font)))
fm.registerFontFamily('body',normal='body',bold='bold')
W,H=A4
x=43; w=W-2*x
root=Path(__file__).resolve().parent
d=json.loads((root/'outputs/results.json').read_text())
m=d['models']
c=canvas.Canvas(str(root/'CellScope_Report.pdf'),pagesize=A4)
c.setTitle('CellScope | AIC 354 semester lab project')
c.setAuthor('Mushtaq Ahmad')
ink='#133337';dark='#103c3d';green='#087366';gray='#486365';light='#eff5f3';line='#d9e6e2';lime='#c4f5a4';white='#ffffff';orange='#b95023';warm='#fff2e7'
def rect(a,b,l,h,color=light,r=0):
 c.setFillColor(HexColor(color));c.roundRect(a,H-b-h,l,h,r,stroke=0,fill=1)
def txt(a,b,s,size=11,color=ink,bold=False,right=False):
 c.setFillColor(HexColor(color));c.setFont('bold' if bold else 'body',size)
 (c.drawRightString if right else c.drawString)(a,H-b,str(s))
def par(b,s,size=11.7,space=17.2,a=x,l=w,color=ink):
 p=Paragraph(s,ParagraphStyle('p',fontName='body',fontSize=size,leading=space,textColor=HexColor(color)))
 h=p.wrap(l,1000)[1];p.drawOn(c,a,H-b-h)
 return b+h
def line2(x1,y1,x2,y2,color=line,t=.75):
 c.setLineWidth(t);c.setStrokeColor(HexColor(color));c.line(x1,H-y1,x2,H-y2)
def circle(a,b,r,color):
 c.setFillColor(HexColor(color));c.circle(a,H-b,r,fill=1,stroke=0)
def title(num,lab,heading,desc):
 txt(x,39,'COMSATS UNIVERSITY ISLAMABAD',9,green,1)
 txt(W-x,39,'AIC 354    /    FALL 2026',9,gray,1,1);line2(x,53,W-x,53)
 txt(x,83,lab.upper(),10,green,1);txt(x,119,heading,min(26,25.5*w/fm.stringWidth(heading,'bold',26)),ink,1)
 par(135,desc,12,17,color=gray)
 line2(x,790,W-x,790)
 txt(x,811,'CellScope     /     Machine Learning Fundamentals',9,gray)
 txt(W-x,811,f'{num:02d}    /    09',9,green,1,1)
def sub(y,s):txt(x,y,s,15,ink,1)
def note(b,s,height=62):
 rect(x,b,w,height,light,9)
 end=par(b+12,s,11,15.5,x+14,w-28)
 if end>b+height-5:print('note overflow',s[:40],end-b,height)
def table(b,head,rows,widths,h=26,size=10,marked=(),left=(0,)):
 widths=[i*w/sum(widths) for i in widths]
 for j,row in enumerate([head]+rows):
  top=b+j*h
  rect(x,top,w,h,dark if not j else '#def2e7' if j-1 in marked else light if j%2 else '#fafcfb')
  a=x
  for i,(v,l) in enumerate(zip(row,widths)):
   bold=j==0 or j-1 in marked
   if fm.stringWidth(str(v),'bold' if bold else 'body',size)>l-12:print('tight',v,l)
   txt(a+7 if i in left else a+l-7,top+h/2+size*.35,v,size,white if not j else ink,bold,i not in left)
   a+=l
 return b+h*(len(rows)+1)
def plot(a,b,l,h,pairs,caption,xlabel,ylabel,marker=None):
 txt(a,b,caption,12,ink,1)
 a+=27;b+=17;l-=37;h-=49
 X=lambda v:a+l*v
 Y=lambda v:b+h*(1-v)
 for z in [0,.5,1]:
  line2(a,Y(z),a+l,Y(z));line2(X(z),b,X(z),b+h)
  txt(a-6,Y(z)+3,str(z),8,gray,False,1);txt(X(z)-3,b+h+13,str(z),8,gray)
 for pts,col in pairs:
  for (u,v),(q,z) in zip(pts,pts[1:]):line2(X(u),Y(v),X(q),Y(z),col,1.8)
 if marker:circle(X(marker[0]),Y(marker[1]),3.6,orange)
 txt(a,b+h+28,xlabel,9,gray)
 txt(a+l,b+h+28,ylabel,9,green,1,1)
def page():c.showPage()
def pc(v):return f'{v*100:.1f}%'
# 1
rect(0,0,W,H,dark)
txt(x,61,'COMSATS UNIVERSITY ISLAMABAD',12,lime,1)
txt(x,83,'Department of Computer Science',11,white)
line2(x,107,W-x,107,'#528080')
for i in range(35):
 p=c.beginPath()
 for j in range(201):
  a=math.pi*j/100;r=16+i*4.15+math.sin(3*a+i*.07)*(3+i*.31)+math.cos(5*a-i*.04)*(1+i*.18)
  u=463+r*math.cos(a)+11*math.sin(i*.16);v=H-(319+r*.93*math.sin(a))
  (p.moveTo if not j else p.lineTo)(u,v)
 c.setStrokeColor(HexColor('#6cae92' if i%3 else '#a1ddaf'));c.setLineWidth(.74);c.drawPath(p)
txt(x,219,'AIC 354    /    SEMESTER LAB PROJECT',10,lime,1)
txt(x,288,'CellScope',48,white,1)
for j,s in enumerate(['Prioritizing breast mass','samples for review using','supervised learning']):
 txt(x,332+j*27,s,19,white)
txt(x,482,'Machine Learning Fundamentals',14,lime,1)
txt(x,505,'Fall 2026     /     Mushtaq Ahmad',12,white)
line2(x,544,W-x,544,'#528080')
txt(x,585,'HELD-OUT TEST RESULTS',10,lime,1)
for j,(v,n) in enumerate([('39 / 42','Malignant cases flagged'),('3','Missed cases'),('0','False alarms')]):
 a=x+[0,211,365][j];txt(a,636,v,33,white,1);txt(a,659,n,11,'#cde4e1')
par(704,'A logistic regression model flagged 39 malignant cases at a cutoff of 0.68. Its 92.9% test recall fell below the 95% validation goal.',12,18,color=white)
txt(x,795,'Educational simulation only. All samples remain subject to human review.',10,lime)
page()
# 2
title(2,'A   /   Problem formulation','Which samples should be reviewed first?','A laboratory coordinator has limited capacity for priority review. The model assigns a queue position using measurements already extracted from an image.')
sub(198,'Decision and target')
par(211,'Each example represents a breast mass sample. The recorded diagnosis supplies the training label. We encode malignant as 1 and benign as 0. A score at or above the cutoff sends the example to the priority queue. Every other example enters the routine queue. A reviewer still examines both groups.')
sub(314,'Stakeholders and conflicting requirements')
table(330,['Stakeholder','What matters','How to measure it'],[
 ['Review team','Few malignant cases delayed','Recall and missed cases'],
 ['Queue coordinator','Manageable priority workload','Flags and false alarms'],
 ['Quality auditor','Repeatable, explainable decisions','Coefficients and fixed rule']
],[117,205,187],30,10,left=(0,1,2))
sub(482,'What an error means')
par(497,'<b>False negative (FN).</b> A malignant example enters routine review. The consequence in this simulation is delayed attention. A missed flag is more costly than an unnecessary one.')
par(562,'<b>False positive (FP).</b> A benign example occupies a priority slot. Frequent false alarms can crowd the queue and reduce capacity for other cases.')
sub(645,'Decision rule')
par(656,'Require at least 95% recall on validation, then minimize <b>5 × FN + FP</b>. A logistic rule may cost up to two extra units for easier auditing. The weights and recall goal are classroom assumptions. The project tests how sensitive the choice is to those assumptions.')
note(723,'<b>Why accuracy alone fails.</b> Predicting benign for every validation sample gives 62.3% accuracy while missing all 43 malignant cases.',53)
page()
# 3
title(3,'B   /   Data preparation','What information is available?','The public Wisconsin Diagnostic Breast Cancer dataset contains 569 examples, including 212 malignant (37.3%) and 357 benign (62.7%). The class imbalance is moderate. [1]')
sub(198,'From image to 30 continuous measurements')
par(211,'The source uses digitized fine-needle aspirate images. Ten nucleus properties describe size, texture and shape. Each property has a mean, a standard error and a “worst” summary, the average of the three largest values. The scikit-learn copy omits identifiers. Diagnosis is kept outside the input matrix. [1, 2]')
sub(310,'Separate the data before learning transformations')
table(325,['Subset','Benign','Malignant','Total','Purpose'],[
 ['Training',214,127,341,'Fit and tune models'],
 ['Validation',71,43,114,'Select model and cutoff'],
 ['Test',72,42,114,'Evaluate locked policy']
],[94,70,78,55,212],27,10.4,left=(0,4))
par(448,'With seed 42, two stratified splits reserve 20% for testing and then 25% of the remaining records for validation. This gives about 60% / 20% / 20%. Training alone supplies the following descriptive statistics.')
sub(520,'Data quality and leakage controls')
par(533,'<b>Completeness.</b> All features are numeric. No missing cells, negative values, infinities or duplicate feature vectors were found. Median imputation sits inside each pipeline as a safeguard. No values required replacement in this run.')
par(598,'<b>Outliers.</b> The 1.5 × IQR rule marked 351 cells across 100 training rows. For example, 13 mean-area values fell outside the fences. We retained extremes because a large nucleus may carry information. This check alone cannot establish a measurement error.')
par(657,'<b>Scale.</b> Mean area spans 143.5 to 2,501 in training. Mean smoothness spans 0.053 to 0.163. At k = 25 and a 0.50 cutoff, standardizing features raised KNN validation recall from 79.1% to 90.7%. Misses fell from 9 to 4. Trees use raw features.',11.2,15.5)
note(727,'<b>Leakage control.</b> For each cross-validation fold the scaler and imputer learn from its fitting rows only. The test labels play no role in selecting settings.',50)
page()
# 4
title(4,'B + G   /   Exploratory analysis','How much information overlaps?','Several size measurements move together. Training data contain 21 feature pairs with an absolute Pearson correlation of at least 0.90.')
sub(194,'Training medians by recorded class')
table(207,['Measurement','Benign','Malignant','IQR flags'],[
 ['Mean radius','12.18','17.42',9],['Mean texture','17.395','21.59',4],
 ['Mean area','458.55','947.80',13],['Mean concave points','0.02245','0.08632',10]],[200,109,108,92],23,10.2)
par(335,'Mean radius and mean perimeter have r = 0.9978. The model keeps all 30 inputs because each can contribute partial information. Strong correlation limits how confidently we can attribute an effect to a single measurement.')
sub(410,'PCA on standardized training measurements')
bins=d['eda']['bins']
a=x+26;b=452;l=276;h=182
X=lambda v:a+l*(v+10)/30;Y=lambda v:b+h*(13-v)/26

for i in [-10,-5,0,5,10,15,20]:
 line2(X(i),b,X(i),b+h);txt(X(i)-4,b+h+13,i,8.5,gray)
for i in [-10,-5,0,5,10]:
 line2(a,Y(i),a+l,Y(i));txt(a-6,Y(i)+3,i,8.5,gray,False,1)
for u,v,j,n in bins:circle(X(u)+j*1.4,Y(v),1.4+math.sqrt(n)*1.12,[green,orange][j])
txt(a,b-10,'PC2    18.2%',9,gray,1);txt(a+108,b+h+32,'PC1    45.6%',9,gray,1)
for j,s in enumerate(['Benign','Malignant']):
 circle(387,454+j*19,4,[green,orange][j]);txt(398,458+j*19,s,10,ink)
txt(382,526,'63.8%',26,green,1)
par(539,'of training variance is visible in two dimensions. Seven components retain 91.3%. Larger dots represent more observations per bin.',10.6,15,382,166)
par(687,'PCA learns directions of high variance without diagnosis labels. Colors were added after fitting. Many malignant samples lie farther along PC1, but the groups overlap. Two axes discard 36.2% of the variance and may omit useful predictive detail. This projection is exploratory and does not define classes or supply features to the classifier.')
page()
# 5
title(5,'C + E   /   Model development','How the models were tuned','Five stratified folds within the 341 training examples estimated average precision (AP). The search covered 33 settings and 165 fits. Each winning setting was refitted on training data.')
sub(196,'Why compare these methods?')
table(211,['Method','Role in the experiment'],[
 ['Majority baseline','Always predicts benign to expose misleading accuracy.'],
 ['Logistic regression','Produces a score and signed, auditable feature weights.'],
 ['K-nearest neighbors','Uses local similarity and tests sensitivity to scale.'],
 ['Decision tree','Learns threshold rules and feature interactions.'],
 ['Gaussian Naive Bayes','Fast reference with a strong independence assumption.'],
 ['Random forest','Averages 150 trees to reduce sensitivity to individual splits.']
],[145,364],24,10.1,left=(0,1))
sub(410,'Five-fold results for the selected settings')
t=[r for r in d['tuning'] if r['chosen']]
table(425,['Model','Setting','Train AP','CV AP','Fold SD'],[
 [r['model'],s,*[f'{r[k]:.4f}' for k in ['train_ap','cv_ap','sd']]] for r,s in zip(t,['C = 1','C = 1','k = 25','Depth 3, leaf 5','Depth 6, leaf 1'])],[131,144,78,78,78],23,10,left=(0,1))
par(575,'<b>Search space.</b> Logistic C ranged from 0.001 to 100 by powers of ten, with ordinary and balanced weights. KNN tried 3, 5, 9, 15 and 25 neighbors. Tree depths were 1, 2, 3, 5 or unlimited with leaf minimum 1 or 5. Forest depths were 3, 6 or unlimited with leaf minimum 1 or 3. Gaussian NB used defaults.',11.2,16)
sub(665,'Model complexity and regularization')
par(677,'A depth-one tree underfit (CV AP 0.805). An unrestricted tree with single-example leaves reached 1.000 training AP but only 0.871 CV AP. Depth 3 with larger leaves improved CV AP to 0.920. Logistic L2 regularization shrinks coefficients. At C = 100 the penalty weakened and CV AP dropped from 0.993 to 0.982. At C = 0.001 it fell to 0.976.',11.3,16.4)
page()
# 6
title(6,'C + F   /   Validation results','Performance at the default cutoff','All methods use the same 114 validation records and a 0.50 cutoff. These results compare candidates before choosing an operating threshold.')
sub(192,'Classification outcomes')
table(206,['Model','TN','FP','FN','TP','Accuracy','Precision','Recall','F1'],[
 [n,*[v['grid'][49][k] for k in ['tn','fp','fn','tp']],*[pc(v['grid'][49][k]) for k in ['accuracy','precision','recall','f1']]] for n,v in m.items()],[125,34,32,32,32,67,67,61,59],23,9.2,marked=(1,))
par(404,'Logistic regression and the forest both reached 97.4% accuracy. The forest missed two malignant cases and created one false alarm. Logistic regression traded one extra false alarm for one fewer miss. At five units per miss, the costs were 11 and 7 respectively.',11.4,16.5)
sub(480,'Ranking quality and computational cost')
table(496,['Model','ROC-AUC','PR-AUC','AP','Fit (ms)','Batch (ms)'],[
 [n,*[f'{v[k]:.4f}' for k in ['roc','pr_auc','ap']],*[f'{v[k]:.2f}' for k in ['fit_ms','batch_ms']]] for n,v in m.items()],[128,80,80,62,76,83],21,9.6,marked=(1,))
par(678,'AP weights precision by changes in recall. Trapezoidal PR-AUC interpolates between points, inflating the apparent area of a constant score. The majority baseline has AP 0.3772, equal to the positive fraction. With zero flags, its precision is set to zero.',10.5,14.7)
par(733,'Times are medians of three final fits and 15 predictions on batches of 114 rows, excluding tuning. The forest takes more work than a 30-term logistic sum. Timings are machine-specific.',10.5,14.7)
page()
# 7
title(7,'D + E   /   Imbalance and selection','Choosing the operating threshold','Class weighting changes how a model learns. Threshold adjustment changes which scores receive priority. Both were tested on the same validation examples.')
sub(194,'The effect of changing the policy')
def policyrow(n,t):
 r=m[n]['grid'][t-1]
 return [n,f'{t/100:.2f}',r['flags'],r['fp'],r['fn'],pc(r['precision']),pc(r['recall']),r['cost']]
table(209,['Model','Cutoff','Flags','FP','FN','Precision','Recall','Cost'],[policyrow(*q) for q in [
 ('Logistic',10),('Logistic',50),('Logistic',68),('Logistic',95),('Balanced logistic',50),('Balanced logistic',68),('Balanced logistic',15)]],[132,58,55,40,40,72,60,52],22,9.8,marked=(2,))
par(399,'Balanced weights give the 127 malignant training examples more influence per example than the 214 benign ones. At 0.50, weighting left the error counts unchanged. At 0.68, the ordinary fit avoided two false alarms compared with the balanced model.',11.3,16)
g=m['Logistic']['grid']
plot(x,477,262,170,[([(r['t'],r[k]) for r in g],color) for k,color in [('recall',green),('precision',orange)]],'Logistic validation sweep','Cutoff','Recall and precision',(.68,42/43))
circle(339,482,3.5,green);txt(348,486,'Recall',10,gray);circle(418,482,3.5,orange);txt(428,486,'Precision',10,gray)
par(502,'We searched 0.01 to 0.99 in steps of 0.01. A cutoff of 0.68 achieved the minimum cost of 5 and recall of 97.7%. Several cutoffs tied. We preferred fewer misses, then the cutoff nearest 0.50. The simplicity margin did not change the winner.',10.7,15.4,336,212)
sub(679,'What if missing a case matters more?')
par(694,'At miss costs of 1, 2, 5 or 10, the selected rule stayed at 0.68. With a cost of 20, balanced logistic regression at 0.15 became preferable. It missed no validation positives but created 13 false alarms. That policy would send 56 cases to priority review instead of 42. A different staffing budget could therefore change the decision.',11.3,16.2)
page()
# 8
title(8,'F   /   Final evaluation','The test set exposed three misses','After selecting the model and threshold, we froze the training fit. The 114 held-out records were scored once for this experiment. We did not adjust the rule afterward.')
sub(194,'Confusion matrix at 0.68')
for i,s in enumerate(['Routine','Priority']):txt(164+i*97,222,s,10,gray,1)
for i,s in enumerate(['Benign','Malignant']):
 txt(x,262+i*65,s,10.5,ink,1)
 for j in range(2):
  a=135+j*97;b=232+i*65;v,k=[(72,'TN'),(0,'FP'),(3,'FN'),(39,'TP')][2*i+j]
  rect(a,b,91,59,light if i==j else warm,7);txt(a+14,b+36,v,21,green if i==j else orange,1);txt(a+77,b+35,k,10,gray,1,1)
for i,(s,v) in enumerate([('Accuracy','97.37%'),('Precision','100.00%'),('Recall','92.86%'),('F1-score','96.30%'),('Specificity','100.00%')]):
 txt(354,227+i*28,s,11,gray);txt(W-x,227+i*28,v,11,ink,1,1);line2(354,235+i*28,W-x,235+i*28)
par(375,'Of 42 malignant examples, 39 received priority. All 72 benign examples entered routine review. The workload was 39 / 114 = 34.2% and the weighted cost was 5 × 3 + 0 = 15 units. The test recall was 4.8 percentage points below validation recall.',11.3,16.4)
plot(x,459,244,169,[([(0,0),(1,1)],'#bacbc7'),(d['curves']['roc'],green)],'ROC-AUC   0.9954','False positive rate','Recall',(0,39/42))
plot(310,459,242,169,[([(0,42/114),(1,42/114)],'#bacbc7'),(d['curves']['pr'],green)],'PR-AUC   0.9935','Recall','Precision',(39/42,1))
par(642,'The orange dots mark the locked cutoff. Gray lines show chance ranking or positive prevalence. AP was 0.9936. Strong ranking can coexist with missed cases at a particular cutoff.',10.8,15.2)
note(704,'<b>Uncertainty matters.</b> The 95% Wilson interval for recall is 81.0% to 97.5%. One additional miss changes recall by 2.38 percentage points. With only 72 negative examples, zero observed false alarms cannot guarantee zero future false alarms.',70)
page()
# 9
title(9,'H   /   Interpretation and recommendation','What drives a priority flag?','The model combines 30 standardized measurements. Larger positive coefficients raise the score when the other features are held fixed. Negative coefficients lower it.')
sub(189,'Largest standardized logistic coefficients')
co=list(csv.DictReader((root/'outputs/coefficients.csv').open()))
for i,r in enumerate(co[:6]):
 v=float(r['coefficient']);b=213+21*i
 txt(x,b,r['feature'].capitalize(),10.2,ink)
 rect(189,b-8,295,8,light,4);rect(189,b-8,295*v/1.36,8,green,4);txt(W-x,b,f'{v:+.3f}',10,green,1,1)
par(335,'“Worst texture” summarizes the highest variation in gray levels. Increasing it by one training standard deviation (about 6.02 units) adds 1.355 to the log-odds if everything else stays fixed. Concave points describe indentations in the nuclear boundary. Correlated inputs can share influence, so these weights are associations and cannot establish cause.',11.2,16)
sub(425,'Recommendation for the classroom demonstration')
par(439,'Use ordinary L2 logistic regression with C = 1 and a 0.68 cutoff. It minimized validation cost, uses a simple weighted sum and can explain each synthetic decision. The rule accepts some missed priority flags to limit queue load. Its 92.9% test recall fell short of the 95% goal. Keep both queues under human review.',11.3,16.2)
sub(534,'What limits generalization?')
par(548,'A single historical sample cannot establish performance across sites, devices, demographic groups or time. Testing many cutoffs on only 43 validation positives can overfit the policy. Scores were not calibrated as individual risks. A new study would need independent data, agreed error costs, subgroup checks and monitoring of recall, queue volume and input drift. A revised rule needs fresh evaluation.',11.1,15.8)
sub(651,'Sources and usage')
par(665,'[1] Wolberg, W., Mangasarian, O., Street, N., &amp; Street, W. (1993). <b>Breast Cancer Wisconsin (Diagnostic).</b> UCI Machine Learning Repository. <link href="https://doi.org/10.24432/C5DW2B" color="#087366">doi.org/10.24432/C5DW2B</link> · <link href="https://creativecommons.org/licenses/by/4.0/" color="#087366">CC BY 4.0</link>. Accessed 25 December 2026. The analysis omits IDs, reverses the class coding and reports aggregates.',10.1,14.4)
par(728,'[2] Scikit-learn, <link href="https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_breast_cancer.html" color="#087366">load_breast_cancer dataset documentation</link>. The project uses the copy bundled with scikit-learn 1.8.0. All experimental results come from the included training code, seed 42.',10.1,14.4)
page()
c.save()
