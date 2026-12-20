// Dates are calendar dates. Comparing validated ISO strings avoids timezone drift.
export const windows = [5, 10, 15, 20, 25, 30, null]

export function anniversary(date, years) {
  const next = String(Number(date.slice(0, 4)) + years) + date.slice(4)
  // Feb 28 is the anniversary in non-leap years.
  return new Date(next).toISOString().slice(0, 10) === next ? next : next.slice(0, 8) + '28'
}

export function days(start, end) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000)
}

export function elapsed(start, end) {
  let years = Number(end.slice(0, 4)) - Number(start.slice(0, 4))
  if (anniversary(start, years) > end) years--
  const remainder = days(anniversary(start, years), end)
  return [years ? years + 'y' : '', remainder || !years ? remainder + 'd' : ''].filter(Boolean).join(' ')
}

export function assess(row, years, asOf) {
  if (!windows.includes(years)) throw Error('Unknown observation window')
  const cutoff = years === null ? null : anniversary(row.aired, years)
  const observed = Boolean(row.event && row.event > row.aired && row.event <= asOf)
  const realized = row.outcome === 'realized' && observed
  const included = realized && (!cutoff || row.event <= cutoff)
  const { target } = row
  let timing = 'Undated'
  if (target) {
    if (realized) {
      timing = row.event < target.from ? 'Early' : row.event > target.to ? 'Late' : 'On target'
    } else {
      timing = target.to < asOf ? 'Review due' : 'Open'
    }
  }
  return {cutoff, included, realized, timing,
    targetBeyond: Boolean(target && cutoff && target.from > cutoff)}
}
