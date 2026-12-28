import { layoutScreens } from './layoutScreens';
import { CARD_HEIGHT, CARD_WIDTH, MissingCard, ScreenCard } from './ScreenCard';
import { DeniedTag } from './ViewTag';
import type { ScreenSummary } from './viewApi';

const GAP_X = 220;
const GAP_Y = 194;
const LEFT = 20;
const TOP = 42;

interface Props {
  screens: ScreenSummary[];
  roleId: number;
  selectedId: number | null;
  onSelect: (screenId: number) => void;
}

/** 화면 이동 지도 (4.1). 세그먼트 수로 열을 나눔 */
export function ScreenMap({ screens, roleId, selectedId, onSelect }: Props) {
  const placed = layoutScreens(screens);
  const byId = new Map(screens.map((s) => [s.screenId, s]));
  const leftOf = (column: number) => LEFT + (column - 1) * GAP_X;

  const columns = Array.from({ length: Math.max(...placed.map((p) => p.column)) }, (_, i) => i + 1);
  const size = {
    width: leftOf(columns.length) + CARD_WIDTH + LEFT,
    height: TOP + Math.max(...placed.map((p) => p.row)) * GAP_Y + CARD_HEIGHT + LEFT,
  };

  return (
    <section aria-label="화면 이동 지도" className="relative flex min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-b border-line bg-surface px-5 py-2.5 text-xs">
        <h2 className="text-sm font-bold">화면 이동 지도</h2>
        <span className="flex items-center gap-1.5"><DeniedTag />들어갈 수 없는 화면</span>
      </div>

      <div className="min-h-0 flex-1 overflow-auto bg-canvas bg-[radial-gradient(var(--color-line)_1px,transparent_1.2px)] bg-size-[18px_18px]">
        <div className="relative" style={size}>
          {columns.map((n) => (
            <p key={n} className="absolute top-3 text-note" style={{ left: leftOf(n), width: CARD_WIDTH }}>
              <strong>세그먼트 {n === 1 ? '0~1' : n}개</strong>{' '}
              <span className="text-muted">화면 {placed.filter((p) => p.column === n && p.screenId !== null).length}개</span>
            </p>
          ))}
          {placed.map((p) => {
            const screen = p.screenId === null ? undefined : byId.get(p.screenId);
            return (
              <div key={p.routeTemplate} className="absolute" style={{ left: leftOf(p.column), top: TOP + p.row * GAP_Y, width: CARD_WIDTH }}>
                {screen ? (
                  <ScreenCard screen={screen} roleId={roleId} selected={screen.screenId === selectedId} onSelect={() => onSelect(screen.screenId)} />
                ) : (
                  <MissingCard routeTemplate={p.routeTemplate} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
