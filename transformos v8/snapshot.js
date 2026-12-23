// Free Business Snapshot. Questions and scoring come from the TransformOS Growth Check.
// Scored in the visitor's browser with no AI call. Details and answers are sent once, through the hidden
// "snapshot" form in snapshot.html, when the visitor asks for their results.
const $=i=>document.getElementById(i),A=(s,r=document)=>[...r.querySelectorAll(s)];
const LV=['','Chaotic','Basic','Defined','Managed','Optimising'];
const AR=[
['commercial','Commercial health',[['How predictable is your new business?','Mostly word of mouth and luck.','A defined pipeline, but forecasts often miss.','Known conversion rates. We forecast within 10%.'],['How well do you understand why customers buy, and why they leave?','We assume. We rarely ask.','We gather feedback but rarely act on it.','We track it and it shapes decisions.']],'New business stays unpredictable, so every quarter starts from scratch and planning ahead gets harder.'],
['operational','Operational capability',[['How consistently does work get delivered?','It depends who does it. Firefighting is normal.','Documented processes, mostly followed.','Measured, reliable and always improving.'],['What happens if a key person is off for a month?','Things stall or break.','We cope, with strain.','Nothing material changes.']],'More work brings more firefighting. Growth adds pressure faster than it adds profit.'],
['financial','Financial management',[['How well do you know your cash position three months ahead?','We check the bank balance.','Monthly accounts and a rough forecast.','A rolling 13-week cash flow with scenarios.'],['Do you know your margin by product, service or customer?','No.','At a high level.','Yes, and pricing decisions use it.']],'Decisions carry on without a clear view of cash or margin, so problems show up late, when they cost most to fix.'],
['people','People and organisation',[['How clear are roles and decision rights?','The founder decides most things.','Clear roles, but decisions stick at the top.','A leadership team runs the business.'],['Can you hire and keep the people you need?','We struggle to do either.','Mixed results.','We attract, develop and keep good people.']],'Decisions keep queuing at the top. The business can only grow as far as a few people can stretch.'],
['innovation','Innovation and future-readiness',[['How do new products, services or ways of working come about?','Rarely, or by accident.','Occasional projects when there is time.','A deliberate pipeline of small, fast tests.'],['How well does your technology support growth?','Spreadsheets and workarounds.','Core systems, poorly connected.','Integrated systems and good data.']],'The market keeps moving while the offer stays still, and the gap gets more expensive to close each year.'],
['market','Market position',[['Why do customers choose you over competitors?','Not sure, or it comes down to price.','Reasons competitors could also claim.','A clear difference customers repeat back.'],['How visible and credible are you in your market?','Barely known beyond existing customers.','Known locally or in a niche.','Recognised and sought out.']],'Without a clear difference, more conversations come down to price, and margin takes the strain.']];
const TIE=['commercial','financial','operational','people','market','innovation'];
const LK=[['Vision','A clear picture of the future that the team shares.','confusion'],['Skills','The capability to deliver, in house or within reach.','anxiety'],['Incentives','People are motivated, and rewarded, to change.','resistance'],['Resources','Time, money and people set aside for the change.','frustration'],['Action plan','Owners and dates that are actually followed.','false starts']];
const F=['org','who1','email','sector','size','turn'],KEY='tos-snapshot';
const blank=()=>({f:{},ans:{},lk:{},step:0});let S=blank();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
$('qs').innerHTML=AR.map(a=>`<h3 style="margin:28px 0 12px">${a[1]}</h3>`+a[2].map((q,i)=>`<div class="q" data-k="${a[0]+i}"><b>${q[0]}</b><div class="scale" role="group" aria-label="${q[0]}">${[1,2,3,4,5].map(v=>`<button type="button" data-a="${v}">${v}</button>`).join('')}</div><div class="anc"><span>1: ${q[1]}</span><span>3: ${q[2]}</span><span>5: ${q[3]}</span></div></div>`).join('')).join('');
$('lk').innerHTML=LK.map((l,i)=>`<div class="q" data-l="${i}"><b>${l[0]}</b><span>${l[1]}</span><div class="tri" role="group" aria-label="${l[0]}">${[[2,'In place'],[1,'Partly'],[0,'Missing']].map(o=>`<button type="button" data-a="${o[0]}">${o[1]}</button>`).join('')}</div></div>`).join('');
const paint=()=>{A('.q').forEach(q=>{const v=q.dataset.k?S.ans[q.dataset.k]:S.lk[q.dataset.l];A('button',q).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.a===v))});F.forEach(i=>$(i).value=S.f[i]||'');$('ok').checked=!!S.f.ok};
A('.q button').forEach(b=>b.onclick=()=>{const q=b.closest('.q');if(q.dataset.k)S.ans[q.dataset.k]=+b.dataset.a;else S.lk[q.dataset.l]=+b.dataset.a;A('button',q).forEach(x=>x.setAttribute('aria-pressed',x===b));save()});
F.forEach(i=>$(i).oninput=()=>{S.f[i]=$(i).value;save()});$('ok').onchange=()=>{S.f.ok=$('ok').checked;save()};
const lead=async(all,low)=>{
 if(S.sent)return;
 const e=$('lead').elements,v={name:S.f.who1,email:S.f.email,organisation:S.f.org,sector:S.f.sector,people:S.f.size,turnover:S.f.turn,can_contact:S.f.ok?'Yes':'No',overall_score:all.toFixed(1)+' out of 5',main_constraint:low.n,
  answers:[...AR.flatMap(a=>a[2].map((q,i)=>q[0]+' '+S.ans[a[0]+i]+'/5')),...LK.map((l,i)=>l[0]+': '+['Missing','Partly','In place'][S.lk[i]])].join('\n')};
 Object.entries(v).forEach(([k,x])=>e[k].value=x||'');
 try{await sendLead($('lead'));S.sent=true;save()}catch(err){$('unsent').hidden=false}};
const result=()=>{
 const r=AR.map(a=>({k:a[0],n:a[1],next:a[3],v:(S.ans[a[0]+0]+S.ans[a[0]+1])/2})),all=r.reduce((s,x)=>s+x.v,0)/6,min=Math.min(...r.map(x=>x.v)),low=TIE.map(k=>r.find(x=>x.k===k)).find(x=>x.v===min),lv=v=>LV[Math.round(v)];
 const miss=LK.filter((l,i)=>S.lk[i]===0),part=LK.filter((l,i)=>S.lk[i]===1);
 const about=[S.f.sector,S.f.size&&S.f.size+' people',S.f.turn&&S.f.turn!=='Prefer not to say'&&S.f.turn+' turnover'].filter(Boolean).join(', ');
 $('rt').textContent=S.f.org?S.f.org+': your snapshot':'Your business snapshot';
 $('res').innerHTML=(about?`<p class="note">${about}</p>`:'')+`<p class="note" id="unsent" hidden>Your results are below, but your details didn’t reach us. To hear from us, email <a href="mailto:hello@transformos.co.uk">hello@transformos.co.uk</a>.</p><div class="row"><span class="score">${all.toFixed(1)}</span><p>out of 5 overall, which puts you at the “${lv(all)}” level.</p></div>
<ul class="bars">${r.map(x=>`<li class="${x===low?'low':''}"><span>${x.n}</span><div><i style="width:${x.v*20}%"></i></div><span>${x.v.toFixed(1)} ${lv(x.v)}</span></li>`).join('')}</ul>
<div class="fig"><h3>Your main constraint: ${low.n.toLowerCase()}</h3><p>${r.filter(x=>x.v===min).length>1?'This is one of your joint lowest scores, and the one to look at first.':'This is your lowest score, so it is where growth is most likely to stall first.'}</p><p><b>If nothing changes:</b> ${low.next}</p></div>
<div><h3>${miss.length?'You are not ready to change yet':part.length?'You are nearly ready to change':'You are ready to change'}</h3><p style="margin-top:10px">${miss.length?miss.map(m=>`Without ${m[0].toLowerCase()==='action plan'?'an action plan':m[0].toLowerCase()}, expect ${m[2]}.`).join(' '):part.length?`Strengthen ${part.map(p=>p[0].toLowerCase()).join(', ')} before you start.`:'All five conditions are in place. The question is where to aim the effort.'}</p></div>
<div class="fig next"><h3>Next: find out why, and what to do about it</h3><p>This snapshot is based only on your answers. The Business Diagnostic uses your own data to show where the business is heading, what to fix first and where you could grow.</p><div class="row act" style="margin-top:22px"><a class="btn-primary" href="transformos.html#diagnostic">See the Business Diagnostic, £250</a><button type="button" class="btn-secondary" id="again">Start again</button></div></div>`;
 lead(all,low);
 $('again').onclick=()=>{S=blank();save();paint();step(0,1)}};
const step=(n,focus)=>{S.step=n;save();[0,1,2,3].forEach(i=>$('s'+i).hidden=i!==n);$('steps').innerHTML=['About you','Your business','Ready to change?','Your snapshot'].map((t,i)=>`<li class="${i<=n?'on':''}">${t}</li>`).join('');if(n===3)result();['e0','e1','e2'].forEach(e=>$(e).textContent='');if(focus){scrollTo(0,0);A('h1',$('s'+n))[0].focus({preventScroll:true})}};
A('[data-go]').forEach(b=>b.onclick=()=>{const n=+b.dataset.go;
 if(S.step===0&&n===1&&(!$('org').value.trim()||!$('email').value.trim()||!$('email').checkValidity())){$('e0').textContent='Please add your organisation and a valid email address.';return}
 if(S.step===1&&n===2){const m=12-Object.keys(S.ans).length;if(m){$('e1').textContent=m+(m>1?' questions':' question')+' still to answer.';return}}
 if(n===3){const m=5-Object.keys(S.lk).length;if(m){$('e2').textContent=m+' still to answer.';return}}
 step(n,1)});
try{S={...blank(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
paint();step(S.step);
