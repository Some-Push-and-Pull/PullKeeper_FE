import { Status, type Tone } from '../../components/Badge';
import type { RunStatus } from './projectApi';

const RUN: Record<RunStatus, { label: string; tone: Tone }> = {
  QUEUED: { label: '대기', tone: 'warning' },
  RUNNING: { label: '진행 중', tone: 'info' },
  DONE: { label: '완료', tone: 'success' },
  FAILED: { label: '실패', tone: 'danger' },
  CANCELED: { label: '취소됨', tone: 'muted' },
};

/** 상태의 이름만 글자로 적을 때 씀 */
export const RUN_LABEL = Object.fromEntries(Object.entries(RUN).map(([status, { label }]) => [status, label])) as Record<RunStatus, string>;

/** 구조 파악 실행의 상태 표시. 프로젝트 목록과 실행 기록에서 함께 씀 */
export const RunBadge = ({ status }: { status: RunStatus }) => <Status tone={RUN[status].tone}>{RUN[status].label}</Status>;
