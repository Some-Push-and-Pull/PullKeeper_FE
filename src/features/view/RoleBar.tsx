import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { inputClass } from '../../components/Field';
import { useRole } from './useRole';
import { useViewParams } from './useViewParams';
import { useScreens, useSummary, type RunSummary } from './viewApi';
import { roleCountText, summaryText } from './viewText';

/** 상단 요약과 역할로 보기 (4.2.1). 역할은 여기서만 바꿈 */
export function RoleBar({ runId }: { runId: number }) {
  const summary = useSummary(runId);

  return (
    // 높이 60px은 MapView와 ApiList의 높이 계산에도 쓰임
    <div className="-mx-6 -mt-6 mb-6 flex h-[60px] items-center gap-3 border-b border-line bg-surface px-5 text-note">
      <h2 className="shrink-0 text-base font-bold">API 시각화</h2>
      {summary.isPending ? (
        <div role="status" aria-label="역할을 불러오는 중" className="ml-auto flex animate-pulse gap-1.5 motion-reduce:animate-none">
          {[1, 2, 3].map((n) => <span key={n} className="h-8 w-20 rounded-md bg-soft" />)}
        </div>
      ) : summary.isError ? (
        <div role="alert" className="ml-auto flex items-center gap-3">
          <span className="text-danger">역할 정보를 불러오지 못했습니다.</span>
          <Button variant="secondary" onClick={() => summary.refetch()}>다시 시도</Button>
        </div>
      ) : (
        <Roles runId={runId} summary={summary.data} />
      )}
    </div>
  );
}

function Roles({ runId, summary }: { runId: number; summary: RunSummary }) {
  const { change } = useViewParams();
  const roleId = useRole(runId, summary.roles);
  const { box, list, isOver } = useOverflow();
  const picked = summary.roles.find((r) => r.roleId === roleId);
  const { data: screens = [] } = useScreens(runId);
  const text = picked && summaryText(summary, picked, screens.filter((s) => s.name).length);

  return (
    <>
      {text && <p className="max-w-[45%] shrink-0 truncate" title={text}>{text}</p>}
      <div ref={box} className="relative min-w-0 flex-1 overflow-hidden">
        {/* 목록으로 바뀐 뒤에도 너비를 재야 해서 지우지 않고 감춤 */}
        <div ref={list} className={`ml-auto flex w-max items-center gap-3 ${isOver ? 'invisible' : ''}`}>
          <strong>역할로 보기</strong>
          <div role="group" aria-label="역할로 보기" className="flex rounded-md bg-canvas p-0.5">
            {summary.roles.map((r) => (
              <button
                key={r.roleId}
                type="button"
                aria-pressed={r.roleId === roleId}
                title={`${r.displayName}, 호출 가능한 API ${roleCountText(r)}`}
                onClick={() => change({ role: r.roleId })}
                className={`flex h-8 items-center gap-1.5 rounded-md px-3 -outline-offset-2 ${r.roleId === roleId ? 'bg-brand text-on-brand' : 'hover:bg-line'}`}
              >
                <span className="max-w-40 truncate">{r.displayName}</span>
                <strong className={r.loginFailed && r.roleId !== roleId ? 'text-warning' : ''}>{roleCountText(r)}</strong>
              </button>
            ))}
          </div>
        </div>
        {isOver && (
          <label className="absolute inset-0 flex items-center justify-end gap-3">
            <strong className="shrink-0">역할로 보기</strong>
            <select value={roleId} onChange={(e) => change({ role: e.target.value })} className={`${inputClass()} h-8 max-w-64 py-0!`}>
              {summary.roles.map((r) => <option key={r.roleId} value={r.roleId}>{r.displayName} ({roleCountText(r)})</option>)}
            </select>
          </label>
        )}
      </div>
    </>
  );
}

/** 버튼이 한 줄에 다 들어가지 않는지 */
function useOverflow() {
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [isOver, setIsOver] = useState(false);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => setIsOver(list.current!.offsetWidth > box.current!.clientWidth));
    observer.observe(box.current!);
    observer.observe(list.current!);
    return () => observer.disconnect();
  }, []);

  return { box, list, isOver };
}
