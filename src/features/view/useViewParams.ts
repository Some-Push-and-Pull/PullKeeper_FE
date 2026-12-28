import { useSearchParams } from 'react-router-dom';

/** API 시각화의 보기를 주소에 저장. 새로 고침해도 유지 */
export function useViewParams() {
  const [params] = useSearchParams();

  /** 나머지 값은 유지한 채 일부만 바꾼 주소 */
  const searchWith = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) next.set(key, String(value));
    return `?${next}`;
  };

  return { view: params.get('view') === 'list' ? ('list' as const) : ('map' as const), searchWith };
}
