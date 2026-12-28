import { useId, useState, type InputHTMLAttributes, type Ref } from 'react';
import { Icon } from '../../components/Icon';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  label: string;
  hint?: string;
  error?: string;
  onChange: (value: string) => void;
  ref?: Ref<HTMLInputElement>;
};

/** 로그인하기 전 화면의 큰 입력칸. type이 password면 보기 버튼이 붙음. 다른 화면은 components/Field를 씀 */
export function AuthField({ label, hint, error, type = 'text', onChange, ...props }: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  const notes = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');

  return (
    <div className="mt-[18px] group-data-compact:mt-[13px]">
      <label htmlFor={id} className="mb-[7px] block leading-5 font-semibold group-data-compact:mb-1.5">{label}</label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={secret && shown ? 'text' : type}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={notes || undefined}
          className={`block h-[46px] w-full rounded-lg border bg-surface px-[15px] text-base group-data-compact:h-[42px] focus:ring-3 focus:outline-none! disabled:bg-canvas disabled:text-muted ${secret ? 'pr-12' : ''} ${
            error ? 'border-danger ring-danger-soft inset-ring inset-ring-danger' : 'border-field ring-brand-ring focus:border-brand'
          }`}
        />
        {secret && (
          <button
            type="button"
            aria-label={`${label} ${shown ? '숨기기' : '보기'}`}
            onClick={() => setShown(!shown)}
            className="absolute top-[5px] right-[5px] flex size-9 items-center justify-center rounded-md text-muted group-data-compact:top-[3px]"
          >
            <Icon name={shown ? 'eyeOff' : 'eye'} stroke={2} />
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted group-data-compact:mt-1">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-[7px] flex items-center gap-1.5 text-note leading-[18px] font-medium text-danger group-data-compact:mt-1">
          <Icon name="alert" size={14} stroke={2} />
          {error}
        </p>
      )}
    </div>
  );
}
