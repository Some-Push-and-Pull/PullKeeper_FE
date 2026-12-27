import type { ReactNode } from 'react';
import { Button } from './Button';

/** 로딩, 빈 화면, 오류는 모든 화면이 이 세 개를 쓴다 (C.8) */

export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="불러오는 중" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded bg-line motion-reduce:animate-none" />
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded border border-line bg-white px-6 py-14 text-muted">
      {children}
    </div>
  );
}

export function Failed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded border border-line bg-white px-6 py-14">
      <p>{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}
