(function(){
var R=document.documentElement,K='ed-theme';
function cur(){try{return localStorage.getItem(K)||'system'}catch(e){return'system'}}
function setT(t){try{if(t==='system'){R.removeAttribute('data-theme');localStorage.removeItem(K)}else{R.dataset.theme=t;localStorage.setItem(K,t)}}catch(e){}
 document.querySelectorAll('[data-t]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===t)})}
document.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){setT(b.dataset.t)}});setT(cur());
/* announcement: set text + id here only when there is news */
var A={id:'lesson-plans-1',text:'New: lesson plans are here. Tap to see how they work.'},an=document.getElementById('announce');
try{if(A.text&&localStorage.getItem('ed-ann')!==A.id){document.getElementById('annText').textContent=A.text;an.hidden=false}}catch(e){}
an.querySelector('button').onclick=function(){an.hidden=true;try{localStorage.setItem('ed-ann',A.id)}catch(e){}};
/* search palette (sample data until the curriculum index exists) */
var D=['Grade 6 English: Listening and Speaking','Grade 6 English: Reading','Grade 1 Mathematics: Numbers','Grade 2 Kiswahili: Kusikiliza na Kuzungumza','Grade 4 Science and Technology: Living things','Grade 8 Social Studies: Map reading'];
var dl=document.getElementById('search'),q=document.getElementById('q'),rs=document.getElementById('rs');
var NOTES=null;
function loadNotes(){if(NOTES)return;NOTES=[];fetch('https://edullumia-pay.mosotipeter3.workers.dev/notes/catalog').then(function(r){return r.json()}).then(function(j){NOTES=j.subjects;draw()}).catch(function(){NOTES=null})}
function draw(){var v=q.value.toLowerCase().trim();rs.innerHTML='';if(!v)return;var all=[];
 (NOTES||[]).forEach(function(s){all.push({t:'Grade '+s.grade+' '+s.name+' notes',h:'notes.html#'+s.id})});
 SCHEMES.forEach(function(G,i){G.s.forEach(function(x){all.push({t:G.g+' '+x+' scheme of work',h:link(i,x)});all.push({t:G.g+' '+x+' lesson plans',h:link(i,x)+'&product=plans'})})});
 var words=v.split(/\s+/).map(function(w){return w.replace(/s$/,'')});
 var hit=all.filter(function(a){var t=' '+a.t.toLowerCase()+' ';return words.every(function(w){return t.indexOf(' '+w+(/^\d+$/.test(w)?' ':''))>-1})}).slice(0,8);
 hit.forEach(function(h){var li=document.createElement('li'),a=document.createElement('a');a.href=h.h;a.textContent=h.t;li.appendChild(a);rs.appendChild(li)});
 if(!hit.length){var li=document.createElement('li');li.textContent='Nothing found. Try a grade and a subject.';rs.appendChild(li)}}
function openS(){loadNotes();draw();dl.showModal();q.focus()}
document.getElementById('sbtn').onclick=openS;q.oninput=draw;
dl.addEventListener('click',function(e){if(e.target===dl)dl.close()});
addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openS()}});

var $=function(q){return document.querySelector(q)};
/* ---- Schemes menu data: edit to match what is in Firestore ---- */
var G1=['CRE','Creative Activities','English','Environmental Activities','IRE','Indigenous Languages','Kiswahili','Mathematics'];
var G4=['Agriculture and Nutrition','CRE','Creative Arts','English','IRE','Kiswahili','Science and Technology','Social Studies'];
var G5=['Agriculture and Nutrition','CRE','Creative Arts','English','IRE','Kiswahili','Mathematics','Science and Technology','Social Studies'];
var G7=['Agriculture and Nutrition','CRE','Creative Arts and Sports','English','IRE','Integrated Science','Kiswahili','Mathematics','Pre-Technical Studies','Social Studies'];
var G9=['Agriculture and Nutrition','CRE','Creative Arts and Sports','English','IRE','Indigenous Languages','Integrated Science','Kiswahili','Mandarin','Mathematics','Pre-Technical Studies','Social Studies'];
var G10=['Agriculture','Aviation Technology','Biology','Building Construction','Business Studies','Chemistry','Community Service Learning','Fasihi ya Kiswahili','Geography','History and Citizenship','Home Science','ICT','IRE','Indigenous Language','Kiswahili Lugha','Literature in English','Metal Technology','Music Dance','Physics','Theatre Film'];
var SCHEMES=[G1,G1,G1,G4,G5,G5,G7,G7,G9,G10].map(function(list,i){return{g:'Grade '+(i+1),s:list}});
function slug(t){return t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function link(i,x){return 'scheme-builder.html?grade='+(i+1)+'&subject='+slug(x)}
/* ---- desktop mega menu ---- */
var sch=$('#sch'),mega=$('#mega'),scrim=$('#scrim'),mgl=$('#mgl'),msu=$('#msu'),msl=$('#msl'),hdr=$('#hdr'),ct;
mgl.innerHTML=SCHEMES.map(function(G,i){return '<li><button type="button" data-i="'+i+'">'+G.g+'</button></li>'}).join('');
function fill(i){msl.textContent=SCHEMES[i].g+' subjects';msu.innerHTML=SCHEMES[i].s.map(function(x){return '<li><a href="'+link(i,x)+'">'+x+'</a></li>'}).join('');
 [].forEach.call(mgl.children,function(li,j){li.firstChild.setAttribute('aria-current',j===i)})}
function pickG(e){var b=e.target.closest('button');if(b)fill(+b.dataset.i)}
mgl.onmouseover=pickG;mgl.onfocusin=pickG;mgl.onclick=pickG;fill(5);
function mOpen(o){clearTimeout(ct);mega.classList.toggle('on',o);scrim.classList.toggle('on',o);sch.setAttribute('aria-expanded',o)}
sch.onclick=function(e){e.preventDefault();mOpen(!mega.classList.contains('on'))};
sch.onmouseenter=function(){if(matchMedia('(hover:hover)').matches){clearTimeout(ct);ct=setTimeout(function(){mOpen(true)},90)}};
[].forEach.call(document.querySelectorAll('.links a:not(#sch),.tools'),function(a){a.onmouseenter=function(){mOpen(false)}});
hdr.onmouseleave=function(){clearTimeout(ct);ct=setTimeout(function(){mOpen(false)},180)};
hdr.onmouseenter=function(){clearTimeout(ct)};
scrim.onclick=function(){mOpen(false)};
/* ---- mobile staggered menu ---- */
var sm=$('#sm'),smp=$('#smp'),mbtn=$('#mbtn'),smx=$('#smx');
$('#smg').innerHTML=SCHEMES.map(function(G,i){return '<details class="gd"><summary>'+G.g+'</summary><ul>'+G.s.map(function(x){return '<li><a href="'+link(i,x)+'">'+x+'</a></li>'}).join('')+'</ul></details>'}).join('');
function mm(o){sm.classList.toggle('open',o);smp.inert=!o;mbtn.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':'';if(o)smx.focus();else mbtn.focus()}
mbtn.onclick=function(){mm(true)};smx.onclick=function(){mm(false)};
sm.addEventListener('mousedown',function(e){if(!smp.contains(e.target))mm(false)});
smp.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){mm(false)})});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){mOpen(false);if(sm.classList.contains('open'))mm(false)}});
addEventListener('resize',function(){if(innerWidth>880&&sm.classList.contains('open'))mm(false)});
/* ---- hero background: pause off-screen, soft light that follows the pointer ---- */
var hero=$('.hero'),glow=$('#glow'),bgEl=$('#bg');
if('IntersectionObserver' in window){new IntersectionObserver(function(es){bgEl.classList.toggle('paused',!es[0].isIntersecting)}).observe(hero)}
if(matchMedia('(hover:hover)').matches&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 var tx=0,ty=0,px=0,py=0,run=false;
 hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;glow.style.opacity=1;if(!run){run=true;requestAnimationFrame(tick)}});
 hero.addEventListener('pointerleave',function(){glow.style.opacity=0});
 function tick(){px+=(tx-px)*.08;py+=(ty-py)*.08;glow.style.transform='translate('+px+'px,'+py+'px)';if(Math.abs(tx-px)+Math.abs(ty-py)>.5)requestAnimationFrame(tick);else run=false}
}
/* ---- first-visit intro: plays once, then the logo flies into the header ---- */
var it=$('#intro');
if(it&&R.classList.contains('intro-on')){
 var isv=it.querySelector('svg'),dn=false;
 var end=function(){if(dn)return;dn=true;R.classList.remove('intro-on');it.remove();try{localStorage.setItem('ed-intro',Date.now())}catch(e){}};
 setTimeout(function(){
  var h=$('.brand svg').getBoundingClientRect(),s0=isv.getBoundingClientRect();
  isv.style.transformOrigin='0 0';isv.style.transition='transform .5s cubic-bezier(.65,0,.25,1)';
  isv.style.transform='translate('+(h.left-s0.left)+'px,'+(h.top-s0.top)+'px) scale('+(h.width/s0.width)+')';
  it.classList.add('go');setTimeout(end,520)},1250);
 setTimeout(end,3500);
}

/* ---- how it works: live re-flow demo (sample content) ---- */
var RF=[{id:'1.1.1',c:'a',n:'Pronunciation and Listening',s:'Listening and Speaking',k:3},{id:'1.2.1',c:'b',n:'Extensive Reading',s:'Reading',k:3},{id:'1.3.1',c:'c',n:'Word Classes',s:'Grammar in Use',k:3},{id:'1.4.1',c:'d',n:'Guided Writing',s:'Writing',k:3},{id:'2.1.1',c:'a',n:'Pronunciation and Listening Comprehension',s:'Listening and Speaking',k:3},{id:'2.2.1',c:'b',n:'Intensive Reading',s:'Reading',k:3},{id:'2.4.1',c:'d',n:'Creative Writing',s:'Writing',k:3}];
var rfN=4,rfOff={},board=$('#board'),rfd=$('#rfd'),rfc=$('#rfc'),rfsum=$('#rfsum'),rfnote=$('#rfnote'),rfRM=matchMedia('(prefers-reduced-motion:reduce)').matches;
rfc.innerHTML=RF.map(function(x){return '<button type="button" data-id="'+x.id+'" aria-pressed="true" style="--c:var(--rf-'+x.c+')">'+x.n+'</button>'}).join('');
function rfMon(v){var d=new Date(v+'T00:00:00');if(isNaN(d))d=new Date('2027-01-11T00:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return d}
function rfFmt(d,w){return d.toLocaleDateString('en-GB',w?{weekday:'short',day:'numeric',month:'short'}:{day:'numeric',month:'short'})}
function rfDraw(){
 var old={},oc={};[].forEach.call(board.querySelectorAll('.rf-l'),function(el){old[el.dataset.id]=el.getBoundingClientRect();oc[el.dataset.id]=el.cloneNode(true)});
 var ls=[];RF.forEach(function(x){if(!rfOff[x.id])for(var j=1;j<=x.k;j++)ls.push({id:x.id+'-'+j,x:x,j:j})});
 var start=rfMon(rfd.value),wk=Math.ceil(ls.length/rfN),h='';
 for(var w=0;w<wk;w++){var d=new Date(start);d.setDate(d.getDate()+7*w);
  h+='<div class="rf-w"><div class="rf-wl"><b>Week '+(w+1)+'</b><span>'+rfFmt(d)+'</span></div><div class="rf-wc">'+ls.slice(w*rfN,(w+1)*rfN).map(function(l){return '<span class="rf-l'+(l.id==='1.3.1-2'?' ed':'')+'" data-id="'+l.id+'" style="--c:var(--rf-'+l.x.c+')" title="'+l.x.s+'">'+l.x.n+' <small>L'+l.j+'</small></span>'}).join('')+'</div></div>'}
 board.innerHTML=h||'<p class="rf-note">Switch on at least one sub-strand.</p>';
 [].forEach.call(board.querySelectorAll('.rf-l'),function(el){
  var o=old[el.dataset.id];
  if(!Object.keys(old).length||rfRM)return;
  if(!o){el.classList.add('new');return}
  var n=el.getBoundingClientRect(),dx=o.left-n.left,dy=o.top-n.top;
  if(dx||dy){el.style.transition='none';el.style.transform='translate('+dx+'px,'+dy+'px)';
   requestAnimationFrame(function(){requestAnimationFrame(function(){el.style.transition='transform .55s cubic-bezier(.16,.84,.44,1)';el.style.transform=''})})}
 });
 if(!rfRM)Object.keys(old).forEach(function(id){if(board.querySelector('[data-id="'+id+'"]'))return;var g=oc[id],r=old[id];g.className='rf-l ghost';g.style.cssText+=';position:fixed;margin:0;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;pointer-events:none;z-index:5;transition:opacity .35s,transform .35s';document.body.appendChild(g);requestAnimationFrame(function(){g.style.opacity=0;g.style.transform='scale(.8)'});setTimeout(function(){g.remove()},400)});
 if(ls.length){var e=new Date(start);e.setDate(e.getDate()+7*(wk-1)+4);rfsum.textContent=ls.length+' lessons across '+wk+' week'+(wk>1?'s':'')+', finishing '+rfFmt(e,1)}else rfsum.textContent='No lessons yet';
 rfnote.textContent=rfOff['1.3.1']?'You skipped Word Classes. Your edit to it is kept and comes back when you switch it on again.':'The pencil marks a lesson you edited. It stays with that lesson wherever it lands.';
}
document.querySelectorAll('.rf-seg button').forEach(function(b){b.onclick=function(){rfN=+b.dataset.n;document.querySelectorAll('.rf-seg button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});rfDraw()}});
rfc.onclick=function(e){var b=e.target.closest('button');if(!b)return;rfOff[b.dataset.id]=!rfOff[b.dataset.id];b.setAttribute('aria-pressed',!rfOff[b.dataset.id]);rfDraw()};
rfd.onchange=rfDraw;rfDraw();

/* ---- pricing: AI explainer loop (sample content) ---- */
var AF=[['Learning experiences','Complete online quizzes and exercises using some, enough, each and a lot of. Construct sentences using determiners.','Learners copy the quiz from the chalkboard and answer in pairs, then groups build five sentences using some, enough, each and a lot of.'],['Learning resources','Oxford Grade 6 Learner\u2019s Book, course books, story books, journals, charts and realia.','Shared Oxford Grade 6 Learner\u2019s Books (one per four), quiz and sentence tables on manila paper, exercise books.'],['Assessment','Observation, oral questions, written exercise.','Observe group work, ask each learner one oral question, and mark the written sentences with a simple checklist.']];
var aiS=$('#aiS'),aiA=$('#aiA'),aiX=$('#aiX'),aiP=$('#aiP'),aiD=$('#aiDemo');
var aiHTML=function(){return AF.map(function(f){return '<div class="ai-f"><b>'+f[0]+'</b><p>'+f[1]+'</p></div>'}).join('')};
aiS.innerHTML=aiHTML();aiA.innerHTML=aiHTML();
var aiPs=aiA.querySelectorAll('p'),ai={on:true,vis:false,ph:'reset',f:0,c:0,t:0};
function aiFinal(){aiX.classList.add('on');AF.forEach(function(f,i){aiPs[i].textContent=f[2]})}
function aiTick(){
 clearTimeout(ai.t);if(!ai.on||!ai.vis||document.hidden)return;
 var d=16;
 if(ai.ph==='reset'){aiX.classList.remove('on');AF.forEach(function(f,i){aiPs[i].textContent=f[1]});ai.ph='ctx';d=1200}
 else if(ai.ph==='ctx'){aiX.classList.add('on');ai.ph='type';ai.f=0;ai.c=0;aiPs[0].textContent='';d=900}
 else if(ai.ph==='type'){var tx=AF[ai.f][2];ai.c++;aiPs[ai.f].textContent=tx.slice(0,ai.c);aiPs[ai.f].classList.add('typing');
  if(ai.c>=tx.length){aiPs[ai.f].classList.remove('typing');ai.f++;ai.c=0;if(ai.f>=AF.length){ai.ph='hold';d=3600}else{aiPs[ai.f].textContent='';d=450}}}
 else{ai.ph='reset';d=300}
 ai.t=setTimeout(aiTick,d)}
if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window)){aiFinal();aiP.hidden=true}
else{new IntersectionObserver(function(es){ai.vis=es[0].isIntersecting;if(ai.vis)aiTick();else clearTimeout(ai.t)},{threshold:.3}).observe(aiD);
 aiP.onclick=function(){ai.on=!ai.on;aiP.textContent=ai.on?'Pause':'Play';aiP.setAttribute('aria-pressed',!ai.on);if(ai.on)aiTick()};
 document.addEventListener('visibilitychange',function(){if(!document.hidden)aiTick()})}

var yr=$('#yr');if(yr)yr.textContent=new Date().getFullYear();
document.querySelectorAll('.ptabs button').forEach(function(b){b.onclick=function(){
 document.querySelectorAll('.ptabs button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});
 document.querySelectorAll('[data-panel]').forEach(function(p){p.hidden=p.dataset.panel!==b.dataset.p});
}});
if(location.hash==='#plans'){var pb=document.querySelector('.ptabs [data-p=plans]');if(pb)pb.click()}
var at=document.getElementById('annText');at.style.cursor='pointer';
at.onclick=function(){var b=document.querySelector('.ptabs [data-p=plans]');if(b){b.click();b.scrollIntoView({behavior:'smooth',block:'center'})}};
})();