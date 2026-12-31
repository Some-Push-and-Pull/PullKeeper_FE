import { useSearchParams } from 'react-router-dom';

/** 상세를 닫은 상태. 주소에 남겨 새로 고침해도 닫혀 있게 함 */
export const CLOSED = 'none';

/** API 시각화에서 고른 값(보기, 화면, 역할, 권한 표, 접근 불가 숨기기)을 주소에 저장. 새로 고침해도 유지 */
export function useViewParams() {
  const [params, setParams] = useSearchParams();

  /** 나머지 값은 유지한 채 일부만 바꾼 주소 */
  const searchWith = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) next.set(key, String(value));
    return `?${next}`;
  };

  return {
    view: params.get('view') === 'list' ? ('list' as const) : ('map' as const),
    /** 전체 API 목록에서 권한 표를 골랐는지 */
    isTable: params.get('list') === 'access',
    /** 접근 불가 숨기기를 켰는지 */
    isHiding: params.get('hide') === '1',
    /** 지도에서 고른 화면. 고른 적이 없으면 null, 상세를 닫았으면 CLOSED */
    screen: params.get('screen'),
    /** "역할로 보기"에서 고른 역할 번호. 고른 적이 없으면 null. 화면에 쓸 때는 useRole 사용 */
    role: Number(params.get('role')) || null,
    searchWith,
    /** 뒤로 가기에 쌓이지 않게 주소를 바꿈 */
    change: (changes: Record<string, string | number>) => setParams(searchWith(changes), { replace: true }),
  };
}

/** 화면에 쓸 역할 번호. 고른 역할, 처음 고를 역할(defaultRoleId), 첫 번째 역할 순서로 있는 것을 사용 */
export const pickRole = (role: number | null, roles: { roleId: number }[], defaultRoleId?: number) =>
  [role, defaultRoleId].find((id) => roles.some((r) => r.roleId === id)) ?? roles[0]?.roleId ?? 0;
