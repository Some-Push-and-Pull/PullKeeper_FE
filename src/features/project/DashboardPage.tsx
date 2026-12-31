import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Failed, Loading } from '../../components/States';
import { Table } from '../../components/Table';
import { isActive, useCrawlRun, useCrawlRuns, type CrawlRun } from '../crawl/crawlApi';
import { duration, toMinute } from '../crawl/runText';
import { useSummary, type RunSummary } from '../view/viewApi';
import { roleCountText } from '../view/viewText';
import { stepsOf, type Step } from './dashboardText';
import { MODE_LABEL, useProject, useRoles, type Project, type Role } from './projectApi';
import { StartLink } from './StartLink';

const CARD = 'rounded-lg border border-line bg-surface';
const TITLE = 'text-base leading-6 font-semibold';

/** 프로젝트 대시보드 (2.1.6). 프로젝트를 불러오는 중과 오류는 ProjectLayout이 먼저 처리함 */
export function DashboardPage() {
  const { projectId = '' } = useParams();
  const { data: project } = useProject(projectId);
  return project && <Dashboard key={project.projectId} project={project} />;
}

function Dashboard({ project }: { project: Project }) {
  const { projectId, currentCrawlRunId } = project;
  const runs = useCrawlRuns(projectId);
  const roles = useRoles(String(projectId));
  const latest = runs.data?.[0];
  // 완료됐는데 프로젝트가 아직 옛 내용이면 새 결과가 보일 때까지 계속 확인
  const watching = latest && (isActive(latest.status) || (latest.status === 'DONE' && latest.crawlRunId !== currentCrawlRunId));

  return (
    <div className="space-y-5">
      {watching && <RunWatcher key={latest.crawlRunId} run={latest} isCurrent={latest.crawlRunId === currentCrawlRunId} />}
      <Facts project={project} />
      <Part query={runs} message="진행 과정을 불러오지 못했습니다.">
        {() => <Steps steps={stepsOf(latest?.status, !!currentCrawlRunId)} />}
      </Part>
      <div className="flex flex-wrap gap-5">
        <section className={`${CARD} flex min-h-[260px] min-w-0 flex-[1_1_440px] flex-col gap-3 px-6 py-5`}>
          <h2 className={TITLE}>판정 결과</h2>
          {/* TODO: 진단 기능을 만들면 판정 결과 표시 (1/4부터) */}
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <p className="text-muted">아직 진단 결과가 없습니다.</p>
            {runs.data?.length === 0 && <StartLink project={project} />}
          </div>
        </section>
        <div className="min-w-0 flex-[1_1_440px]">
          <Part query={roles} message="계정을 불러오지 못했습니다." rows={6}>
            {(data) => <Accounts roles={data} />}
          </Part>
        </div>
      </div>
      {currentCrawlRunId ? (
        <Stats runId={currentCrawlRunId} runs={runs.data} />
      ) : (
        <section className={`${CARD} space-y-3 px-6 py-5`}>
          <h2 className={TITLE}>구조 파악 통계</h2>
          <p className="py-4 text-center text-muted">구조 파악이 끝나면 여기에 나옵니다.</p>
        </section>
      )}
    </div>
  );
}

/** 끝날 때까지 3초마다 상태를 확인함(CRAWL-003). 끝나면 대시보드의 값도 다시 받음 */
function RunWatcher({ run, isCurrent }: { run: CrawlRun; isCurrent: boolean }) {
  useCrawlRun(run, isCurrent);
  return null;
}

/** 한 부분을 불러오지 못해도 나머지는 보이게 부분마다 로딩과 오류를 따로 표시. 받아 둔 값이 있으면 그대로 둠 */
function Part<T>({ query, message, rows, children }: { query: UseQueryResult<T>; message: string; rows?: number; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) return <Failed message={message} error={query.error} onRetry={() => query.refetch()} />;
  return <Loading rows={rows} />;
}

function Facts({ project }: { project: Project }) {
  const facts = [
    ['대상 URL', project.targetBaseUrl],
    ['실행 모드', MODE_LABEL[project.defaultRunMode]],
    ['제외 범위', project.excludedPaths.join(', ') || '없음'],
    ['만든 날', project.createdAt.slice(0, 10)],
  ];
  return (
    <section aria-label="프로젝트 정보" className={`${CARD} px-6 py-[18px]`}>
      <dl className="flex flex-wrap gap-x-14 gap-y-4">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-note text-muted">{label}</dt>
            <dd className="mt-0.5 max-h-28 overflow-y-auto font-medium break-all">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const DOT = 'flex size-[26px] shrink-0 items-center justify-center rounded-full text-xs font-semibold';

/** 상태마다 동그라미와 이름의 색 */
const LOOK: Record<Step['state'], { dot: string; name: string }> = {
  완료: { dot: 'bg-success-soft text-success', name: 'font-semibold' },
  '볼 수 있음': { dot: 'bg-success-soft text-success', name: 'font-semibold' },
  '진행 중': { dot: 'bg-brand text-on-brand ring-4 ring-brand-soft', name: 'font-semibold text-brand' },
  실패: { dot: 'bg-brand-soft text-danger', name: 'font-semibold text-danger' },
  '시작 전': { dot: 'border-[1.5px] border-line-strong text-muted', name: 'text-muted' },
  '준비 중': { dot: 'border-[1.5px] border-line-strong text-muted', name: 'text-muted' },
};

function Steps({ steps }: { steps: Step[] }) {
  return (
    <section className={`${CARD} space-y-4 px-6 py-5`}>
      <h2 className={TITLE}>진행 과정</h2>
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2 pl-1">
        {steps.map(({ label, state }, i) => {
          const done = state === '완료' || state === '볼 수 있음';
          return (
            <li key={label} aria-current={state === '진행 중' ? 'step' : undefined}>
              <span aria-hidden className="mb-2 flex items-center gap-2">
                <span className={`${DOT} ${LOOK[state].dot}`}>
                  {done ? <Icon name="check" size={15} stroke={2.6} /> : state === '실패' ? <Icon name="warning" size={15} /> : i + 1}
                </span>
                <span className={`h-0.5 flex-1 rounded-[1px] ${i === steps.length - 1 ? '' : done ? 'bg-success-line' : 'bg-line'}`} />
              </span>
              <span className={`block ${LOOK[state].name}`}>{label}</span>
              <span className="block text-note text-muted">{state}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const ACCOUNT_HEAD = [
  { label: '직급', width: '20%' },
  { label: '계정 별칭', width: '22%' },
  { label: '아이디', width: '38%' },
  { label: '일회용', width: '20%' },
];

/** 진단에 쓰는 계정. 계정마다 한 줄. 비밀번호는 서버도 주지 않음 (2.2.2). 역할 번호와 계정 번호가 겹칠 수 있어 key를 구분함 */
function Accounts({ roles }: { roles: Role[] }) {
  return (
    <section className={`${CARD} h-full overflow-hidden`}>
      <h2 className={`${TITLE} border-b border-line px-5 py-4`}>진단에 쓰는 계정</h2>
      <Table head={ACCOUNT_HEAD} minWidth={400} inset>
        {roles.flatMap((r) =>
          r.accounts.length ? (
            r.accounts.map((a) => (
              <tr key={a.accountId}>
                <th scope="row" className="break-all">{r.displayName}</th>
                <td className="break-all">{a.alias}</td>
                <td className="break-all">{a.loginId}</td>
                <td>{a.isDisposable && <span className="rounded bg-warning-chip px-2.5 py-[3px] text-xs font-semibold whitespace-nowrap text-warning">일회용</span>}</td>
              </tr>
            ))
          ) : (
            <tr key={`role-${r.roleId}`}>
              <th scope="row" className="break-all">{r.displayName}</th>
              <td colSpan={3}>계정 없음</td>
            </tr>
          ),
        )}
      </Table>
    </section>
  );
}

/** 마지막으로 성공한 실행의 숫자. API 시각화 탭과 같은 값(VIEW-001)을 씀 */
function Stats({ runId, runs }: { runId: number; runs?: CrawlRun[] }) {
  const summary = useSummary(runId);
  const run = runs?.find((r) => r.crawlRunId === runId);
  const when = run?.startedAt && run.finishedAt ? `, ${toMinute(run.startedAt)}, ${duration(run.startedAt, run.finishedAt)}` : '';

  return (
    <Part query={summary} message="구조 파악 통계를 불러오지 못했습니다." rows={4}>
      {(data) => (
        <section className={`${CARD} space-y-4 px-6 py-5`}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className={TITLE}>구조 파악 통계</h2>
            <span className="text-note text-muted">{runId}번 실행{when}</span>
          </div>
          <div className="flex flex-wrap gap-x-14 gap-y-5">
            <dl className="flex flex-wrap gap-x-14 gap-y-5">
              <Total label="찾은 화면">{data.screenTotal}개</Total>
              <Total label="찾은 API">{data.endpointTotal}개</Total>
              {runs && <Total label="실행 횟수">{runs.length}번</Total>}
            </dl>
            <RoleBars summary={data} />
          </div>
        </section>
      )}
    </Part>
  );
}

function Total({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-note text-muted">{label}</dt>
      <dd className="text-xl leading-[31px] font-semibold">{children}</dd>
    </div>
  );
}

/** 역할별로 쓸 수 있는 API 수. 로그인에 실패한 역할은 0개로 보이지 않게 "확인 필요"로 표시 */
function RoleBars({ summary: { roles, endpointTotal } }: { summary: RunSummary }) {
  return (
    <div className="min-w-0 flex-[1_1_360px] text-note">
      <h3 className="mb-1.5 text-muted">역할별로 쓸 수 있는 API</h3>
      <ul className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2.5 gap-y-1.5">
        {roles.map((r) => {
          const count = roleCountText(r);
          const unknown = count === '확인 필요';
          return (
            <li key={r.roleId} className="contents">
              <span className="max-w-40 min-w-14 truncate" title={r.displayName}>{r.displayName}</span>
              <span aria-hidden className="h-2 overflow-hidden rounded bg-canvas">
                {!unknown && <span className="block h-2 rounded bg-brand" style={{ width: `${(Number(count) / (endpointTotal || 1)) * 100}%` }} />}
              </span>
              <strong className={`min-w-[60px] text-right ${unknown ? 'text-warning' : ''}`}>{unknown ? count : `${count} / ${endpointTotal}`}</strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
