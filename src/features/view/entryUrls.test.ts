import { expect, test } from 'vitest';
import type { ScreenDetail, ScreenDetailView } from './viewApi';
import { entryUrls } from './viewText';

const detail = (routeTemplate: string, ...views: Partial<ScreenDetailView>[]) =>
  ({ screenId: 1, routeTemplate, name: null, endpoints: [], views: views.map((v) => ({ redirectTo: null, blockedUrls: [], ...v })) }) as unknown as ScreenDetail;

test('고른 역할이 넘어간 주소와 막힌 주소만 표시', () => {
  const screen = detail('/documents/{id}', { roleId: 5, blockedUrls: ['/documents/1'] }, { roleId: 7, redirectTo: '/login', blockedUrls: ['/documents/3'] });
  expect(entryUrls(screen, 7)).toEqual({ redirectTo: '/login', blocked: ['/documents/3'] });
});

test('화면의 주소와 같은 막힌 주소는 빼고 표시', () => {
  expect(entryUrls(detail('/ops/users', { roleId: 7, blockedUrls: ['/ops/users'] }), 7).blocked).toEqual([]);
});

test('고른 역할의 결과가 없으면 빈 값', () => {
  expect(entryUrls(detail('/'), 7)).toEqual({ redirectTo: null, blocked: [] });
});
