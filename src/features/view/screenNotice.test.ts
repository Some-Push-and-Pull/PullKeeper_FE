import { expect, test } from 'vitest';
import type { ScreenSummary, ScreenView } from './viewApi';
import { screenNotice } from './viewText';

const notice = (view: Partial<ScreenView>) => {
  const views = [{ roleId: 7, access: 'ENTERED', isEstimated: false, unknownReason: null, allowedEndpoints: 1, allRequestsFailed: false, hasCapture: true, ...view }];
  return screenNotice({ screenId: 1, routeTemplate: '/', name: null, segmentCount: 0, sortKey: '', endpointTotal: 1, views } as ScreenSummary, 7);
};

test('들어갈 수 있는 화면은 안내 없음', () => {
  expect(notice({})).toBeNull();
});

test('접근 불가는 로그인 이동, 권한 없음, 404로 추정한 것을 구분', () => {
  expect(notice({ access: 'LOGIN_REDIRECT' })).toContain('로그인 화면으로 이동합니다.');
  expect(notice({ access: 'DENIED' })).toContain('접근 권한이 없다는 안내 화면이 나옵니다.');
  expect(notice({ access: 'DENIED', isEstimated: true })).toContain('추정했습니다.');
});

test('요청이 모두 실패해도 접근 불가 안내가 먼저', () => {
  expect(notice({ allRequestsFailed: true })).toContain('요청이 모두 실패했습니다.');
  expect(notice({ access: 'DENIED', allRequestsFailed: true })).toContain('접근 권한이 없다는');
});

test('판정하지 못한 화면은 서버가 준 이유 표시', () => {
  expect(notice({ access: 'UNKNOWN', unknownReason: '이 역할로 열지 않음' })).toBe('이 역할로 열지 않음');
});
