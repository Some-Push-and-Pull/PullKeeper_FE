import { expect, test } from 'vitest';
import type { RoleSummary, RunSummary } from './viewApi';
import { summaryText } from './viewText';

const role = (values: Partial<RoleSummary>): RoleSummary => ({
  roleId: 7, displayName: '사원', enteredScreens: 14, allowedEndpoints: 34, loginFailed: false, ...values,
});
const text = (picked: RoleSummary, ...others: RoleSummary[]) =>
  summaryText({ defaultRoleId: 5, screenTotal: 17, endpointTotal: 39, sources: ['BROWSER', 'PROBE'], roles: [picked, ...others] } satisfies RunSummary, picked);

test('고른 역할의 수와 전체 수를 함께 표시', () => {
  expect(text(role({}))).toBe('화면 14 / 17, API 34 / 39, 출처 화면, 탐침');
});

test('이름을 붙인 화면이 있을 때만 그 수를 표시', () => {
  const summary: RunSummary = { defaultRoleId: 7, screenTotal: 17, endpointTotal: 39, sources: ['BROWSER'], roles: [role({})] };
  expect(summaryText(summary, role({}), 2)).toBe('화면 14 / 17, API 34 / 39, 출처 화면, 이름 지정 2개');
  expect(summaryText(summary, role({}), 0)).not.toContain('이름 지정');
});

test('모든 역할의 화면 수가 0이면 아직 모르는 값이라 전체 수만 표시', () => {
  expect(text(role({ enteredScreens: 0 }))).toContain('화면 17,');
  expect(text(role({ enteredScreens: 0 }), role({ enteredScreens: 3 }))).toContain('화면 0 / 17,');
});

test('로그인에 실패한 역할은 숫자 대신 확인 필요', () => {
  expect(text(role({ loginFailed: true, allowedEndpoints: null, enteredScreens: 0 }))).toBe('화면 확인 필요, API 확인 필요, 출처 화면, 탐침');
});
