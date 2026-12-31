import { expect, test } from 'vitest';
import { layoutScreens } from './layoutScreens';

const screens = (...paths: string[]) =>
  paths.map((routeTemplate, i) => ({
    screenId: i + 1,
    routeTemplate,
    segmentCount: routeTemplate.split('/').filter(Boolean).length,
    sortKey: routeTemplate.slice(1).replace(/\{(\w+)\}/g, '~$1'),
  }));
const at = (paths: string[]) => Object.fromEntries(layoutScreens(screens(...paths)).map((p) => [p.routeTemplate, [p.column, p.row]]));

test('루트와 한 단계 주소는 첫 번째 열', () => {
  expect(at(['/login', '/', '/calendar'])).toEqual({ '/': [1, 0], '/calendar': [1, 1], '/login': [1, 2] });
});

test('고정 주소가 변수 주소보다 위', () => {
  expect(at(['/board/{id}', '/board/new'])).toEqual({ '/board/new': [2, 0], '/board/{id}': [2, 1] });
});

test('자식은 부모와 같은 줄에서 시작하고 다음 부모는 그 아래', () => {
  expect(at(['/a/{id}', '/a/{id}/x', '/a/{id}/y', '/b/c'])).toEqual({
    '/a/{id}': [2, 0],
    '/a/{id}/x': [3, 0],
    '/a/{id}/y': [3, 1],
    '/b/c': [2, 2],
  });
});

test('부모가 수집되지 않았으면 빈 카드 추가', () => {
  const placed = layoutScreens(screens('/a/{id}/x'));
  expect(placed.find((p) => p.routeTemplate === '/a/{id}')).toMatchObject({ screenId: null, column: 2, row: 0 });
});

test('부모와 대소문자만 다르면 빈 카드를 만들지 않고 그 부모 옆에 배치', () => {
  const placed = layoutScreens(screens('/board/notice', '/board/notice/{id}', '/board/NOTICE/{id}'));
  expect(placed.filter((p) => p.screenId === null)).toEqual([]);
  expect(placed).toHaveLength(3);
  expect(new Set(placed.map((p) => `${p.column}-${p.row}`))).toEqual(new Set(['2-0', '3-0', '3-1']));
});

test('대소문자만 다른 부모가 둘 다 있으면 주소가 똑같은 부모 옆에 배치', () => {
  const placed = layoutScreens(screens('/board/notice', '/board/NOTICE', '/board/notice/{id}', '/board/NOTICE/{id}', '/board/notice/{postId}/edit'));
  const rowOf = (path: string) => placed.find((p) => p.routeTemplate === path)!.row;
  expect(placed).toHaveLength(5);
  expect(rowOf('/board/notice/{id}')).toBe(rowOf('/board/notice'));
  expect(rowOf('/board/NOTICE/{id}')).toBe(rowOf('/board/NOTICE'));
  // 변수 이름이 달라도 대소문자가 같은 쪽을 부모로 봄
  expect(rowOf('/board/notice/{postId}/edit')).toBe(rowOf('/board/notice/{id}'));
});

test('같은 자리에 두 화면이 겹치지 않고 받은 순서와 무관', () => {
  const paths = ['/', '/a', '/a/{id}', '/a/{id}/x', '/a/{id}/x/{no}', '/b/new', '/b/{id}', '/b/{id}/y', '/b/{id}/z'];
  const seats = layoutScreens(screens(...paths)).map((p) => `${p.column}-${p.row}`);
  expect(new Set(seats).size).toBe(paths.length);
  expect(at([...paths].reverse())).toEqual(at(paths));
});

test('변수 이름만 다른 두 화면도 빠지지 않음', () => {
  const placed = layoutScreens(screens('/a/{id}', '/a/{no}', '/a/{id}/x'));
  expect(placed.map((p) => p.screenId).sort()).toEqual([1, 2, 3]);
  expect(new Set(placed.map((p) => `${p.column}-${p.row}`)).size).toBe(3);
});
