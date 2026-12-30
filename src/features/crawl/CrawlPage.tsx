import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { Empty, Failed, Loading } from '../../components/States';
import { MODE_LABEL, useProject, useRoles, type Project } from '../project/projectApi';
import { useCrawlRuns, type CrawlRun } from './crawlApi';
import { RunProgress } from './RunProgress';
import { RunTable } from './RunTable';
import { StartDialog } from './StartDialog';

/** 구조 파악 탭 (2.4). 프로젝트를 불러오는 중과 오류는 ProjectLayout이 먼저 처리함 */
export function CrawlPage() {
  const { projectId = '' } = useParams();
  const { data: project } = useProject(projectId);
  // 다른 프로젝트로 옮기면 열어 둔 확인창이 남지 않게 새로 그림
  return project && <Crawl key={project.projectId} project={project} />;
}

function Crawl({ project }: { project: Project }) {
  const runs = useCrawlRuns(project.projectId);
  const roles = useRoles(String(project.projectId));
  const [confirming, setConfirming] = useState(false);
  const latest = runs.data?.[0];

  return (
    <div className="space-y-5">
      <section aria-label="진단 대상" className="flex flex-wrap items-center gap-x-10 gap-y-4 rounded-lg border border-line bg-surface px-6 py-5">
        <dl className="contents">
          <Fact label="대상 URL">{project.targetBaseUrl}</Fact>
          <Fact label="실행 모드">{MODE_LABEL[project.defaultRunMode]}</Fact>
          <Fact label="역할">{roles.data?.map((r) => r.displayName).join(', ') ?? (roles.isError && '불러오지 못했습니다.')}</Fact>
        </dl>
        {/* 실패하면 아래 진행 상황에 같은 버튼이 나옴 */}
        {latest?.status !== 'FAILED' && <StartButton latest={latest} loading={runs.isPending} onClick={() => setConfirming(true)} />}
      </section>
      {latest && (
        <RunProgress
          key={latest.crawlRunId}
          projectId={project.projectId}
          run={latest}
          isCurrent={latest.crawlRunId === project.currentCrawlRunId}
          onRestart={() => setConfirming(true)}
        />
      )}
      {runs.isPending ? (
        <Loading />
      ) : !runs.data ? (
        <Failed message="실행 기록을 불러오지 못했습니다." error={runs.error} onRetry={() => runs.refetch()} />
      ) : (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <h2 className="border-b border-line px-6 py-4 text-base leading-6 font-semibold">실행 기록</h2>
          {runs.data.length ? (
            <RunTable runs={runs.data} currentRunId={project.currentCrawlRunId} />
          ) : (
            <Empty inset icon="scan" title="아직 실행한 기록이 없습니다." note="구조 파악이 끝나면 API 시각화 탭이 열립니다" />
          )}
        </section>
      )}
      {confirming && <StartDialog project={project} onClose={() => setConfirming(false)} />}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-note text-muted">{label}</dt>
      <dd className="mt-0.5 min-h-[22px] font-medium break-all">{children}</dd>
    </div>
  );
}

/** 누르면 확인창만 띄움. 한 프로젝트에서 동시에 하나만 돌 수 있어 대기나 진행 중에는 막음 */
function StartButton({ latest, loading, onClick }: { latest?: CrawlRun; loading: boolean; onClick: () => void }) {
  const active = latest?.status === 'QUEUED' ? '대기 중' : latest?.status === 'RUNNING' ? '구조 파악 중' : null;
  return (
    <Button variant={latest ? 'secondary' : 'primary'} disabled={loading || !!active} onClick={onClick} className="ml-auto">
      {active ?? (latest ? '구조 파악 다시 하기' : '구조 파악 시작')}
    </Button>
  );
}
