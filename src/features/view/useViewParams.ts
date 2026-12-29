import { useSearchParams } from 'react-router-dom';

/** API 시각화에서 고른 값(보기, 화면, 역할)을 주소에 저장. 새로 고침해도 유지 */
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
    /** 지도에서 고른 화면. 고른 적이 없으면 null */
    screen: params.get('screen'),
    /** "역할로 보기"에서 고른 역할 번호. 고른 적이 없으면 null. 화면에 쓸 때는 pickRole로 확인 */
    role: Number(params.get('role')) || null,
    searchWith,
    /** 뒤로 가기에 쌓이지 않게 주소를 바꿈 */
    change: (changes: Record<string, string | number>) => setParams(searchWith(changes), { replace: true }),
  };
}

/** 화면에 쓸 역할 번호. 고른 역할이 없거나 이 실행에 없는 번호면 첫 번째 역할 사용 */
// TODO: 첫 번째 역할 대신 VIEW-001의 defaultRoleId 사용 (T30)
export const pickRole = (role: number | null, roles: { roleId: number }[]) =>
  roles.find((r) => r.roleId === role)?.roleId ?? roles[0]?.roleId ?? 0;