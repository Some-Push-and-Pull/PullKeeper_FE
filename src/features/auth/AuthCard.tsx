import { useEffect, useRef, type FormEventHandler, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import { Logo } from './Logo';

/** 로그인과 회원가입 칸. tab을 주면 위에 탭이 나오고, compact는 입력칸이 많은 회원가입에서 간격을 줄임 */
export function AuthCard({ tab, compact, children }: { tab?: 'login' | 'signup'; compact?: boolean; children: ReactNode }) {
  return (
    // 안쪽 부품은 group-data-compact:로 간격을 줄임
    <div data-compact={compact || undefined} className="group w-full max-w-[400px] pt-[61px] data-compact:pt-5">
      <div className="flex flex-col items-center">
        <Logo size={compact ? 40 : 58} />
        <h1 className="mt-[11px] text-xl font-bold group-data-compact:mt-[7px] group-data-compact:-mb-2 group-data-compact:text-lg">PullKeeper</h1>
      </div>
      {tab && (
        <nav aria-label="로그인과 회원가입" className="mt-6 grid grid-cols-2 border-b border-line group-data-compact:mt-[18px]">
          <TabLink to="/login" on={tab === 'login'}>로그인</TabLink>
          <TabLink to="/signup" on={tab === 'signup'}>회원가입</TabLink>
        </nav>
      )}
      <div className="mt-5 rounded-xl border border-line bg-surface px-[33px] pt-[30px] pb-[34px] shadow-[0_8px_24px_rgb(0_0_0/0.06)] group-data-compact:mt-3.5 group-data-compact:px-8 group-data-compact:pt-5 group-data-compact:pb-[22px]">
        {children}
      </div>
      <p className="mt-[19px] text-center text-note text-muted group-data-compact:mt-3.5">진단을 허락받은 웹에서만 사용하세요.</p>
    </div>
  );
}

function TabLink({ to, on, children }: { to: string; on: boolean; children: ReactNode }) {
  return (
    <Link to={to} aria-current={on ? 'page' : undefined} className={`-mb-px flex h-[50px] items-center justify-center border-b-2 text-base ${on ? 'border-brand font-semibold text-brand' : 'border-transparent text-muted hover:text-ink'}`}>
      {children}
    </Link>
  );
}

export function AuthTitle({ title, note }: { title: ReactNode; note?: ReactNode }) {
  return (
    <>
      <h2 className="text-[22px] leading-8 font-bold">{title}</h2>
      {note && <p className="mt-1 text-muted">{note}</p>}
    </>
  );
}

/** 입력을 마친 뒤의 안내. 동그란 그림, 제목, 설명 */
export function AuthNotice({ icon, muted, title, note }: { icon: IconName; muted?: boolean; title: ReactNode; note?: ReactNode }) {
  return (
    <>
      <span className={`mb-[18px] flex size-10 items-center justify-center rounded-full ${muted ? 'bg-track text-muted' : 'bg-brand-soft text-brand'}`}>
        <Icon name={icon} size={20} stroke={2} />
      </span>
      <div role="status">
        <AuthTitle title={title} note={note} />
      </div>
    </>
  );
}

/** 보내는 동안 입력칸과 버튼을 모두 막아 같은 요청이 겹치지 않게 함 (1.1.1) */
export function AuthForm({ busy, submit, busyLabel, onSubmit, children }: { busy: boolean; submit: string; busyLabel: string; onSubmit: () => void; children: ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef(false);

  // 버튼을 누른 뒤 첫 번째 틀린 칸으로 이동(디자인 0-3). 요청 중에는 칸이 막혀 있어 끝난 뒤에 옮김
  useEffect(() => {
    if (busy || !sent.current) return;
    const wrong = form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]');
    if (!wrong) return;
    sent.current = false;
    wrong.focus();
  });

  const send: FormEventHandler = (e) => {
    e.preventDefault();
    if (busy) return;
    sent.current = true;
    onSubmit();
  };
  return (
    <form ref={form} noValidate onSubmit={send}>
      <fieldset disabled={busy}>
        {children}
        <button type="submit" className={`${bigButtonClass} mt-[22px] border-brand bg-brand text-on-brand group-data-compact:mt-[18px] group-data-compact:h-[46px] enabled:hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-55`}>
          {busy && <Icon name="spinner" stroke={2.5} className="animate-spin motion-reduce:animate-none" />}
          {busy ? busyLabel : submit}
        </button>
      </fieldset>
    </form>
  );
}

export const bigButtonClass = 'flex h-12 w-full items-center justify-center gap-[9px] rounded-lg border text-base font-semibold';

/** 어느 칸이 틀렸는지 말할 수 없는 오류. 예: 로그인 실패, 계정 잠금 */
export function AuthAlert({ icon = 'alert', title, note }: { icon?: IconName; title: string; note?: string }) {
  return (
    <div role="alert" className="mt-4 flex gap-[11px] rounded-lg border border-danger-line bg-danger-soft px-4 py-[13px]">
      <span className="flex h-5 items-center text-danger-ink"><Icon name={icon} stroke={2} /></span>
      <div className="leading-5">
        <p className="font-semibold text-danger-ink">{title}</p>
        {note && <p className="text-note leading-[21px]">{note}</p>}
      </div>
    </div>
  );
}
