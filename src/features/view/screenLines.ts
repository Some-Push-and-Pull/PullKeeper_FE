import type { ScreenEdge, ScreenSummary } from './viewApi';
import { enterState } from './viewText';

/** 두 화면을 잇는 선 하나. 서로 오가면 한 줄에 양쪽 화살표를 붙임 */
export interface ScreenLine {
  from: number;
  to: number;
  isTwoWay: boolean;
}

/** 이동 기록에서 그릴 선 고르기 (4.1.3). 메뉴 이동, 튕긴 이동, 자기 자신으로 가는 이동은 뺌 */
export function toLines(edges: ScreenEdge[]): ScreenLine[] {
  const lines = new Map<string, ScreenLine>();
  for (const { fromScreenId: from, toScreenId: to, viaGlobalMenu, isRedirect } of edges) {
    if (viaGlobalMenu || isRedirect || from === to) continue;
    const back = lines.get(`${to}-${from}`);
    if (back) back.isTwoWay = true;
    else lines.set(`${from}-${to}`, { from, to, isTwoWay: false });
  }
  return [...lines.values()];
}

/** 고른 역할로 들어갈 수 없는 화면이 걸린 선인지. 지도의 "접근 불가"와 같은 기준 */
export const isBlocked = ({ from, to }: ScreenLine, screens: Map<number, ScreenSummary>, roleId: number): boolean =>
  [from, to].some((id) => enterState(screens.get(id)!, roleId) === 'denied');

export interface Point {
  x: number;
  y: number;
}

/** 같은 열의 두 화면을 이을 때 오른쪽으로 나가는 정도. 열 사이의 빈 곳(34px)을 넘지 않게 정함 */
const BULGE = 28;

/** 화살표가 붙는 끝에서 선을 똑바로 펴는 길이. 휘어진 채로 닿으면 화살촉이 선과 어긋나 보임 */
const TAIL = 10;

/** 선의 모양. from과 to는 카드의 왼쪽 위 자리. 가까운 옆면끼리 잇고, 같은 열이면 오른쪽으로 돌아감 */
export function linePath(from: Point, to: Point, card: { width: number; height: number }, isTwoWay = false): string {
  const y1 = from.y + card.height / 2;
  const y2 = to.y + card.height / 2;
  const startTail = isTwoWay ? TAIL : 0;
  if (from.x === to.x) {
    const x = from.x + card.width;
    return `M${x} ${y1}H${x + startTail}C${x + BULGE} ${y1} ${x + BULGE} ${y2} ${x + TAIL} ${y2}H${x}`;
  }
  const isRight = to.x > from.x;
  const x1 = isRight ? from.x + card.width : from.x;
  const x2 = isRight ? to.x : to.x + card.width;
  const side = isRight ? 1 : -1;
  const start = x1 + side * startTail;
  const end = x2 - side * TAIL;
  const mid = (start + end) / 2;
  return `M${x1} ${y1}H${start}C${mid} ${y1} ${mid} ${y2} ${end} ${y2}H${x2}`;
}
