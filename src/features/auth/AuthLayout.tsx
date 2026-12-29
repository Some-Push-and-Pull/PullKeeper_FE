import { Outlet } from 'react-router-dom';
import { Logo } from './Logo';
import { Preview } from './Preview';

const MENU = ['구조 파악', 'API 시각화', '수동 진단', '자동 진단', '증적 관리', '보고서 생성'];

/** 로그인하기 전 화면들의 틀. 왼쪽은 예시 화면, 오른쪽은 로그인이나 회원가입 */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-surface">
        <p className="flex min-h-[43px] items-center gap-2.5 border-b border-line px-6">
          <Logo size={22} />
          <span className="text-base font-bold">PullKeeper</span>
          <span className="text-muted">웹 보안 진단</span>
        </p>
        {/* 어떤 기능이 있는지 보여 주기만 함. 로그인하기 전이라 누를 수 없음 */}
        <p className="flex gap-x-[30px] overflow-x-auto px-6 whitespace-nowrap text-muted">
          <span className="pt-3 pb-[11px] font-semibold text-ink shadow-[inset_0_-2px_0_var(--color-brand)]">시작</span>
          {MENU.map((name) => <span key={name} className="pt-3 pb-[11px]">{name}</span>)}
        </p>
      </header>
      {/* 세 칸이 한 줄에 들어가지 않으면(1310px 미만) 로그인을 맨 위로 올림 */}
      <div className="flex flex-1 flex-wrap items-stretch">
        <Preview />
        <main className="flex max-w-full flex-[1_1_520px] items-start justify-center border-l border-line bg-surface px-6 pb-10 max-[1310px]:order-first max-[1310px]:basis-full max-[1310px]:border-b max-[1310px]:border-l-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
