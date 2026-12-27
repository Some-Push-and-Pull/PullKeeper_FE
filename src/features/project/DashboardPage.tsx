import { Link } from 'react-router-dom';
import { buttonClass } from '../../components/Button';
import { Empty } from '../../components/States';

/** 프로젝트 대시보드 (2.1.6). 담당자가 채운다 */
export function DashboardPage() {
  return (
    <Empty>
      <p>프로젝트 대시보드는 준비 중입니다.</p>
      <Link to="crawl" className={buttonClass()}>진단 시작하기</Link>
    </Empty>
  );
}
