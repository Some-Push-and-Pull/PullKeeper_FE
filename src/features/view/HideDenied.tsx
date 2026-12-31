import { useViewParams } from './useViewParams';

/** 접근 불가 숨기기 (4.2.4). 주소에 저장해 역할이나 화면을 바꿔도 켠 상태를 유지 */
export function HideDenied() {
  const { isHiding, change } = useViewParams();

  return (
    <label className="flex min-h-9 w-fit cursor-pointer items-center gap-2 text-note">
      <input type="checkbox" checked={isHiding} onChange={(e) => change({ hide: e.target.checked ? 1 : 0 })} className="size-4!" />
      접근 불가 숨기기
    </label>
  );
}

/** 숨긴 API의 수. 원래 없는 API처럼 보이지 않게 표 아래에 표시 */
export function HiddenCount({ count }: { count: number }) {
  return <p role="status" className="py-3 text-note empty:hidden">{count > 0 && `접근 불가 API ${count}개를 숨겼습니다`}</p>;
}
