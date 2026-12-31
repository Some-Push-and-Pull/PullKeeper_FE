import { Tag } from '../../components/Badge';
import type { EndpointAccess } from './viewApi';
import { callState, unknownText, type EnterState } from './viewText';

/** 자물쇠 그림. 옆에 글자가 없으면 label에 뜻을 적음 */
export function LockIcon({ size = 12, label }: { size?: number; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" role={label && 'img'} aria-hidden={!label} className="shrink-0 text-danger">
      {label && <title>{label}</title>}
      <rect x="2" y="5" width="8" height="6" rx="1" fill="currentColor" />
      <path d="M4 5V3.6a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** 자물쇠가 붙은 "접근 불가". 상세와 API에 함께 씀. 지도의 카드에는 자물쇠만 씀 */
export function DeniedTag() {
  return (
    <Tag tone="danger">
      <span className="flex items-center gap-1">
        <LockIcon />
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

/** 고른 역할로 이 API를 부를 수 있는지 (4.2.3). 부를 수 있으면 표시 없음. 전체 API 목록과 화면 상세의 표에 함께 씀 */
export function AccessTag({ access }: { access?: EndpointAccess }) {
  const state = callState(access);
  if (state === 'open') return null;
  if (state === 'denied') return <DeniedTag />;
  return <Tag tone="warning">{unknownText(access)}</Tag>;
}
