import {
  CONVENIENCE_FEE_PER_TICKET,
  buildSeatMap,
  formatDuration,
  getSeatCategory,
  getSeatPrice,
  priceBreakdown,
} from '../utils/bookingUtils'

describe('seat categories', () => {
  it('marks rows A and B as premium', () => {
    expect(getSeatCategory('A')).toBe('premium')
    expect(getSeatCategory('B')).toBe('premium')
  })

  it('marks rows C to F as executive', () => {
    expect(getSeatCategory('C')).toBe('executive')
    expect(getSeatCategory('F')).toBe('executive')
  })

  it('marks rows G to J as normal', () => {
    expect(getSeatCategory('G')).toBe('normal')
    expect(getSeatCategory('J')).toBe('normal')
  })
})

describe('seat price', () => {
  it('multiplies premium seats by 1.55', () => {
    expect(getSeatPrice(200, 'A1')).toBe(310)
    expect(getSeatPrice(200, 'B12')).toBe(310)
  })

  it('multiplies executive seats by 1.20', () => {
    expect(getSeatPrice(200, 'C1')).toBe(240)
  })

  it('keeps normal seats at the base price', () => {
    expect(getSeatPrice(200, 'J14')).toBe(200)
  })
})

describe('seat map', () => {
  const map = buildSeatMap()
  const seats = map.flatMap((row) => row.seats)

  it('has ten rows from A to J', () => {
    expect(map).toHaveLength(10)
    expect(map[0].row).toBe('A')
    expect(map[9].row).toBe('J')
  })

  it('has 136 seats in total', () => {
    expect(seats).toHaveLength(136)
  })

  it('names the first seat A1 and the last seat J14', () => {
    expect(seats[0].id).toBe('A1')
    expect(seats[seats.length - 1].id).toBe('J14')
  })
})

describe('price breakdown', () => {
  const show = { price: 200 }
  const bill = priceBreakdown(show, ['A1', 'A2'])

  it('adds the seat prices', () => {
    expect(bill.subtotal).toBe(620)
  })

  it('adds the convenience fee for each ticket', () => {
    expect(bill.convenienceFee).toBe(2 * CONVENIENCE_FEE_PER_TICKET)
  })

  it('returns the total amount and the ticket count', () => {
    expect(bill.total).toBe(676)
    expect(bill.count).toBe(2)
  })
})

describe('formatting helpers', () => {
  it('turns 172 minutes into 2h 52m', () => {
    expect(formatDuration(172)).toBe('2h 52m')
  })
})
