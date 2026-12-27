import { useId, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

/** 이름표, 입력칸, 안내 글, 오류 문구를 묶은 것. 오류는 칸 아래에 보여 준다 (C.4) */
export function Field({ label, hint, error, className = '', ...props }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`w-full rounded border bg-white px-3 py-2 ${error ? 'border-red-700' : 'border-line'}`}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-xs ${error ? 'text-red-700' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
