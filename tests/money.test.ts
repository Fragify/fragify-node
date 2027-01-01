import { describe, expect, it } from 'vitest';
import { InvalidArgumentError, fromNano, toNano } from '../src/index.js';

describe('amounts', () => {
  it.each([
    ['0', 0n],
    ['1', 1_000_000_000n],
    ['2.5', 2_500_000_000n],
    ['0.1', 100_000_000n],
    ['0.000000001', 1n],
    ['123456789.987654321', 123_456_789_987_654_321n],
  ])('turns %s TON into nanotons and back', (ton, nano) => {
    expect(toNano(ton)).toBe(nano);
    expect(fromNano(nano)).toBe(ton);
    expect(fromNano(String(nano))).toBe(ton);
  });

  it.each(['', '-1', '1e3', '1,5', '.5', '5.', ' 1', '0.0000000001', 'abc'])(
    'does not guess what %j means',
    (wrong) => {
      expect(() => toNano(wrong)).toThrow(InvalidArgumentError);
    },
  );

  it('takes no numbers, because they are not exact', () => {
    expect(() => toNano(2.5 as never)).toThrow(/as a string/);
    expect(() => fromNano(2.5 as never)).toThrow(InvalidArgumentError);
    expect(() => fromNano('2.5')).toThrow(InvalidArgumentError);
    expect(() => fromNano(-1n)).toThrow(InvalidArgumentError);
  });
});
