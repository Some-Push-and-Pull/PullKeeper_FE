import { Link } from 'react-router-dom';
import { Button, buttonClass } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useRoles, type RunMode } from '../project/projectApi';
import { RunBadge } from '../project/RunBadge';
import { isActive, useCrawlRun, type CrawlRun, type CrawlRunDetail, type Phase } from './crawlApi';
import { PHASES, runTime } from './runText';

/** 가장 최근 실행의 진행 상황 (2.4.3). run은 실행 기록의 맨 위 줄 */
export function RunProgress({ projectId, run, isCurrent, onRestart }: { projectId: number; run: CrawlRun; isCurrent: boolean; onRestart: () => void }) {
  const detail = useCrawlRun(run);
  // 자세한 내용을 받기 전에는 실행 기록에 있는 값으로 먼저 그림
  const { status, errorMessage } = detail.data ?? run;
  const progress = detail.data?.progress;
  const blockedHosts = detail.data?.blockedHosts ?? [];

  return (
    <section aria-label="진행 상황" className="space-y-5 rounded-lg border border-line bg-surface px-6 py-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">{run.crawlRunId}번 실행</h2>
        <span role="status"><RunBadge status={status} /></span>
        <span className="text-note text-muted">{runTime(detail.data ?? run, progress?.elapsedSec)}</span>
      </div>

      {status === 'QUEUED' && <p>차례가 되면 자동으로 시작합니다.</p>}
      {status === 'RUNNING' && detail.data && (progress ? (
        <>
          <Phases phase={progress.phase} mode={run.mode} />
          <Roles projectId={projectId} roles={progress.roles} />
        </>
      ) : (
        <p>엔진을 준비하고 있습니다.</p>
      ))}
      {status === 'DONE' && (
        <div className="flex flex-wrap items-center gap-x-14 gap-y-4">
          <dl className="contents">
            <Total label="찾은 화면" value={run.screenTotal} unit="개" />
            <Total label="찾은 API" value={run.endpointTotal} unit="개" />
            <Total label="범위 밖이라 막은 요청" value={detail.data && blockedHosts.reduce((sum, b) => sum + b.count, 0)} unit="번" />
          </dl>
          {isCurrent && <Link to="../map" className={`${buttonClass()} ml-auto`}>화면 지도 보기</Link>}
        </div>
      )}
      {status === 'FAILED' && (
        <>
          <div role="alert" className="flex gap-2.5 rounded-md bg-danger-soft px-3.5 py-3 inset-ring inset-ring-danger-line">
            <Icon name="warning" className="mt-0.5 text-danger" />
            <div className="min-w-0">
              <p className="font-semibold break-all text-danger">{errorMessage ?? '남은 이유가 없습니다.'}</p>
              <p>원인을 확인한 뒤 다시 시작하세요. 이전에 완료한 결과가 있으면 그대로 남아 있습니다.</p>
            </div>
          </div>
          <Button onClick={onRestart}>구조 파악 다시 하기</Button>
        </>
      )}

      {blockedHosts.length > 0 && (
        <div className="space-y-1.5 border-t border-line pt-3.5 text-note">
          <h3 className="font-semibold">막은 주소</h3>
          <ul className="flex max-h-28 flex-wrap gap-x-4 gap-y-1 overflow-y-auto">
            {blockedHosts.map((b) => <li key={b.host} className="break-all">{b.host} {b.count}번</li>)}
          </ul>
        </div>
      )}
      {detail.isError && (
        <p className="flex items-center gap-3 text-note text-danger">
          {isActive(status) ? '진행 상황을 받지 못하고 있습니다. 계속 다시 시도합니다.' : '자세한 내용을 불러오지 못했습니다.'}
          {!isActive(status) && <Button variant="secondary" onClick={() => detail.refetch()}>다시 시도</Button>}
        </p>
      )}
    </section>
  );
}

const DOT = 'flex size-[26px] shrink-0 items-center justify-center rounded-full text-xs font-semibold';

/** 진행 단계 8개. 안전 모드에서 실행하지 않는 단계는 완료로 보이지 않게 "건너뜀"을 적음 */
function Phases({ phase, mode }: { phase: Phase; mode: RunMode }) {
  const now = PHASES.findIndex((p) => p.phase === phase);
  return (
    <ol aria-label="진행 단계" className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2 pt-1 pl-1 text-note">
      {PHASES.map(({ phase: key, label, fullOnly }, i) => {
        const skipped = !!fullOnly && mode === 'SAFE';
        const done = i < now && !skipped;
        const current = i === now;
        return (
          <li key={key} aria-current={current ? 'step' : undefined} className={current ? 'font-bold text-brand' : done ? '' : 'text-muted'}>
            <span aria-hidden className="mb-2 flex items-center gap-2">
              <span className={`${DOT} ${done ? 'bg-success-soft text-success' : current ? 'bg-brand text-on-brand ring-4 ring-brand-soft' : 'border-[1.5px] border-line-strong'}`}>
                {done ? <Icon name="check" size={15} stroke={2.6} /> : i + 1}
              </span>
              <span className={`h-0.5 flex-1 rounded-[1px] ${i === PHASES.length - 1 ? '' : i < now ? 'bg-success-line' : 'bg-line'}`} />
            </span>
            {label}
            {done && <span className="sr-only"> 완료</span>}
            {skipped && <span className="block text-xs">안전 모드라 건너뜀</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Roles({ projectId, roles }: { projectId: number; roles: NonNullable<CrawlRunDetail['progress']>['roles'] }) {
  const names = useRoles(String(projectId));
  return (
    <ul aria-label="역할별 진행" className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
      {roles.map((r) => (
        <li key={r.roleId} className="space-y-2 rounded-lg bg-soft px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <strong className="min-w-0 truncate font-semibold">{names.data?.find((n) => n.roleId === r.roleId)?.displayName ?? `역할 ${r.roleId}`}</strong>
            <RunBadge status={r.state === 'WAITING' ? 'QUEUED' : r.state} />
          </div>
          <p className="text-note text-muted">방문한 화면 {r.screenCount}개</p>
        </li>
      ))}
    </ul>
  );
}

function Total({ label, value, unit }: { label: string; value?: number | null; unit: string }) {
  return (
    <div>
      <dt className="text-note text-muted">{label}</dt>
      <dd className="min-h-[31px] text-xl leading-[31px] font-semibold">{value != null && `${value}${unit}`}</dd>
    </div>
  );
}
