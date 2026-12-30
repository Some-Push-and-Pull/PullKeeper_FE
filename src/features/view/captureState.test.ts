import { expect, test } from 'vitest';
import type { ScreenSummary, ScreenView } from './viewApi';
import { captureState } from './viewText';

const view = (roleId: number, hasCapture: boolean): ScreenView => ({
  roleId, access: 'ENTERED', isEstimated: false, unknownReason: null, allowedEndpoints: 0, allRequestsFailed: false, hasCapture,
});
const screen = (...views: ScreenView[]): ScreenSummary => ({
  screenId: 1, routeTemplate: '/', name: null, segmentCount: 0, sortKey: '', endpointTotal: 0, views,
});

test('고른 역할의 사진이 있으면 표시', () => {
  expect(captureState(screen(view(5, false), view(7, true)), 7)).toBe('ready');
});

test('고른 역할의 사진만 없으면 다른 역할의 사진을 쓰지 않고 방문 기록 없음', () => {
  expect(captureState(screen(view(5, false), view(7, true)), 5)).toBe('missed');
});

test('어느 역할의 사진도 없으면 확인 필요', () => {
  expect(captureState(screen(view(5, false), view(7, false)), 5)).toBe('check');
});
