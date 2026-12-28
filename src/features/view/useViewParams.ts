import { useSearchParams } from 'react-router-dom';

/** API 시각화에서 고른 값(보기, 화면)을 주소에 저장. 새로 고침해도 유지 */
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
    searchWith,
    /** 뒤로 가기에 쌓이지 않게 주소를 바꿈 */
    change: (changes: Record<string, string | number>) => setParams(searchWith(changes), { replace: true }),
  };
}
