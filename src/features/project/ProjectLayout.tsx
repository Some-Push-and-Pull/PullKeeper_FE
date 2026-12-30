import { Link, NavLink, Outlet, useMatch, useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Soon } from '../../components/Badge';
import { buttonClass, iconButtonClass } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Failed, Loading } from '../../components/States';
import { Breadcrumb } from '../../layout/Breadcrumb';
import { useProject } from './projectApi';
import { StartLink } from './StartLink';

const SOON = ['수동 진단', '자동 진단', '증적 관리', '보고서 생성'];

/** 프로젝트 안 화면의 틀. 대시보드와 설정에서는 작업 탭을 보이지 않는다 (C.8) */
export function ProjectLayout() {
  const { projectId = '' } = useParams();
  const project = useProject(projectId);
  const onDashboard = useMatch('/projects/:projectId');
  const onSettings = useMatch('/projects/:projectId/settings');

  if (project.isPending) return <main className="p-6"><Loading /></main>;
  if (project.isError && !project.data) {
    // 숫자가 아닌 주소는 400으로 온다. 사용자에게는 똑같이 없는 프로젝트다
    const e = project.error;
    const error = e instanceof ApiError && e.status === 400 ? new ApiError(404, e.code, e.message) : e;
    return <main className="p-6"><Failed message="프로젝트를 불러오지 못했습니다." error={error} onRetry={() => project.refetch()} /></main>;
  }

  const { name, targetBaseUrl, currentCrawlRunId } = project.data;

  return (
    <>
      <Breadcrumb current={name} />
      <header className="border-b border-line bg-surface">
        <div className={`flex items-center gap-3 px-6 pt-3.5 ${onDashboard ? 'pb-3.5' : 'pb-2'}`}>
          <h1 className="min-w-0 truncate text-xl font-semibold" title={name}>
            <Link to={`/projects/${projectId}`}>{name}</Link>
          </h1>
          <Link
            to={`/projects/${projectId}/settings`}
            aria-label="프로젝트 설정"
            title="프로젝트 설정"
            aria-current={onSettings ? 'page' : undefined}
            className={`${iconButtonClass} aria-[current]:bg-brand-soft aria-[current]:text-brand`}
          >
            <Icon name="gear" />
          </Link>
          <span className="min-w-0 truncate font-mono text-note text-muted" title={targetBaseUrl}>{targetBaseUrl}</span>
          {onDashboard ? (
            <StartLink project={project.data} className="ml-auto" />
          ) : (
            <Link to={`/projects/${projectId}`} className={`${buttonClass('secondary')} ml-auto`}>프로젝트 대시보드</Link>
          )}
        </div>
        {!onDashboard && !onSettings && (
          <nav aria-label="작업" className="flex gap-1 overflow-x-auto px-3 whitespace-nowrap">
            <Tab to="crawl" label="구조 파악" />
            {currentCrawlRunId ? <Tab to="map" label="API 시각화" /> : <Tab label="API 시각화" note="구조 파악 후 열림" />}
            {SOON.map((label) => <Tab key={label} label={label} note="준비 중" />)}
          </nav>
        )}
      </header>
      <main className="p-6">
        <Outlet />
      </main>
    </>
  );
}

/** 작업 탭. to가 없으면 누를 수 없고 옆에 이유(note)를 적음 */
function Tab({ to, label, note }: { to?: string; label: string; note?: string }) {
  const tab = 'flex h-9 items-center gap-1.5 border-b-3 px-3.5';
  if (!to) {
    return <span className={`${tab} border-transparent font-medium text-muted`}>{label} <Soon>{note}</Soon></span>;
  }
  return (
    <NavLink to={to} className={({ isActive }) => `${tab} ${isActive ? 'border-brand font-bold text-brand' : 'border-transparent font-medium hover:text-brand'}`}>
      {label}
    </NavLink>
  );
}
