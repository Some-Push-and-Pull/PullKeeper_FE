import { Link } from 'react-router-dom';
import { Status, type Tone } from '../../components/Badge';
import { buttonClass, iconButtonClass } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Empty, Failed, Loading } from '../../components/States';
import { Table } from '../../components/Table';
import { projectHome, RUN_LABEL, useProjects, type RunStatus } from './projectApi';

const RUN_TONE: Record<RunStatus, Tone> = { QUEUED: 'warning', RUNNING: 'info', DONE: 'success', FAILED: 'danger', CANCELED: 'muted' };

const HEAD = [
  { label: '프로젝트 이름', width: '27%' },
  { label: '대상 URL', width: '29%' },
  { label: '최근 실행 상태', width: '16%' },
  { label: '최근 실행 시각', width: '20%' },
  { label: '설정', width: '8%' },
];

export function ProjectListPage() {
  const projects = useProjects();
  const create = (
    <Link to="/projects/new" className={buttonClass()}>
      <Icon name="plus" size={16} />
      새 프로젝트
    </Link>
  );

  return (
    <main className="space-y-5 p-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">프로젝트 관리</h1>
          {projects.data && <p className="text-note text-muted">내가 만든 프로젝트 {projects.data.length}개</p>}
        </div>
        {!!projects.data?.length && create}
      </div>
      {projects.isPending ? (
        <Loading />
      ) : projects.isError ? (
        <Failed message="프로젝트를 불러오지 못했습니다." error={projects.error} onRetry={() => projects.refetch()} />
      ) : projects.data.length === 0 ? (
        <Empty icon="folder" title="아직 만든 프로젝트가 없습니다.">{create}</Empty>
      ) : (
        <Table head={HEAD} minWidth={820}>
          {projects.data.map((p) => (
            <tr key={p.projectId}>
              <th scope="row" className="break-all">
                <Link to={projectHome(p)} className="text-brand hover:underline">{p.name}</Link>
              </th>
              <td className="font-mono text-note break-all">{p.targetBaseUrl}</td>
              <td>
                {p.latestRun ? <Status tone={RUN_TONE[p.latestRun.status]}>{RUN_LABEL[p.latestRun.status]}</Status> : <Status>실행 전</Status>}
              </td>
              {/* 서버 시각은 2026-12-28T10:00:00 모양이라 분까지만 잘라 씀 */}
              <td>{p.latestRun?.createdAt.slice(0, 16).replace('T', ' ')}</td>
              <td>
                <Link to={`/projects/${p.projectId}/settings`} aria-label={`${p.name} 설정`} title="프로젝트 설정" className={iconButtonClass}>
                  <Icon name="gear" />
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </main>
  );
}
