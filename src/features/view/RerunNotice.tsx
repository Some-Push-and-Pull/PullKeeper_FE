import { useState, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import { isActive, useCrawlRun, useCrawlRuns, type CrawlRun } from '../crawl/crawlApi';
import type { Project } from '../project/projectApi';
import { changesOf, diffText, isMissing, progressText } from './rerunText';
import { useRunDiff, type RunDiff } from './viewApi';

/** 지도와 목록 위쪽의 다시 탐색 안내 (4.5.2). 도는 중, 실패, 끝난 뒤 달라진 것을 알림 */
export function RerunNotice({ project }: { project: Project }) {
  const { data: runs } = useCrawlRuns(project.projectId);
  const latest = runs?.[0];
  // key: 새로 실행하면 앞 실행의 안내를 닫은 것과 펼친 목록이 남지 않게 함
  return latest && <Notice key={latest.crawlRunId} project={project} run={latest} isCurrent={latest.crawlRunId === project.currentCrawlRunId} />;
}

function Notice({ project, run, isCurrent }: { project: Project; run: CrawlRun; isCurrent: boolean }) {
  // 끝날 때까지 3초마다 확인하고, 끝나면 프로젝트의 currentCrawlRunId를 다시 받아 지도와 목록이 새 결과로 바뀜
  const detail = useCrawlRun(run, isCurrent);
  const { isClosed, close } = useClosed(project.projectId, run.crawlRunId);
  const { status, errorMessage } = detail.data ?? run;

  if (isActive(status)) {
    return (
      <Band>
        <p role="status" className="truncate">
          {detail.isError ? '진행 상황을 받지 못하고 있습니다. 계속 다시 시도합니다.' : progressText({ status, queuePosition: detail.data?.queuePosition })}
        </p>
      </Band>
    );
  }
  if (isClosed) return null;
  if (status === 'FAILED') {
    const reason = errorMessage ?? '남은 이유가 없습니다.';
    return (
      <Band danger onClose={close}>
        <p role="alert" className="truncate" title={reason}>
          <strong className="font-semibold">다시 탐색하지 못했습니다. 이전 결과를 보여 줍니다.</strong> {reason}
        </p>
      </Band>
    );
  }
  // 새 결과로 바뀐 뒤에만 비교를 안내함
  return isCurrent && <DiffNotice runId={run.crawlRunId} onClose={close} />;
}

function DiffNotice({ runId, onClose }: { runId: number; onClose: () => void }) {
  const diff = useRunDiff(runId);
  const [isOpen, setIsOpen] = useState(false);

  if (diff.isError && !isMissing(diff.error)) {
    return (
      <Band danger onClose={onClose}>
        <p role="alert">이전 결과와 달라진 것을 불러오지 못했습니다.</p>
        <Button variant="secondary" onClick={() => diff.refetch()}>다시 시도</Button>
      </Band>
    );
  }
  const text = diff.data && diffText(diff.data);
  if (!text) return null;

  const changes = diff.data.isTargetChanged ? [] : changesOf(diff.data);
  return (
    <Band onClose={onClose}>
      <strong role="status" className="shrink-0 font-semibold">{text}</strong>
      {changes.map(({ label, short, items }) => (
        <span key={label} className="min-w-0 truncate" title={items[0]}>
          {short} <span className="font-mono">{items[0]}</span>{items.length > 1 && ` 외 ${items.length - 1}개`}
        </span>
      ))}
      {(changes.length > 2 || changes.some((c) => c.items.length > 1)) && (
        <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="h-9 shrink-0 font-semibold underline underline-offset-2">
          {isOpen ? '접기' : '모두 보기'}
        </button>
      )}
      {isOpen && <Changes diff={diff.data} />}
    </Band>
  );
}

/** 달라진 것을 모두 적은 목록. 지도의 높이가 바뀌지 않게 지도 위에 겹쳐서 보여 줌 */
function Changes({ diff }: { diff: RunDiff }) {
  return (
    <div className="absolute inset-x-0 top-full z-20 max-h-80 space-y-3 overflow-y-auto border-b border-line bg-surface px-6 py-4 text-ink shadow-md">
      {changesOf(diff).map(({ label, items }) => (
        <section key={label}>
          <h3 className="font-semibold">{label} {items.length}개</h3>
          <ul className="mt-1 font-mono break-all">
            {/* 호스트만 다른 API는 글자가 같을 수 있어 순서로 구분함 */}
            {items.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** 안내 한 줄. 높이 48px은 MapPage의 --notice로 지도와 목록의 높이 계산에 쓰임 */
function Band({ danger, onClose, children }: { danger?: boolean; onClose?: () => void; children: ReactNode }) {
  return (
    <div
      data-notice
      className={`relative -mx-6 -mt-6 mb-6 flex h-12 items-center gap-[18px] border-b border-line px-6 text-note ${danger ? 'bg-danger-soft text-danger' : 'bg-info-soft text-info'}`}
    >
      {children}
      {onClose && (
        <button type="button" aria-label="안내 닫기" onClick={onClose} className="ml-auto size-9 shrink-0 text-lg text-ink">×</button>
      )}
    </div>
  );
}

/** ×로 닫은 안내. 새로 고침해도 닫혀 있고, 다시 탐색하면 새 안내가 보임 */
function useClosed(projectId: number, runId: number) {
  const key = `pk-notice-closed-${projectId}`;
  const [isClosed, setIsClosed] = useState(() => localStorage.getItem(key) === String(runId));
  const close = () => {
    localStorage.setItem(key, String(runId));
    setIsClosed(true);
  };
  return { isClosed, close };
}
