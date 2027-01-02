import type { RunMode } from './projectApi';

/** 새 프로젝트(2.1.1)와 프로젝트 설정(2.1.5)이 함께 쓰는 부분 */

export function SectionTitle({ title, note, required }: { title: string; note?: string; required?: boolean }) {
  return (
    <div>
      <h2 className="text-base font-semibold">{title}{required && <span aria-hidden> *</span>}</h2>
      {note && <p className="text-note text-muted">{note}</p>}
    </div>
  );
}

const MODES: { value: RunMode; label: string; note: string }[] = [
  { value: 'SAFE', label: '안전 모드', note: '조회 요청만 보냅니다. 데이터를 바꾸는 요청은 보내지 않고 내용만 기록합니다' },
  { value: 'FULL', label: '전체 실행 모드', note: '제외 범위가 아니면 저장, 수정, 삭제 요청까지 보냅니다' },
];

/** 실행 모드 고르기 (2.4.4) */
export function ModeFields({ value: picked, onChange }: { value: RunMode; onChange: (mode: RunMode) => void }) {
  return (
    <section className="space-y-2.5">
      <SectionTitle required title="실행 모드" note="시작 확인창에서 다시 확인하고 바꿀 수 있습니다" />
      <div role="radiogroup" aria-label="실행 모드" className="flex flex-wrap gap-3">
        {MODES.map(({ value, label, note }) => (
          <label
            key={value}
            className="flex flex-[1_1_320px] cursor-pointer gap-3 rounded-lg border border-line p-4 has-checked:border-brand has-checked:bg-brand-soft has-checked:inset-ring-[0.5px] has-checked:inset-ring-brand"
          >
            <input type="radio" name="mode" checked={picked === value} onChange={() => onChange(value)} className="mt-0.5 size-[18px]! shrink-0" />
            <span>
              <strong className="block font-semibold">{label}</strong>
              <span className="mt-1 block text-note text-muted">{note}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}