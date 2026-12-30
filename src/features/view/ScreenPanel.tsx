import { Button, iconButtonClass } from '../../components/Button';
import { NamedTag } from './NamedTag';
import { NameForm } from './NameForm';
import { ScreenApis } from './ScreenApis';
import { ScreenPhoto } from './ScreenPhoto';
import { EnterTag } from './ViewTag';
import type { ScreenSummary } from './viewApi';
import { enterState, screenNotice } from './viewText';

interface Props {
  runId: number;
  screen: ScreenSummary;
  roleId: number;
  width: string;
  isNaming: boolean;
  onNaming: (isNaming: boolean) => void;
  onClose: () => void;
}

/** 지도에서 고른 화면의 상세 (4.3.1). 주소, API 수, 진입 여부, 사진, API 표 순서 */
export function ScreenPanel({ runId, screen, roleId, width, isNaming, onNaming, onClose }: Props) {
  const state = enterState(screen, roleId);
  const notice = screenNotice(screen, roleId);

  return (
    <section aria-label="화면 상세" style={{ width }} className="flex shrink-0 flex-col gap-3.5 overflow-auto *:shrink-0 bg-surface px-5 pt-4 pb-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0">
          {screen.name && (
            <p className="flex flex-wrap items-center gap-2">
              <strong className="text-lg break-all">{screen.name}</strong>
              <NamedTag />
            </p>
          )}
          <h3 className="font-mono text-lg font-bold break-all">{screen.routeTemplate}</h3>
          <p className="text-note text-muted">이 화면이 부르는 API {screen.endpointTotal}개</p>
        </div>
        <span className="shrink-0 pt-0.5"><EnterTag state={state} /></span>
        <div className="ml-auto flex shrink-0 gap-2">
          {!isNaming && <Button variant="secondary" onClick={() => onNaming(true)}>{screen.name ? '이름 바꾸기' : '이름 붙이기'}</Button>}
          <button type="button" aria-label="닫기" onClick={onClose} className={`${iconButtonClass} text-lg`}>×</button>
        </div>
      </div>

      {isNaming && <NameForm runId={runId} screen={screen} onClose={() => onNaming(false)} />}

      {notice && <p className="rounded-md bg-warning-soft px-3 py-2.5 text-note text-warning inset-ring inset-ring-warning-line">{notice}</p>}

      {/* TODO: 사진을 누르면 크게 보기 (T52) */}
      <ScreenPhoto screen={screen} roleId={roleId} isDenied={state === 'denied'} size="detail" />
      <ScreenApis runId={runId} screen={screen} roleId={roleId} />
    </section>
  );
}
