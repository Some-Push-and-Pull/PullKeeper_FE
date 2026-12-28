import { Tag } from '../../components/Badge';
import type { EnterState } from './viewText';

/** 자물쇠가 붙은 "접근 불가". 화면과 API에 함께 씀 */
export function DeniedTag() {
  return (
    <Tag tone="danger">
      <span className="flex items-center gap-1">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="shrink-0">
          <rect x="2" y="5" width="8" height="6" rx="1" fill="currentColor" />
          <path d="M4 5V3.6a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        접근 불가
      </span>
    </Tag>
  );
}

/** 고른 역할로 이 화면에 들어갈 수 있는지 (4.2.2) */
export function EnterTag({ state }: { state: EnterState }) {
  if (state === 'denied') return <DeniedTag />;
  return state === 'check' ? <Tag tone="warning">확인 필요</Tag> : <Tag tone="success">진입 가능</Tag>;
}
