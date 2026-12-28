import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useLogout, useSession } from '../features/auth/authApi';
import { projectHome, useProjects } from '../features/project/projectApi';

const KEY = 'pk-sidebar';

/** 모든 화면이 쓰는 틀. 왼쪽 사이드바와 접기 버튼이 있다 (C.8). 로그인 확인은 RequireAuth가 먼저 함 */
export function AppLayout() {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== 'closed');

  const toggle = () => {
    localStorage.setItem(KEY, open ? 'closed' : 'open');
    setOpen(!open);
  };

  return (
    <div className="flex min-h-screen">
      {open && <Sidebar />}
      <div className="min-w-0 flex-1">
        <div className="border-b border-line bg-white px-3 py-1.5">
          <button type="button" onClick={toggle} aria-expanded={open} className="rounded px-2 py-1 text-muted hover:bg-canvas">
            {open ? '메뉴 접기' : '메뉴 펴기'}
          </button>
        </div>
        <Outlet />
      </div>
    </div>
  );
}

function Sidebar() {
  const { data: projects = [] } = useProjects();
  const link = ({ isActive }: { isActive: boolean }) =>
    `block truncate rounded px-3 py-2 ${isActive ? 'bg-canvas font-bold' : 'hover:bg-canvas'}`;

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-line bg-white p-3">
      <p className="px-3 py-2 text-base font-bold text-brand">PullKeeper</p>
      <nav aria-label="메뉴" className="flex-1 space-y-1">
        <NavLink to="/projects" end className={link}>프로젝트 관리</NavLink>
        <ul className="ml-3 border-l border-line pl-2">
          {projects.map((p) => (
            <li key={p.projectId}>
              <NavLink to={projectHome(p)} className={link}>{p.name}</NavLink>
            </li>
          ))}
        </ul>
        <p className="px-3 py-2 text-muted opacity-60">대시보드 (준비 중)</p>
      </nav>
      <Account />
    </aside>
  );
}

function Account() {
  const { data: session } = useSession();
  const logout = useLogout();

  return (
    <div className="border-t border-line px-3 pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate">{session?.displayName}</span>
        <button type="button" disabled={logout.isPending} onClick={() => logout.mutate()} className="shrink-0 py-1 text-muted hover:text-ink">
          {logout.isPending ? '로그아웃하는 중' : '로그아웃'}
        </button>
      </div>
      {logout.isError && <p role="alert" className="text-xs text-red-700">로그아웃하지 못했습니다. 다시 시도하세요.</p>}
    </div>
  );
}
