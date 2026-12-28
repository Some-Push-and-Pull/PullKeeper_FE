import { Link } from 'react-router-dom';

/** 화면 맨 위의 경로 줄. 예: 프로젝트 관리 / PushMe 진단 */
export function Breadcrumb({ current }: { current: string }) {
  return (
    <nav aria-label="현재 위치" className="flex h-14 items-center border-b border-line bg-surface px-6 text-note text-muted">
      <Link to="/projects" className="shrink-0 hover:text-ink">프로젝트 관리</Link>
      <span aria-hidden className="mx-1.5">/</span>
      <span aria-current="page" className="truncate">{current}</span>
    </nav>
  );
}
