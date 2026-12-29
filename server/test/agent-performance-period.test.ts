import { describe, it, expect } from 'vitest';
import { PerfPeriodQuery } from '@devdigest/shared';

/** The route validator itself; the 422 over HTTP is in agent-performance.it.test.ts. */
describe('PerfPeriodQuery', () => {
  const from = '2026-01-01T00:00:00.000Z';
  it.each([
    ['nothing', {}],
    ['1 day', { days: '1' }],
    ['30 days', { days: '30' }],
    ['a custom range', { from, to: '2026-02-01T00:00:00.000Z' }],
  ])('accepts %s', (_name, query) => {
    expect(PerfPeriodQuery.safeParse(query).success).toBe(true);
  });

  it.each([
    ['another number of days', { days: '7' }],
    ['one bound', { from }],
    ['a reversed range', { from, to: '2025-12-31T00:00:00.000Z' }],
    ['an empty range', { from, to: from }],
    ['more than 366 days', { from, to: '2027-01-04T00:00:00.000Z' }],
    ['days with a range', { days: '1', from, to: '2026-02-01T00:00:00.000Z' }],
    ['a year Postgres cannot store', { from: '0001-01-01T00:00:00.000Z', to: '0001-02-01T00:00:00.000Z' }],
    ['an end in year 10000', { from: '9999-12-01T00:00:00Z', to: '9999-12-31T23:59:59-23:59' }],
    ['an impossible UTC offset', { from: '2026-01-01T00:00:00+99:99', to: '2026-02-01T00:00:00.000Z' }],
    ['a date without a time', { from: '2026-01-01', to: '2026-02-01' }],
  ])('rejects %s', (_name, query) => {
    expect(PerfPeriodQuery.safeParse(query).success).toBe(false);
  });

  it('names the bound that is not a real instant', () => {
    const result = PerfPeriodQuery.safeParse({ from, to: '2026-02-01T00:00:00+99:99' });
    expect(result.error?.issues.map((i) => i.path)).toEqual([['to']]);
  });
});
