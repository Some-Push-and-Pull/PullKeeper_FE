import type { ScreenSummary } from './viewApi';

type LayoutInput = Pick<ScreenSummary, 'screenId' | 'routeTemplate' | 'segmentCount' | 'sortKey'>;

export interface Placed {
  /** 수집되지 않은 부모 화면이면 null */
  screenId: number | null;
  routeTemplate: string;
  /** 1부터 시작 */
  column: number;
  /** 0부터 시작 */
  row: number;
}

const split = (path: string) => path.split('/').filter(Boolean);
/** 변수 이름이 달라도 같은 주소로 봄. 예: /polls/{id}와 /polls/{pollId} */
const plain = (path: string) => split(path).map((s) => (s.startsWith('{') ? '{}' : s)).join('/');
/** 부모를 찾을 때만 쓰는 비교. 대소문자까지 무시함. 예: /board/NOTICE/{id}의 부모는 /board/notice */
const same = (path: string) => plain(path).toLowerCase();
const parent = (path: string) => `/${split(path).slice(0, -1).join('/')}`;
const toSortKey = (path: string) => split(path).map((s) => s.replace(/^\{(.+)\}$/, '~$1')).join('/');

/** 주소 순서. localeCompare는 변수(~)를 글자보다 앞에 놓아 쓰지 않음 */
export const bySortKey = (a: { sortKey: string }, b: { sortKey: string }) => (a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0);

/** 화면마다 놓을 열과 줄 계산 (4.1.1, 4.1.2). 부모가 없는 3단계 이상 주소는 빈 카드(screenId null)를 함께 반환 */
export function layoutScreens(screens: LayoutInput[]): Placed[] {
  const all: (Omit<LayoutInput, 'screenId'> & { screenId: number | null })[] = [...screens].sort(bySortKey);
  const known = new Set(screens.map((s) => same(s.routeTemplate)));
  [...all].forEach((s) => {
    for (let p = parent(s.routeTemplate); split(p).length >= 2; p = parent(p)) {
      if (known.has(same(p))) continue;
      known.add(same(p));
      all.push({ screenId: null, routeTemplate: p, segmentCount: split(p).length, sortKey: toSortKey(p) });
    }
  });

  const sorted = all.sort(bySortKey);
  const inColumn = (n: number) => sorted.filter((s) => Math.max(1, s.segmentCount) === n);
  /** 대소문자까지 같은 부모를 먼저 찾고, 없으면 대소문자만 다른 부모를 씀 */
  const parentOf = (path: string) => {
    const found = sorted.filter((s) => same(s.routeTemplate) === same(parent(path)));
    return found.find((s) => plain(s.routeTemplate) === plain(parent(path))) ?? found[0];
  };
  const placed: Placed[] = [];
  const done = new Set<object>();

  // 자식을 부모와 같은 줄부터 아래로 놓고, 다음 화면이 놓일 줄을 반환
  const place = (s: (typeof sorted)[number], column: number, row: number): number => {
    done.add(s);
    placed.push({ screenId: s.screenId, routeTemplate: s.routeTemplate, column, row });
    let next = row;
    inColumn(column + 1)
      .filter((c) => !done.has(c) && parentOf(c.routeTemplate) === s)
      .forEach((c) => {
        next = place(c, column + 1, next);
      });
    return Math.max(next, row + 1);
  };

  inColumn(1).forEach((s, row) => placed.push({ screenId: s.screenId, routeTemplate: s.routeTemplate, column: 1, row }));
  let row = 0;
  inColumn(2).forEach((s) => {
    row = place(s, 2, row);
  });
  return placed;
}
