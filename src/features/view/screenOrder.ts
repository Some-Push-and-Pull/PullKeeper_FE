import { bySortKey } from './layoutScreens';
import type { ScreenSummary } from './viewApi';

/** 크게 보기에서 넘기는 순서 (4.3.2). 지도의 모든 화면을 주소 순으로 나열 */
export const orderScreens = <T extends Pick<ScreenSummary, 'sortKey'>>(screens: T[]): T[] => [...screens].sort(bySortKey);

/** 지금 화면에서 step만큼 옮긴 화면. 마지막 다음은 처음, 처음 이전은 마지막 */
export function moveScreen<T extends Pick<ScreenSummary, 'screenId'>>(ordered: T[], screenId: number, step: 1 | -1): T {
  const now = ordered.findIndex((s) => s.screenId === screenId);
  return ordered[(now + step + ordered.length) % ordered.length];
}
