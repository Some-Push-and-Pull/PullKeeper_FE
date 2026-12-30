import type { ReactNode } from 'react';

// 바로 아래 줄과 칸에만 적용. 펼친 자리(data-detail) 안의 표에는 적용되지 않음
const CELLS =
  '[&>tbody>tr>th]:font-semibold [&>tbody>tr]:border-t [&>tbody>tr]:border-line ' +
  '[&>tbody>tr:not([aria-selected=true],[data-detail]):hover]:bg-soft [&>tbody>tr[aria-selected=true]]:bg-brand-soft [&>tbody>tr[data-group]]:bg-soft';

const NORMAL = '[&>*>tr>*]:px-4 [&>tbody>tr>*]:py-3 [&>thead>tr>*]:py-[11px]';
const DENSE = '[&>*>tr>*]:px-3 [&>tbody>tr>*]:py-[7px] [&>thead>tr>*]:py-[9px]';

/**
 * 공통 표. children에는 tr만 넣음. 줄의 이름 칸은 <th scope="row">.
 * 고른 줄은 <tr aria-selected>, 묶음 줄은 <tr data-group>, 펼친 자리는 <tr data-detail>. label이 화면에 필요 없으면 hidden을 줌.
 * maxHeight를 주면 표 안에서 스크롤하고 제목 줄은 위에 고정.
 * inset은 카드 안에 넣을 때 바깥 선을 뺀 모양. dense는 상자 없이 줄을 좁힌 모양. 흰 바탕에 줄이 많은 API 표에 씀
 */
export function Table({
  head,
  minWidth = 720,
  dense = false,
  inset = false,
  maxHeight,
  children,
}: {
  head: { label: string; width?: string; hidden?: boolean }[];
  minWidth?: number;
  dense?: boolean;
  inset?: boolean;
  maxHeight?: string;
  children: ReactNode;
}) {
  return (
    <div style={{ maxHeight }} className={`${maxHeight ? 'overflow-auto' : 'overflow-x-auto'} border-line bg-surface ${dense ? 'border-y' : inset ? '' : 'rounded-lg border'}`}>
      <table className={`w-full text-left ${CELLS} ${dense ? DENSE : NORMAL}`} style={{ minWidth }}>
        {/* 고정된 줄에는 표의 선이 따라오지 않아 그림자로 그림 */}
        <thead className={maxHeight && 'sticky top-0 z-10 bg-surface shadow-[inset_0_-1px_0_var(--color-line)]'}>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" style={{ width: h.width }} className="text-xs font-medium text-muted">
                {h.hidden ? <span className="sr-only">{h.label}</span> : h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
