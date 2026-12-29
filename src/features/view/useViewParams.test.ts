import { expect, test } from 'vitest';
import { pickRole } from './useViewParams';

const roles = [{ roleId: 5 }, { roleId: 7 }];

test('고른 역할이 있으면 그 역할', () => {
  expect(pickRole(7, roles)).toBe(7);
});

test('고른 적이 없거나 없는 번호면 첫 번째 역할', () => {
  expect(pickRole(null, roles)).toBe(5);
  expect(pickRole(99, roles)).toBe(5);
});