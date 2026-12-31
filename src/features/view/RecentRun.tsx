import { useState } from 'react';
import { Button } from '../../components/Button';
import { SidebarSlot } from '../../layout/SidebarSlot';
import { isActive, useCrawlRuns } from '../crawl/crawlApi';
import { StartDialog } from '../crawl/StartDialog';
import { MODE_LABEL, type Project } from '../project/projectApi';
import { RUN_LABEL } from '../project/RunBadge';

/** 사이드바의 최근 실행과 "다시 탐색" 버튼 (4.5.2). 상태는 RerunNotice가 3초마다 확인해 새로 고침 */
export function RecentRun({ project }: { project: Project }) {
  const runs = useCrawlRuns(project.projectId);
  const [asking, setAsking] = useState(false);
  const latest = runs.data?.[0];
  const active = !!latest && isActive(latest.status);

  return (
    <SidebarSlot name="run">
      <section aria-label="최근 실행" className="mt-3.5 rounded-lg bg-soft p-3 text-note text-muted">
        <p className="text-xs">최근 실행</p>
        <p role="status" className="min-h-5 font-semibold text-ink">
          {latest ? `${MODE_LABEL[latest.mode]}, ${RUN_LABEL[latest.status]}` : runs.isError && '불러오지 못했습니다.'}
        </p>
        {!latest && runs.isError ? (
          <Button variant="secondary" onClick={() => runs.refetch()} className="mt-2.5 w-full">다시 시도</Button>
        ) : (
          <Button
            variant="secondary"
            disabled={!latest || active}
            onClick={() => setAsking(true)}
            className="mt-2.5 w-full disabled:border-line! disabled:bg-transparent!"
          >
            {active ? '탐색 중' : '다시 탐색'}
          </Button>
        )}
      </section>
      {asking && <StartDialog again project={project} onClose={() => setAsking(false)} />}
    </SidebarSlot>
  );
}
