import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { Button, buttonClass } from './Button';
import { Icon, type IconName } from './Icon';

/** 로딩, 빈 화면, 오류는 모든 화면이 이 세 개를 쓴다 (C.8) */

const CENTER = 'flex flex-col items-center justify-center gap-1 p-6 text-center';
const BOX = `${CENTER} rounded-lg border border-line bg-surface`;

/** 표와 같은 줄 높이의 자리 표시 */
export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="불러오는 중" className="overflow-hidden rounded-lg border border-line bg-surface">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[45px] animate-pulse items-center gap-4 border-b border-line px-4 last:border-b-0 motion-reduce:animate-none">
          <span className="h-3 w-1/6 rounded bg-soft" />
          <span className="h-3 w-1/3 rounded bg-soft" />
          <span className="h-3 w-1/4 rounded bg-soft" />
        </div>
      ))}
    </div>
  );
}

/** 없다는 사실 한 줄(title), 보조 설명(note), 다음에 할 일 버튼 하나(children). 화면 전체가 비었으면 tall로 상자를 키우고, 카드 안에 넣으면 inset으로 바깥 선을 뺌 */
export function Empty({ icon, title, note, tall, inset, children }: { icon?: IconName; title?: string; note?: string; tall?: boolean; inset?: boolean; children?: ReactNode }) {
  return (
    <div className={`${inset ? `${CENTER} min-h-80` : `${BOX} ${tall ? 'min-h-[420px]' : 'min-h-44'}`}`}>
      {icon && (
        <span className="mb-2.5 flex size-14 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon name={icon} size={28} />
        </span>
      )}
      {title && <p className="text-base font-medium">{title}</p>}
      {note && <p className="text-note text-muted">{note}</p>}
      {children && <div className={title ? 'mt-3' : ''}>{children}</div>}
    </div>
  );
}

/** 저장했다는 안내 줄 */
export function Saved({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2.5 rounded-md bg-success-soft px-4 py-3 font-medium text-success">
      <Icon name="check" />
      {children}
    </p>
  );
}

/** message는 "무엇을 불러오지 못했습니다." error를 함께 주면 상태 코드에 맞는 안내로 바꿈 (C.4) */
export function Failed({ message, error, onRetry }: { message: string; error?: unknown; onRetry: () => void }) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 404) {
    return (
      <div role="alert" className={`${BOX} min-h-44`}>
        <p className="font-semibold">찾을 수 없습니다.</p>
        <Link to="/projects" className={`${buttonClass('secondary')} mt-3`}>목록으로 가기</Link>
      </div>
    );
  }
  if (status === 403) return <div role="alert" className={`${BOX} min-h-44`}><p className="font-semibold">권한이 없습니다.</p></div>;
  return (
    <div role="alert" className={`${BOX} min-h-44`}>
      <p className="font-semibold">{message}</p>
      <p className="text-note text-muted">{status === 409 ? (error as ApiError).message : '잠시 후 다시 시도하세요.'}</p>
      <Button variant="secondary" onClick={onRetry} className="mt-3">다시 시도</Button>
    </div>
  );
}
