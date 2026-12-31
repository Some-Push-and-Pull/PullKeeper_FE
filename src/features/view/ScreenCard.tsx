import { Icon } from '../../components/Icon';
import { NamedTag } from './NamedTag';
import { ScreenPhoto } from './ScreenPhoto';
import { EnterTag, LockIcon } from './ViewTag';
import type { ScreenSummary } from './viewApi';
import { apiCountText, enterState } from './viewText';

export const CARD_WIDTH = 186;
export const CARD_HEIGHT = 188;

// 이름을 붙이거나 주소가 길어도 카드의 높이는 같음
const BOX = 'flex h-[188px] w-full flex-col gap-[5px] rounded-lg p-1.5 text-left';
/** 이름과 주소의 자리. 이름이 없으면 주소를 두 줄까지 표시 */
const TEXT = 'flex h-[38px] w-full shrink-0 flex-col justify-between';
const PATH = 'font-mono text-xs leading-[1.3] font-semibold break-all';
/** 카드 오른쪽 위의 버튼 */
const TOOL = 'flex size-7 items-center justify-center rounded-md bg-surface hover:bg-soft';

interface Props {
  screen: ScreenSummary;
  roleId: number;
  selected: boolean;
  onSelect: () => void;
  /** 이 화면을 고르고 상세에서 이름 입력칸을 엶 */
  onRename: () => void;
  /** 사진을 크게 엶 (4.3.2) */
  onExpand: () => void;
}

/** 지도의 화면 하나 (4.1.1). 사진, 붙인 이름, 주소, API 수, 진입 여부를 표시 */
export function ScreenCard({ screen, roleId, selected, onSelect, onRename, onExpand }: Props) {
  const state = enterState(screen, roleId);
  // 고른 카드는 테두리가 1px 두꺼워 안쪽 여백을 그만큼 줄임
  const border = selected ? 'border-2 border-brand p-[5px] ring-4 ring-brand-soft' : 'border border-line';

  return (
    <>
      <button type="button" aria-pressed={selected} onClick={onSelect} className={`${BOX} ${border} ${state === 'denied' ? 'bg-canvas' : 'bg-surface'}`}>
        <ScreenPhoto screen={screen} roleId={roleId} isDenied={state === 'denied'} />
        <span className={TEXT}>
          {screen.name && (
            <span className="flex w-full items-center gap-1">
              <strong title={screen.name} className="min-w-0 flex-1 truncate text-note">{screen.name}</strong>
              <NamedTag />
            </span>
          )}
          <span title={screen.routeTemplate} className={`${PATH} ${screen.name ? 'truncate' : 'line-clamp-2'}`}>{screen.routeTemplate}</span>
        </span>
        <span className="flex min-h-[18px] w-full items-center justify-between gap-1 text-xs">
          <span className="whitespace-nowrap">{apiCountText(screen, roleId)}</span>
          {state === 'denied' && <LockIcon size={14} label="접근 불가" />}
          {state === 'check' && <EnterTag state={state} />}
        </span>
      </button>
      <div className="absolute top-2.5 right-[7px] flex gap-1">
        <button type="button" aria-label={`${screen.routeTemplate} 이름 붙이기`} title="이름 붙이기" onClick={onRename} className={TOOL}>
          <Icon name="pencil" size={16} />
        </button>
        <button type="button" aria-label={`${screen.routeTemplate} 크게 보기`} title="크게 보기" onClick={onExpand} className={TOOL}>
          <Icon name="expand" size={16} />
        </button>
      </div>
    </>
  );
}

/** 수집되지 않은 부모 화면의 자리. 누를 수 없음 */
export function MissingCard({ routeTemplate }: { routeTemplate: string }) {
  return (
    <div className={`${BOX} border border-dashed border-line bg-surface`}>
      <span className="h-[108px] w-full shrink-0 rounded-md border border-line bg-soft" />
      <span className={TEXT}>
        <span title={routeTemplate} className={`${PATH} line-clamp-2`}>{routeTemplate}</span>
      </span>
      <span className="flex min-h-[18px] w-full items-center justify-end text-xs"><EnterTag state="check" /></span>
    </div>
  );
}
