// Worked example on the TransformOS page. The company and every figure are invented.
const hb=(rows,max,fmt)=>`<ul class="hb">${rows.map(x=>`<li class="${x[2]?'low':''}"><span>${x[0]}</span><div><i style="width:${x[1]/max*100}%"></i></div><span>${fmt(x[1])}</span></li>`).join('')}</ul>`,k=v=>'£'+v+'k';
const EX=[
['Snapshot','About six minutes of questions',[['How consistently does work get delivered?','2 out of 5'],['How clear are roles and decision rights?','2 out of 5'],['Can you hire and keep the people you need?','1 out of 5'],['Why do customers choose you?','4 out of 5'],['Time, money and people for change?','Missing']],
 '2.8 out of 5: strong reputation, stretched team',hb([['Market',4],['Financial',3.5],['Commercial',3],['Operational',2.5],['Innovation',2.5],['People',1.5,1]],5,v=>v.toFixed(1))+'<p><b>Main constraint: people and organisation.</b> Decisions keep queuing at the top, and the business can only grow as far as a few people can stretch.</p>'],
['Diagnostic','Your documents and a deeper set of questions',[['Accounts','Last three years, plus this year to date'],['Customer list','Sales by customer'],['Organisation chart','Who does what, and who decides'],['Current plan','However rough it is'],['25 questions','Answered by you or your leadership team']],
 'If nothing changes, profit falls by two thirds',hb([['Profit today',500],['In three years',170,1]],500,k)+'<p><b>Biggest risk:</b> three customers bring in 58% of sales.</p><p><b>Fix now:</b> cut quote turnaround from nine days to three.</p><p><b>Best opportunity:</b> sell maintenance contracts to customers you already have.</p>'],
['Business case','The diagnostic, plus your limits',[['Your diagnostic','Carried forward, nothing to re-enter'],['The option you want to test','Maintenance contracts'],['Costs and cash','What you can spend, and when'],['Board limits','No more than £400k of investment']],
 'Recommendation: change the model',hb([['Do nothing',170,1],['Hire more sales staff',390],['Add maintenance contracts',820]],820,k)+'<p>Expected yearly profit after three years.</p><p><b>Investment:</b> £380k. <b>Pays back:</b> month 22.</p><p><b>Comes with:</b> a 36-month roadmap, operating model, full financial model and a paper ready for your board.</p>']];

const box = document.getElementById('examples');
function showExample(i) {
  const e = EX[i];
  box.innerHTML = `<div class="tabs" role="group" aria-label="Stage">${EX.map((t, j) => `<button type="button" aria-pressed="${i === j}">${t[0]}</button>`).join('')}</div>
<div class="io">
  <div class="give"><h3>You put in</h3><p>${e[1]}</p><ul>${e[2].map(q => `<li><b>${q[0]}</b>${q[1]}</li>`).join('')}</ul></div>
  <div class="get"><p>You get back: example ${e[0].toLowerCase()}</p><h3>${e[3]}</h3>${e[4]}</div>
</div>
<p class="note">Example study: engineering firm, 48 people, £6m turnover. Illustrative figures.</p>`;
  box.querySelectorAll('.tabs button').forEach((b, j) => b.onclick = () => {
    showExample(j);
    box.querySelectorAll('.tabs button')[j].focus({ preventScroll: true });
  });
}
showExample(0);
