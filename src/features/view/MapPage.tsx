import { useParams } from 'react-router-dom';
import { Empty } from '../../components/States';
import { useProject } from '../project/projectApi';
import { ApiList } from './ApiList';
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
    <>
      <ViewMenu />
      {/* TODO: 화면 지도 연결 (4.1) */}
      {view === 'list' ? <ApiList runId={runId} /> : <Empty title="화면 지도는 준비 중입니다." />}
    </>
  );
}
