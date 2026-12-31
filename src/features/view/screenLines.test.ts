import { expect, test } from 'vitest';
import { isBlocked, linePath, toLines } from './screenLines';
import type { ScreenAccess, ScreenEdge, ScreenSummary } from './viewApi';

const edge = (fromScreenId: number, toScreenId: number, rest: Partial<ScreenEdge> = {}): ScreenEdge => ({
  fromScreenId, toScreenId, roleIds: [5], viaGlobalMenu: false, isRedirect: false, ...rest,
});

test('메뉴 이동, 튕긴 이동, 자기 자신으로 가는 이동은 선이 없음', () => {
  expect(toLines([edge(1, 2, { viaGlobalMenu: true }), edge(1, 3, { isRedirect: true }), edge(4, 4)])).toEqual([]);
});

test('메뉴로도 화면 안에서도 갈 수 있으면 선이 있음', () => {
  expect(toLines([edge(1, 2, { viaGlobalMenu: true }), edge(1, 2)])).toEqual([{ from: 1, to: 2, isTwoWay: false }]);
});

test('서로 오가는 두 화면은 선 하나에 양쪽 화살표', () => {
  expect(toLines([edge(1, 2), edge(2, 1), edge(2, 3)])).toEqual([
    { from: 1, to: 2, isTwoWay: true },
    { from: 2, to: 3, isTwoWay: false },
  ]);
});

test('같은 이동이 두 번 와도 선은 하나이고 한쪽 화살표', () => {
  expect(toLines([edge(1, 2), edge(1, 2)])).toEqual([{ from: 1, to: 2, isTwoWay: false }]);
});

test('들어갈 수 없는 화면이 한쪽이라도 걸리면 점선. 역할마다 다름', () => {
  const screen = (screenId: number, staff: ScreenAccess): [number, ScreenSummary] => [
    screenId,
    {
      screenId, routeTemplate: '/', name: null, segmentCount: 0, sortKey: '', endpointTotal: 0,
      views: [[5, 'ENTERED'] as const, [7, staff] as const].map(([roleId, access]) => ({
        roleId, access, isEstimated: false, unknownReason: null, allowedEndpoints: 0, allRequestsFailed: false, hasCapture: true,
      })),
    },
  ];
  const screens = new Map([screen(1, 'ENTERED'), screen(2, 'DENIED'), screen(3, 'UNKNOWN')]);
  const line = { from: 1, to: 2, isTwoWay: false };
  expect(isBlocked(line, screens, 5)).toBe(false);
  expect(isBlocked(line, screens, 7)).toBe(true);
  // 판정하지 못한 화면은 접근 불가가 아니라 실선
  expect(isBlocked({ ...line, to: 3 }, screens, 7)).toBe(false);
});

test('선은 가까운 옆면끼리 잇고, 같은 열이면 오른쪽으로 돌아감', () => {
  const card = { width: 100, height: 40 };
  expect(linePath({ x: 0, y: 0 }, { x: 200, y: 100 }, card)).toBe('M100 20C150 20 150 120 200 120');
  expect(linePath({ x: 200, y: 100 }, { x: 0, y: 0 }, card)).toBe('M200 120C150 120 150 20 100 20');
  expect(linePath({ x: 0, y: 0 }, { x: 0, y: 100 }, card)).toBe('M100 20C128 20 128 120 100 120');
});
