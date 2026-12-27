import { Link, NavLink, Outlet, useMatch, useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { buttonClass } from '../../components/Button';
import { Failed, Loading } from '../../components/States';
import { useProject } from './projectApi';

const SOON = ['수동 진단', '자동 진단', '증적 관리', '보고서 생성'];

/** 프로젝트 안 화면의 틀. 대시보드와 설정에서는 작업 탭을 보이지 않는다 (C.8) */
export function ProjectLayout() {
  const { projectId = '' } = useParams();
  const project = useProject(projectId);
  const onDashboard = useMatch('/projects/:projectId');
  const onSettings = useMatch('/projects/:projectId/settings');

  if (project.isPending) return <main className="p-6"><Loading /></main>;
  if (project.isError) {
    // 숫자가 아닌 주소는 400으로 온다. 사용자에게는 똑같이 없는 프로젝트다
    if (project.error instanceof ApiError && [400, 404].includes(project.error.status)) {
      return (
        <main className="p-6">
          <p className="mb-4">찾을 수 없습니다.</p>
          <Link to="/projects" className={buttonClass('secondary')}>목록으로 가기</Link>
        </main>
      );
    }
    return <main className="p-6"><Failed message="프로젝트를 불러오지 못했습니다." onRetry={() => project.refetch()} /></main>;
  }

  const tab = 'border-b-2 px-1 py-3';
  const active = ({ isActive }: { isActive: boolean }) =>
    `${tab} ${isActive ? 'border-brand font-bold' : 'border-transparent text-muted hover:text-ink'}`;

  return (
    <>
      <header className="border-b border-line bg-white px-6">
        <div className="flex items-center gap-3 py-4">
          <h1 className="min-w-0 truncate text-lg font-bold">
            <Link to={`/projects/${projectId}`}>{project.data.name}</Link>
          </h1>
          <Link to={`/projects/${projectId}/settings`} aria-label="프로젝트 설정" title="프로젝트 설정" className="text-lg text-muted hover:text-ink">⚙</Link>
        </div>
        {!onDashboard && !onSettings && (
          <nav aria-label="작업" className="flex gap-5 overflow-x-auto whitespace-nowrap">
            <NavLink to="crawl" className={active}>구조 파악</NavLink>
            {project.data.currentCrawlRunId ? (
              <NavLink to="map" className={active}>API 시각화</NavLink>
            ) : (
              <span aria-disabled className={`${tab} border-transparent text-muted opacity-60`} title="구조 파악이 끝나면 열립니다">API 시각화</span>
            )}
            {SOON.map((label) => (
              <span key={label} aria-disabled className={`${tab} border-transparent text-muted opacity-60`}>{label} (준비 중)</span>
            ))}
          </nav>
        )}
      </header>
      <main className="p-6">
        <Outlet />
      </main>
    </>
  );
}
