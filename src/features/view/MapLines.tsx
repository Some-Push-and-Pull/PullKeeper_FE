import { CARD_WIDTH } from './ScreenCard';
import { linePath, type Point, type ScreenLine } from './screenLines';

interface Props {
  lines: (ScreenLine & { isBlocked: boolean })[];
  /** 화면 번호마다 카드의 왼쪽 위 자리 */
  points: Map<number, Point>;
  /** 고른 화면과 이어진 선. 카드 위에 진하게 그림 */
  strong?: boolean;
}

/** 선은 높이의 가운데에 붙으므로, 카드 전체 대신 사진 아래까지의 높이를 넣어 사진 가운데에 맞춤 */
const CARD = { width: CARD_WIDTH, height: 120 };

/** 화면 이동 선 (4.1.3). 카드의 버튼을 가리지 않게 마우스를 받지 않음 */
export function MapLines({ lines, points, strong = false }: Props) {
  const arrow = strong ? 'map-arrow-strong' : 'map-arrow';
  const arrowSize = strong ? 10 : 7;

  return (
    <svg aria-hidden data-lines={strong ? 'strong' : 'base'} className={`pointer-events-none absolute inset-0 size-full overflow-visible ${strong ? 'text-brand' : 'text-line-strong'}`}>
      <marker id={arrow} viewBox="0 0 8 8" refX="7" refY="4" markerWidth={arrowSize} markerHeight={arrowSize} markerUnits="userSpaceOnUse" orient="auto-start-reverse">
        <path d="M0 0L8 4L0 8z" fill="currentColor" />
      </marker>
      {lines.map((line) => (
        <path
          key={`${line.from}-${line.to}`}
          d={linePath(points.get(line.from)!, points.get(line.to)!, CARD, line.isTwoWay)}
          fill="none"
          stroke="currentColor"
          strokeWidth={strong ? 2.5 : 1.3}
          strokeDasharray={line.isBlocked ? '5 4' : undefined}
          markerStart={line.isTwoWay ? `url(#${arrow})` : undefined}
          markerEnd={`url(#${arrow})`}
        />
      ))}
    </svg>
  );
}