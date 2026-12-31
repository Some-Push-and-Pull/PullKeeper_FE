import { compareButtons } from './exchangeText';
import type { Exchange, useEndpointComparisons } from './viewApi';

interface Props {
  comparison: ReturnType<typeof useEndpointComparisons>;
  exchanges: Exchange[];
  /** 지금 보고 있는 요청 */
  index: number;
  onPick: (index: number) => void;
}

/** "응답" 제목 옆의 본인, 타인 비교 버튼 (4.4.5). 비교를 받지 못해도 원래 응답은 그대로 보임 */
export function DataCompare({ comparison: { data, isError }, exchanges, index, onPick }: Props) {
  if (isError) return <p role="alert" className="text-note text-muted">비교할 응답을 불러오지 못했습니다.</p>;
  if (data?.emptyReason === 'NO_OTHER_ACCOUNT') return <p className="text-note text-muted">비교할 다른 계정이 없습니다</p>;

  const buttons = compareButtons(data?.comparisons ?? [], exchanges);
  if (!buttons.length) return null;
  return (
    <div role="group" aria-label="누구의 데이터로 불렀는지" className="flex flex-wrap gap-x-4 text-note">
      {buttons.map((b) => (
        <span key={b.key} className="flex items-baseline gap-1">
          <button
            type="button"
            aria-pressed={b.index === index}
            onClick={() => onPick(b.index)}
            className={`min-h-7 border-b-2 font-semibold ${b.index === index ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-brand'}`}
          >
            {b.text}
          </button>
          {b.isEstimated && <span className="text-xs text-muted">추정</span>}
        </span>
      ))}
      {/* 한 역할에 계정이 둘이면 같은 주소도 보낸 계정에 따라 응답이 다름 */}
      {exchanges[index]?.accountAlias && <span className="self-center text-muted">보낸 계정: {exchanges[index].accountAlias}</span>}
    </div>
  );
}
