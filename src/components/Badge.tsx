import type { ReactNode } from 'react';

/** 옅은 바탕과 글자의 색 */
const TONE = {
  muted: 'bg-soft text-muted',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-chip text-warning',
  info: 'bg-info-soft text-info',
  danger: 'bg-brand-soft text-danger',
};

export type Tone = keyof typeof TONE;

/** 실행 상태와 판정. 색만으로 구분하지 않게 글자를 꼭 함께 둠. 아직 시작하지 않은 것은 hollow로 점을 비움 */
export function Status({ tone = 'muted', hollow, children }: { tone?: Tone; hollow?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2.5 py-[3px] text-xs font-semibold whitespace-nowrap ${TONE[tone]}`}>
      <span aria-hidden className={`size-[7px] rounded-full ${hollow ? 'border-[1.5px] border-current' : 'bg-current'}`} />
      {children}
    </span>
  );
}

const CHIP: Record<Tone, string> = {
  muted: 'bg-soft text-muted font-normal',
  success: 'bg-success-soft text-success font-semibold',
  warning: 'bg-warning-chip text-warning font-semibold',
  info: 'bg-info-soft text-info font-medium',
  danger: 'bg-brand-soft text-danger font-semibold',
};

/** 옅은 바탕의 작은 표시. 예: 접근 불가(danger), 확인 필요(warning), 진입 가능(success) */
export function Tag({ tone = 'muted', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs whitespace-nowrap ${CHIP[tone]}`}>{children}</span>;
}

/** 아직 만들지 않은 메뉴 옆의 표시 */
export const Soon = ({ children }: { children: ReactNode }) => (
  <span className="rounded bg-soft px-1.5 py-px text-xs font-normal text-muted">{children}</span>
);

const METHOD: Record<string, string> = {
  GET: 'bg-success-soft text-success',
  POST: 'bg-warning-soft text-warning',
  PUT: 'bg-info-soft text-info',
  PATCH: 'bg-purple-soft text-purple',
  DELETE: 'bg-delete-soft text-delete',
  OPTIONS: 'bg-teal-soft text-teal',
};

export function Method({ children }: { children: string }) {
  return (
    <strong className={`inline-block min-w-[52px] rounded px-[5px] py-0.5 text-center font-mono text-xs leading-[17px] font-semibold ${METHOD[children] ?? 'bg-soft text-muted'}`}>
      {children}
    </strong>
  );
}
