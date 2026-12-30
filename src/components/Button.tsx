import type { ButtonHTMLAttributes } from 'react';

const STYLE = {
  /** 시작, 저장, 로그인 */
  primary: 'border-brand bg-brand text-on-brand hover:border-brand-dark hover:bg-brand-dark',
  secondary: 'border-line bg-surface hover:bg-soft',
  /** 삭제, 버리기 */
  danger: 'border-danger bg-danger text-on-brand hover:border-danger-dark hover:bg-danger-dark',
};

export type ButtonVariant = keyof typeof STYLE;

const BASE = 'inline-flex h-9 shrink-0 items-center justify-center rounded-md';

export const buttonClass = (variant: ButtonVariant = 'primary') =>
  `${BASE} gap-1.5 border px-4 font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:border-canvas disabled:bg-canvas disabled:text-muted ${STYLE[variant]}`;

/** 그림만 있는 버튼이나 링크. aria-label을 꼭 함께 적음 */
export const iconButtonClass = `${BASE} w-9 text-muted hover:bg-soft hover:text-ink`;

export function Button({
  variant,
  type = 'button',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={`${buttonClass(variant)} ${className}`} {...props} />;
}
