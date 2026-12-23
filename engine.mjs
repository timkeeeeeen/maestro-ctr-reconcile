// Decimal strings preserve the precision the publisher displayed.
function count(text) {
  if (typeof text !== 'string' || !/^\d{1,24}$/.test(text)) {
    throw new Error('Use whole numbers up to 24 digits without commas.')
  }
  return BigInt(text)
}
const ceil = (num, den) => (num + den - 1n) / den
const max = (a,b) => a > b ? a : b
const min = (a,b) => a < b ? a : b

export function bounds(impressions, percent, mode='nearest') {
  const n = count(impressions)
  if (!n) throw new Error('Impressions must be positive.')
  if (typeof percent !== 'string' || !/^\d{1,3}(\.\d{1,6})?%?$/.test(percent)) {
    throw new Error('Enter a percentage such as 0.73% with at most six decimals.')
  }
  const [whole, frac=''] = percent.replace('%','').split('.')
  const unit = 10n ** BigInt(frac.length)
  const k = BigInt(whole + frac)
  if (k > 100n * unit) throw new Error('This check assumes at most one click per impression.')
  if (!['nearest','truncate'].includes(mode)) throw new Error('Unknown rounding rule.')
  // The upper endpoint is excluded. Subtract one after taking the ceiling.
  const start = 2n * k - (mode === 'nearest' ? 1n : 0n)
  const den = 200n * unit
  const low = ceil(max(0n,start) * n,den)
  const high = min(n,ceil((start + 2n) * n,den) - 1n)
  return low > high ? null : {low, high}
}

export function reconcile(text, total='', mode='nearest') {
  if (typeof text !== 'string' || !text.trim() || text.length > 100000)
    throw new Error('Paste 1 to 1,000 rows, up to 100,000 characters.')
  const lines = text.trim().split(/\r?\n/)
  if (lines.length > 1000) throw new Error('Use up to 1,000 rows.')
  const rows = lines.map((line,i) => {
    const parts = line.trim().split(/(?:\s*,\s*|\s+)/)
    try {
      if (parts.length !== 2) throw new Error('Expected impressions and CTR only.')
      const range = bounds(...parts,mode)
      return {row:i+1, impressions:parts[0], ctr:parts[1], range}
    } catch (e) { throw new Error('Row '+(i+1)+'. '+e.message) }
  })
  const target = total === '' ? null : count(total)
  if (rows.some(r=>!r.range)) return {status:'impossible',rows,target}
  const low = rows.reduce((a,r)=>a+r.range.low,0n)
  const high = rows.reduce((a,r)=>a+r.range.high,0n)
  const result = {low,high,rows,target}
  if (target === null) return {...result,status:'range'}
  if (target < low || target > high) return {...result,status:'outside',gap:max(low-target,target-high)}
  // Any count in each integer interval is possible. Keep each row's
  // intersection with the total minus the sum of the remaining rows.
  for (const r of rows) r.conditional = {
    low:max(r.range.low,target-(high-r.range.high)),
    high:min(r.range.high,target-(low-r.range.low))
  }
  return {...result,status:'fits'}
}
