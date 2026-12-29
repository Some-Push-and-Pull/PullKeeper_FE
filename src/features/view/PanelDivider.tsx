import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

/** 상세의 처음 너비와 가장 좁은 너비, 지도의 가장 좁은 너비(경계선 9px 포함) */
export const PANEL_WIDTH = 760;
const PANEL_MIN = 480;
const MAP_MIN = 289;

/** 창이 좁아져도 지도와 상세가 모두 보이게 줄인 너비 */
export const panelWidth = (width: number) => `max(${PANEL_MIN}px, min(${width}px, 100% - ${MAP_MIN}px))`;

/** 지도와 상세 사이의 경계선 (4.3.1). 끌거나 좌우 방향키로 너비를 바꾸고, 두 번 누르면 처음 너비로 돌아감 */
export function PanelDivider({ width, onChange }: { width: number; onChange: (width: number) => void }) {
  const drag = useRef<{ x: number; width: number } | null>(null);
  const change = (bar: HTMLElement, next: number) =>
    onChange(Math.round(Math.max(PANEL_MIN, Math.min(bar.parentElement!.clientWidth - MAP_MIN, next))));
  /** 창이 좁아 줄어든 상태에서도 보이는 너비부터 바뀌게 함 */
  const shown = (bar: HTMLElement) => (bar.nextElementSibling as HTMLElement).offsetWidth;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, width: shown(e.currentTarget) };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current) change(e.currentTarget, drag.current.width + drag.current.x - e.clientX);
  };
  const stop = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: 20, ArrowRight: -20 }[e.key];
    if (!step) return;
    e.preventDefault();
    change(e.currentTarget, shown(e.currentTarget) + step);
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="지도와 상세 너비 조절"
      aria-valuenow={width}
      aria-valuemin={PANEL_MIN}
      title="끌어서 너비 조절. 두 번 누르면 처음 너비로 돌아갑니다."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stop}
      onPointerCancel={stop}
      onDoubleClick={() => onChange(PANEL_WIDTH)}
      onKeyDown={onKeyDown}
      className="relative flex w-[9px] shrink-0 cursor-col-resize touch-none items-center justify-center bg-surface select-none before:absolute before:inset-y-0 before:left-1 before:w-px before:bg-line"
    >
      <span className="relative h-9 w-[3px] rounded bg-line-strong" />
    </div>
  );
}
