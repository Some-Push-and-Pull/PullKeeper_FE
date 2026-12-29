import { pickRole, useViewParams } from './useViewParams';
import { useSummary } from './viewApi';

/** 지금 보는 역할 번호 (4.2.1). 지도, API 표, 펼친 줄이 모두 이 값을 씀. roles는 그 화면이 받은 역할 목록 */
export function useRole(runId: number, roles: { roleId: number }[]): number {
  const { role } = useViewParams();
  const { data: summary } = useSummary(runId);
  return pickRole(role, roles, summary?.defaultRoleId);
}
