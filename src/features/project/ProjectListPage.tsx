import { Link } from 'react-router-dom';
import { buttonClass } from '../../components/Button';
import { Empty, Failed, Loading } from '../../components/States';
import { projectHome, RUN_LABEL, useProjects } from './projectApi';

export function ProjectListPage() {
  const projects = useProjects();
  const create = (
    <Link to="/projects/new" className={buttonClass()}>
      새 프로젝트
    </Link>
  );

  return (
    <main className="mx-auto max-w-5xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">프로젝트 관리</h1>
        {!!projects.data?.length && create}
      </div>
      {projects.isPending ? (
        <Loading />
      ) : projects.isError ? (
        <Failed message="프로젝트를 불러오지 못했습니다." onRetry={() => projects.refetch()} />
      ) : projects.data.length === 0 ? (
        <Empty>
          <p>아직 만든 프로젝트가 없습니다.</p>
          {create}
        </Empty>
      ) : (
        <ul className="divide-y divide-line rounded border border-line bg-white">
          {projects.data.map((p) => (
            <li key={p.projectId} className="flex items-center gap-4 pr-4 hover:bg-canvas">
              <Link to={projectHome(p)} className="flex min-w-0 flex-1 items-center gap-4 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-muted">{p.targetBaseUrl}</span>
                </span>
                <span className="shrink-0 text-muted">{p.latestRun ? RUN_LABEL[p.latestRun.status] : '실행 전'}</span>
              </Link>
              <Link to={`/projects/${p.projectId}/settings`} aria-label={`${p.name} 설정`} className="shrink-0 p-1 text-lg text-muted hover:text-ink">
                ⚙
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
