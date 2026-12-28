import type { ReactNode } from 'react';

const TONE = { muted: 'text-muted', success: 'text-success', warning: 'text-warning', info: 'text-info', danger: 'text-danger' };

export type Tone = keyof typeof TONE;

/** 실행 상태와 판정. 색만으로 구분하지 않게 글자를 꼭 함께 둠 */
export function Status({ tone = 'muted', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-note font-medium whitespace-nowrap ${TONE[tone]}`}>
      <span aria-hidden className="size-1.5 rounded-[1px] bg-current" />
      {children}
    </span>
  );
}

/** 테두리 있는 작은 표시. 예: 본인만(기본), 접근 불가(danger), 확인 필요(warning), 진입 가능(success) */
export function Tag({ tone, children }: { tone?: Tone; children: ReactNode }) {
  const box = tone === 'danger' ? 'border-danger-line bg-danger-soft' : 'border-line bg-surface';
  return <span className={`inline-block rounded border px-[7px] py-px text-xs whitespace-nowrap ${box} ${tone ? TONE[tone] : 'text-ink'}`}>{children}</span>;
}

const METHOD: Record<string, string> = {
  GET: 'text-success',
  POST: 'text-warning',
  PUT: 'text-info',
  PATCH: 'text-purple',
  DELETE: 'text-danger',
  OPTIONS: 'text-teal',
};

export function Method({ children }: { children: string }) {
  return <strong className={`font-mono text-xs font-semibold ${METHOD[children] ?? 'text-muted'}`}>{children}</strong>;
}
