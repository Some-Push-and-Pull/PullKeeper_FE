import { useEffect } from 'react';
import { layoutScreens } from './layoutScreens';
import { MapLines } from './MapLines';
import { CARD_HEIGHT, CARD_WIDTH, MissingCard, ScreenCard } from './ScreenCard';
import { isBlocked, toLines } from './screenLines';
import { LockIcon } from './ViewTag';
import { useMapZoom } from './useMapZoom';
import { useScreenEdges, type ScreenSummary } from './viewApi';

const GAP_X = 220;
const GAP_Y = 212;
const LEFT = 20;
const TOP = 42;
/** 왼쪽 아래 크기 버튼이 맨 아래 카드를 가리지 않게 비워 두는 높이 */
const BAR = 60;
/** 고른 카드를 옮길 때 지도 칸의 가장자리에서 띄우는 거리. 위는 열 제목, 아래는 크기 버튼의 자리 */
const EDGE = { left: 20, right: 20, top: 44, bottom: 64 };

/** 옮길 거리. start는 앞쪽(왼쪽, 위), end는 뒤쪽(오른쪽, 아래) 끝이 벗어난 정도. 이미 보이면 0 */
const toView = (start: number, end: number) => (start < 0 ? start : Math.min(start, Math.max(0, end)));

interface Props {
  runId: number;
  screens: ScreenSummary[];
  roleId: number;
  selectedId: number | null;
  onSelect: (screenId: number) => void;
  onRename: (screenId: number) => void;
  onExpand: (screenId: number) => void;
}

/** 화면 이동 지도 (4.1). 세그먼트 수로 열을 나눔 */
export function ScreenMap({ runId, screens, roleId, selectedId, onSelect, onRename, onExpand }: Props) {
  const edges = useScreenEdges(runId);
  const placed = layoutScreens(screens);
  const byId = new Map(screens.map((s) => [s.screenId, s]));
  const leftOf = (column: number) => LEFT + (column - 1) * GAP_X;
  const topOf = (row: number) => TOP + row * GAP_Y;

  const columns = Array.from({ length: Math.max(...placed.map((p) => p.column)) }, (_, i) => i + 1);
  const size = {
    width: leftOf(columns.length) + CARD_WIDTH + LEFT,
    height: topOf(Math.max(...placed.map((p) => p.row))) + CARD_HEIGHT + LEFT,
  };

  const points = new Map(placed.flatMap((p) => (p.screenId === null ? [] : [[p.screenId, { x: leftOf(p.column), y: topOf(p.row) }]])));
  const lines = toLines(edges.data ?? [])
    .filter((l) => points.has(l.from) && points.has(l.to))
    .map((l) => ({ ...l, isBlocked: isBlocked(l, byId, roleId) }));
  const isPicked = (l: { from: number; to: number }) => l.from === selectedId || l.to === selectedId;

  const map = useMapZoom(size, BAR);

  // 크게 보기에서 넘긴 화면이나, 상세가 열리며 가려진 화면이 지도에 보이게 옮김. 이미 보이면 그대로 둠
  // scrollIntoView는 페이지까지 움직여서 지도 칸만 옮김
  useEffect(() => {
    const box = map.ref.current;
    const card = box?.querySelector(`[data-screen="${selectedId}"]`);
    if (!box || !card) return;
    const view = box.getBoundingClientRect();
    const { left, right, top, bottom } = card.getBoundingClientRect();
    box.scrollBy({
      left: toView(left - view.left - EDGE.left, right - view.left - box.clientWidth + EDGE.right),
      top: toView(top - view.top - EDGE.top, bottom - view.top - box.clientHeight + EDGE.bottom),
    });
  }, [map.ref, selectedId]);

  return (
    <section aria-label="화면 이동 지도" className="relative flex min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-b border-line bg-surface px-5 py-2.5 text-xs">
        <h2 className="text-sm font-bold">화면 이동 지도</h2>
        <span className="flex items-center gap-1.5">
          <svg width="26" height="8" viewBox="0 0 26 8" aria-hidden className="text-line-strong"><path d="M0 4h20" stroke="currentColor" strokeWidth="1.5" /><path d="M19 0l7 4-7 4z" fill="currentColor" /></svg>
          화면 이동
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="26" height="8" viewBox="0 0 26 8" aria-hidden className="text-line-strong"><path d="M0 4h20" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" /><path d="M19 0l7 4-7 4z" fill="currentColor" /></svg>
          접근 불가 이동
        </span>
        <span className="flex items-center gap-1.5"><LockIcon size={14} />접근 불가 화면</span>
        {edges.isError && <span role="status" className="text-danger">이동 선을 불러오지 못했습니다.</span>}
      </div>

      <div
        ref={map.ref}
        {...map.handlers}
        className="min-h-0 flex-1 cursor-grab overflow-auto bg-canvas bg-[radial-gradient(var(--color-line)_1px,transparent_1.2px)] bg-size-[18px_18px] select-none active:cursor-grabbing"
      >
        <div style={{ width: size.width * map.zoom, height: size.height * map.zoom + BAR }}>
          <div className="relative origin-top-left" style={{ ...size, transform: `scale(${map.zoom})` }}>
            <MapLines lines={lines.filter((l) => !isPicked(l))} points={points} />
            {columns.map((n) => (
              <p key={n} className="absolute top-3 text-note" style={{ left: leftOf(n), width: CARD_WIDTH }}>
                <strong>세그먼트 {n === 1 ? '0~1' : n}개</strong>{' '}
                <span className="text-muted">화면 {placed.filter((p) => p.column === n && p.screenId !== null).length}개</span>
              </p>
            ))}
            {placed.map((p) => {
              const screen = p.screenId === null ? undefined : byId.get(p.screenId);
              return (
                <div key={p.routeTemplate} data-screen={p.screenId} className="absolute" style={{ left: leftOf(p.column), top: topOf(p.row), width: CARD_WIDTH }}>
                  {screen ? (
                    <ScreenCard
                      screen={screen}
                      roleId={roleId}
                      selected={screen.screenId === selectedId}
                      onSelect={() => onSelect(screen.screenId)}
                      onRename={() => onRename(screen.screenId)}
                      onExpand={() => onExpand(screen.screenId)}
                    />
                  ) : (
                    <MissingCard routeTemplate={p.routeTemplate} />
                  )}
                </div>
              );
            })}
            <MapLines lines={lines.filter(isPicked)} points={points} strong />
          </div>
        </div>
      </div>

      <div role="group" aria-label="지도 크기" className="absolute bottom-5 left-5 flex divide-x divide-line overflow-hidden rounded-lg border border-line bg-surface text-note *:h-9 *:px-[13px] *:hover:bg-soft">
        <button type="button" aria-label="축소" onClick={map.zoomOut}>−</button>
        <button type="button" aria-label="원래 크기로" onClick={map.reset} className="min-w-[62px]">{Math.round(map.zoom * 100)}%</button>
        <button type="button" aria-label="확대" onClick={map.zoomIn}>+</button>
        <button type="button" onClick={map.fit}>한눈에 보기</button>
      </div>
    </section>
  );
}
