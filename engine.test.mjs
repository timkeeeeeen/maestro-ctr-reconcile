import test from 'node:test'
import assert from 'node:assert/strict'
import {bounds,reconcile} from './engine.mjs'
const sample='80000\t0.73%\n20000,1.00'
test('sum and conditional ranges',()=>{
  const r=reconcile(sample,'784')
  assert.equal(r.status,'fits')
  assert.deepEqual([r.low,r.high],[779n,787n])
  assert.deepEqual(r.rows.map(x=>x.conditional),[{low:584n,high:585n},{low:199n,high:200n}])
})
test('ambiguous total with no reference',()=>assert.equal(reconcile(sample).status,'range'))
test('low, high and exact edge totals',()=>{
  assert.equal(reconcile(sample,'776').gap,3n)
  assert.equal(reconcile(sample,'788').gap,1n)
  for(const n of ['779','787']) assert.ok(reconcile(sample,n).rows.every(r=>r.conditional.low===r.conditional.high))
})
test('decimal places change the answer',()=>assert.notDeepEqual(bounds('20000','1.0'),bounds('20000','1.00')))
test('no integer gives the shown rate',()=>assert.equal(reconcile('3 50%','1').status,'impossible'))
test('ties round up, high endpoint excluded',()=>assert.deepEqual(bounds('200','1'),{low:1n,high:2n}))
test('truncated reports',()=>assert.deepEqual(bounds('200','1','truncate'),{low:2n,high:3n}))
test('zero, full and above safe integers',()=>{
  assert.deepEqual(bounds('10','0.00'),{low:0n,high:0n})
  assert.deepEqual(bounds('10','100'),{low:10n,high:10n})
  assert.equal(bounds('100000000000000000000','0.01').low,5000000000000000n)
})
test('input validation',()=>{
  for(const s of ['', '7 100.01','0 0','1 -1','5 1e2','1,000,5%','1 0.0000001','3 4\n\n5 6','1 2\n'.repeat(1001)]) assert.throws(()=>reconcile(s))
  for(const x of [12, '2.2','-1']) assert.throws(()=>reconcile(sample,x))
  assert.throws(()=>bounds('10','1','invalid'))
})
test('independent enumeration of every integer rate on up to 100 impressions',()=>{
  for(const m of ['nearest','truncate'])for(let n=1;n<=100;n++){
    const groups=Array.from({length:101},()=>[])
    for(let i=0;i<=n;i++) groups[Math.floor(100*i/n+(m==='nearest'?0.5:0))].push(i)
    groups.forEach((a,i)=>assert.deepEqual(bounds(String(n),String(i),m),a.length?{low:BigInt(a[0]),high:BigInt(a.at(-1))}:null))
  }
})
