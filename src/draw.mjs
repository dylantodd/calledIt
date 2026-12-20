import {createHash} from 'node:crypto'

// Rank stable broadcast IDs, independent of input order, using a fixed public seed.
export const seed = 'calledIt-pilot-v1'
export const shows = ['The Simpsons', 'South Park', 'Family Guy', 'Futurama']
export const years = ['2000', '2001']

export function draw(roster) {
  const seen = new Set()
  const ranks = new Map()
  for (const row of roster) {
    const key = [seed, row.show, row.episode].join('|')
    if (seen.has(key)) throw Error('Duplicate episode ID: ' + key)
    seen.add(key)
    ranks.set(row, createHash('sha256').update(key).digest('hex'))
  }
  return shows.flatMap(show => years.map(year => {
    const group = roster.filter(r => r.show === show && r.aired.startsWith(year + '-'))
    if (!group.length) throw Error('Empty stratum: ' + show + ' ' + year)
    const winner = group.reduce((a,b) => ranks.get(a) < ranks.get(b) ? a : b)
    return {...winner, poolSize: group.length}
  }))
}
