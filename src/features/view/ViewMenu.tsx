import { Link } from 'react-router-dom';
import { SidebarSlot } from '../../layout/SidebarSlot';
import { useViewParams } from './useViewParams';

const VIEWS = [
  { view: 'map', label: '화면 지도' },
  { view: 'list', label: '전체 API 목록' },
] as const;

/** API 시각화 탭에서만 사이드바에 더 보이는 메뉴 (C.8) */
export function ViewMenu() {
  const { view, searchWith } = useViewParams();

  return (
    <SidebarSlot name="menu">
      <nav aria-label="보기" className="mt-2 border-t border-line pt-3">
        <p className="px-2.5 pb-1 text-xs text-muted">보기</p>
        {VIEWS.map((v) => (
          <Link
            key={v.view}
            to={searchWith({ view: v.view })}
            aria-current={view === v.view ? 'page' : undefined}
            className={`flex h-9 items-center rounded-md px-2.5 ${view === v.view ? 'bg-brand-soft font-semibold text-brand' : 'hover:bg-soft'}`}
          >
            {v.label}
          </Link>
        ))}
      </nav>
    </SidebarSlot>
  );
}
