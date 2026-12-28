import { useId, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

/** 입력칸 모양. textarea와 select에도 씀 */
export const inputClass = (error?: boolean) =>
  `w-full rounded-md border bg-surface px-3 py-[6px] focus:ring-3 focus:outline-none ${
    error ? 'border-danger ring-danger-soft inset-ring inset-ring-danger' : 'border-line ring-brand-ring focus:border-brand'
  }`;

/** 이름표, 입력칸, 안내 글, 오류 문구를 묶은 것. 오류는 칸 아래에 보여 준다 (C.4) */
export function Field({ label, hint, error, className = '', ...props }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-note text-muted">
        {label}
        {props.required && <span aria-hidden className="text-brand"> *</span>}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={note ? `${id}-note` : undefined}
        className={inputClass(!!error)}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-xs ${error ? 'font-medium text-danger' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
