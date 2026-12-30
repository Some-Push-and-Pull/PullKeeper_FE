import { Link } from 'react-router-dom';
import { buttonClass } from '../../components/Button';
import { useCrawlRuns } from '../crawl/crawlApi';
import { startLink } from './dashboardText';
import type { Project } from './projectApi';

/** 작업 탭을 여는 버튼 (2.1.6). 화면만 열고 구조 파악은 시작하지 않음 */
export function StartLink({ project, className = '' }: { project: Project; className?: string }) {
  const runs = useCrawlRuns(project.projectId);
  const { currentCrawlRunId } = project;
  // 실행한 적이 있는지 알기 전에는 글자가 바뀌어 보이지 않게 비워 둠
  if (runs.isPending && !currentCrawlRunId) return null;
  const { label, to } = startLink(project, !!currentCrawlRunId || !!runs.data?.length);
  return <Link to={to} className={`${buttonClass()} ${className}`}>{label}</Link>;
}
