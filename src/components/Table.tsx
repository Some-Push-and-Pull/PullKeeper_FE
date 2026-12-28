import type { ReactNode } from 'react';

const CELLS =
  '[&_tbody_th]:font-semibold [&_tbody_tr]:border-t [&_tbody_tr]:border-line ' +
  '[&_tbody_tr:hover]:bg-soft [&_tbody_tr[aria-selected=true]]:bg-brand-soft [&_tbody_tr[data-group]]:bg-soft';

const NORMAL = '[&_td]:px-4 [&_td]:py-3 [&_tbody_th]:px-4 [&_tbody_th]:py-3 [&_thead_th]:px-4 [&_thead_th]:py-[11px]';
const DENSE = '[&_td]:px-3 [&_td]:py-[7px] [&_tbody_th]:px-3 [&_tbody_th]:py-[7px] [&_thead_th]:px-3 [&_thead_th]:py-[9px]';

/**
 * 공통 표. children에는 tr만 넣음. 줄의 이름 칸은 <th scope="row">.
 * 고른 줄은 <tr aria-selected>, 묶음 줄은 <tr data-group>. label이 화면에 필요 없으면 hidden을 줌.
 * dense는 상자 없이 줄을 좁힌 모양. 흰 바탕에 줄이 많은 API 표에 씀
 */
export function Table({
  head,
  minWidth = 720,
  dense = false,
  children,
}: {
  head: { label: string; width?: string; hidden?: boolean }[];
  minWidth?: number;
  dense?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`overflow-x-auto border-line bg-surface ${dense ? 'border-y' : 'rounded-lg border'}`}>
      <table className={`w-full text-left ${CELLS} ${dense ? DENSE : NORMAL}`} style={{ minWidth }}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h.label} scope="col" style={{ width: h.width }} className="text-xs font-medium text-muted">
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
