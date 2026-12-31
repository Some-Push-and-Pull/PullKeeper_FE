import { expect, test } from 'vitest';
import { moveScreen, orderScreens } from './screenOrder';

const screens = [
  { screenId: 1, sortKey: 'polls/~id' },
  { screenId: 2, sortKey: '' },
  { screenId: 3, sortKey: 'polls/new' },
  { screenId: 4, sortKey: 'login' },
];

test('주소 순서. 고정 주소가 변수 주소보다 먼저', () => {
  expect(orderScreens(screens).map((s) => s.screenId)).toEqual([2, 4, 3, 1]);
});

test('다음을 화면 수만큼 누르면 모든 화면을 한 번씩 보고 처음으로 돌아옴', () => {
  const ordered = orderScreens(screens);
  const seen = [2];
  while (seen.length <= screens.length) seen.push(moveScreen(ordered, seen.at(-1)!, 1).screenId);
  expect(seen).toEqual([2, 4, 3, 1, 2]);
});

test('첫 화면에서 이전을 누르면 마지막 화면', () => {
  expect(moveScreen(orderScreens(screens), 2, -1).screenId).toBe(1);
});
