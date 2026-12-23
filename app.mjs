import {reconcile} from './engine.mjs'
const el = id => document.getElementById(id)
const form = document.querySelector('form')
const fmt = x => x.toLocaleString('en-US')
const span = r => !r ? 'None' : r.low===r.high ? fmt(r.low) : fmt(r.low)+'–'+fmt(r.high)
let csv=''
function clear(){
  csv=''
  el('result').hidden=true
  el('error').textContent=''
}
function update(){
  clear()
  try {
    const mode = el('mode').value
    const r = reconcile(el('rows').value,el('total').value.trim(),mode)
    const bad = r.status==='impossible'
    const ok = r.status==='fits'
    const outside = r.status==='outside'
    el('summary').textContent = bad ? 'Check the highlighted rows' :
      outside ? fmt(r.target)+' clicks fall outside the range' :
      ok ? fmt(r.target)+' clicks can fit' : span(r)+' possible clicks'
    el('explanation').textContent = bad ? 'No whole click count can produce the rates marked “None” using this rule.' :
      'Across all rows, the rates allow '+span(r)+' clicks.'+(outside?' The reported total is '+fmt(r.gap)+(r.gap===1n?' click':' clicks')+' beyond the nearest limit.':'')
    el('note').textContent = ok ? 'The last column narrows each row using the reported total. Pick counts that still add up to '+fmt(r.target)+'.' :
      bad || outside ? 'Check the precision, rounding rule, and report filters.' : 'Enter an exact total to narrow these ranges.'
    el('result').classList.toggle('warn',bad||outside)
    el('report').replaceChildren()
    const data=[['row','impressions','ctr_percent','decimals','rounding','clicks_min','clicks_max','total','status','with_total_min','with_total_max']]
    for(const x of r.rows){
      const tr=document.createElement('tr')
      const pct=x.ctr.replace('%','')
      for(const cell of [x.row,pct+'%',span(x.range),ok?span(x.conditional):'—']){
        const td=document.createElement('td')
        td.textContent=cell
        tr.append(td)
      }
      if(!x.range)tr.style.color='#ffce98'
      el('report').append(tr)
      data.push([x.row,x.impressions,pct,pct.split('.')[1]?.length??0,mode,x.range?.low,x.range?.high,r.target,r.status,x.conditional?.low,x.conditional?.high])
    }
    csv=data.map(row=>row.join(',')).join('\r\n')+'\r\n'
    el('result').hidden=false
  } catch(e) {el('error').textContent=e.message}
}
form.addEventListener('input',clear)
form.addEventListener('submit',e=>{e.preventDefault();update()})
el('example').onclick=()=>{form.reset();update()}
el('export').onclick=()=>{
  if(!csv)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
  a.download='ctr-click-ranges.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
update()
