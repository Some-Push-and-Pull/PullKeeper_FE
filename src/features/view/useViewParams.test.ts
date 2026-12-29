import { expect, test } from 'vitest';
import { pickRole } from './useViewParams';

const roles = [{ roleId: 5 }, { roleId: 7 }];

test('고른 역할이 있으면 그 역할', () => {
  expect(pickRole(7, roles)).toBe(7);
});

test('고른 적이 없거나 없는 번호면 처음 고를 역할', () => {
  expect(pickRole(null, roles, 7)).toBe(7);
  expect(pickRole(99, roles, 7)).toBe(7);
});

test('처음 고를 역할을 모르거나 목록에 없으면 첫 번째 역할', () => {
  expect(pickRole(null, roles)).toBe(5);
  expect(pickRole(99, roles, 88)).toBe(5);
});
