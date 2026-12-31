import { useParams } from 'react-router-dom';
import { Empty } from '../../components/States';
import { useProject } from '../project/projectApi';
import { ApiList } from './ApiList';
import { ExportMenu } from './ExportMenu';
import { MapView } from './MapView';
import { RecentRun } from './RecentRun';
import { RerunNotice } from './RerunNotice';
import { RoleBar } from './RoleBar';
import { useViewParams } from './useViewParams';
import { ViewMenu } from './ViewMenu';

/** API 시각화 탭 (4장). 마지막으로 성공한 실행의 결과를 표시 */
export function MapPage() {
  const { projectId = '' } = useParams();
  const { data: project } = useProject(projectId);
  const { view } = useViewParams();
  const runId = project?.currentCrawlRunId;

  if (!runId) return <Empty title="구조 파악이 끝나면 열립니다." />;
  return (
    // 다시 탐색 안내가 보이는 동안 지도와 목록의 높이를 안내 높이만큼 줄임
    <div className="has-data-notice:[--notice:48px]">
      <ViewMenu />
      {/* 다른 프로젝트로 옮기면 이전 실패 안내를 지움 */}
      <ExportMenu key={runId} runId={runId} />
      {/* 다른 프로젝트로 옮기면 열어 둔 확인창이 남지 않게 새로 그림. 위의 실행 번호와 같으면 메뉴가 두 번 나와 key를 구분함 */}
      <RecentRun key={`project-${project.projectId}`} project={project} />
      <RoleBar runId={runId} />
      <RerunNotice project={project} />
      {view === 'list' ? <ApiList runId={runId} /> : <MapView runId={runId} />}
    </div>
  );
}
