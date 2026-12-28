import { useState } from 'react';
import { Link, Outlet, useMatch } from 'react-router-dom';
import { Soon } from '../components/Badge';
import { iconButtonClass } from '../components/Button';
import { Icon } from '../components/Icon';
import { useLogout, useSession } from '../features/auth/authApi';
import { projectHome, useProjects } from '../features/project/projectApi';
import { SlotContext, type Slots } from './SidebarSlot';

const KEY = 'pk-sidebar';

/** 모든 화면이 쓰는 틀. 왼쪽 사이드바와 접기 버튼이 있다 (C.8). 로그인 확인은 RequireAuth가 먼저 함 */
export function AppLayout() {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== 'closed');
  const [menu, setMenu] = useState<Slots['menu']>(null);
  const [run, setRun] = useState<Slots['run']>(null);

  const toggle = () => {
    localStorage.setItem(KEY, open ? 'closed' : 'open');
    setOpen(!open);
  };

  return (
    <div className="app-theme flex min-h-screen bg-canvas">
      <aside className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-line bg-surface px-2.5 pt-3.5 pb-4 ${open ? 'w-56' : 'w-[57px]'}`}>
        <div className="mb-3.5 flex items-center gap-1">
          <button type="button" onClick={toggle} aria-expanded={open} aria-label="왼쪽 메뉴" title={open ? '메뉴 접기' : '메뉴 펴기'} className={iconButtonClass}>
            <Icon name="panel" />
          </button>
          {open && <span className="text-[18px] leading-[26px] font-bold">PullKeeper</span>}
        </div>
        {/* 접어도 지우지 않고 감추기만 함. 지우면 SidebarSlot으로 넣은 내용의 상태가 사라짐 */}
        <div className={open ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Menu />
            <div ref={setMenu} />
          </div>
          <div ref={setRun} />
          <Account />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <SlotContext value={{ menu, run }}>
          <Outlet />
        </SlotContext>
      </div>
    </div>
  );
}

function Menu() {
  const { data: projects = [] } = useProjects();
  // 새 프로젝트(/projects/new)는 어느 프로젝트에도 속하지 않아 프로젝트 관리가 켜짐
  const openId = useMatch('/projects/:projectId/*')?.params.projectId;
  const inProject = openId !== undefined && openId !== 'new';

  const item = 'flex h-9 items-center gap-2 rounded-md px-2.5';
  const on = 'bg-brand-soft font-semibold text-brand shadow-[inset_3px_0_var(--color-brand)]';

  return (
    <nav aria-label="전체 메뉴">
      <Link to="/projects" aria-current={inProject ? undefined : 'page'} className={`${item} font-semibold ${inProject ? 'hover:bg-soft' : on}`}>
        <Icon name="folder" />
        프로젝트 관리
      </Link>
      <ul className="mt-1 mb-2 ml-[18px] space-y-0.5 border-l border-line pl-2">
        {projects.map((p) => {
          const active = String(p.projectId) === openId;
          return (
            <li key={p.projectId}>
              <Link to={projectHome(p)} title={p.name} aria-current={active ? 'true' : undefined} className={`${item} text-note ${active ? on : 'text-muted hover:bg-soft hover:text-ink'}`}>
                <span className="truncate">{p.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className={`${item} text-muted`}>
        <Icon name="chart" />
        <span className="flex-1">대시보드</span>
        <Soon>준비 중</Soon>
      </p>
    </nav>
  );
}

function Account() {
  const { data: session } = useSession();
  const logout = useLogout();
  const name = session?.displayName ?? '';

  return (
    <div className="mt-3.5 border-t border-line px-1 pt-3 text-note">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-soft text-xs font-semibold">
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="truncate" title={name}>{name}</span>
        </span>
        <button type="button" disabled={logout.isPending} onClick={() => logout.mutate()} className="shrink-0 py-2 text-muted hover:text-ink">
          {logout.isPending ? '로그아웃하는 중' : '로그아웃'}
        </button>
      </div>
      {logout.isError && <p role="alert" className="text-xs text-danger">로그아웃하지 못했습니다. 다시 시도하세요.</p>}
    </div>
  );
}
