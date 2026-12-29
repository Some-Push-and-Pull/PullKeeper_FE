import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';

type Common = { label: string; hint?: ReactNode; error?: string };

/** 입력칸 모양. textarea와 select에도 씀 */
export const inputClass = (error?: boolean) =>
  `w-full rounded-md border px-3 py-[6px] focus:ring-3 focus:outline-none! ${
    error ? 'border-danger bg-danger-soft ring-brand-ring inset-ring-[0.5px] inset-ring-danger' : 'border-line bg-surface ring-brand-ring focus:border-brand'
  }`;

/** 이름표, 입력칸, 안내 글, 오류 문구를 묶은 것. 오류는 칸 아래에 보여 준다 (C.4) */
export function Field({ label, hint, error, className, ...props }: InputHTMLAttributes<HTMLInputElement> & Common) {
  const id = useId();
  return (
    <Wrap id={id} label={label} required={props.required} hint={hint} error={error} className={className}>
      <input id={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} className={inputClass(!!error)} {...props} />
    </Wrap>
  );
}

/** 여러 줄을 적는 칸 */
export function AreaField({ label, hint, error, className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & Common) {
  const id = useId();
  return (
    <Wrap id={id} label={label} required={props.required} hint={hint} error={error} className={className}>
      <textarea id={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} className={`${inputClass(!!error)} block py-2.5`} {...props} />
    </Wrap>
  );
}

function Wrap({ id, label, required, hint, error, className = '', children }: Common & { id: string; required?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-note font-semibold">
        {label}
        {required && <span aria-hidden> *</span>}
      </label>
      {children}
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1.5 text-note ${error ? 'font-medium text-danger' : 'text-muted'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
