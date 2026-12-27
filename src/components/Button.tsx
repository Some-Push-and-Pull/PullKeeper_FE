import type { ButtonHTMLAttributes } from 'react';

const STYLE = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'border border-line bg-white hover:bg-canvas',
};

export const buttonClass = (variant: keyof typeof STYLE = 'primary') =>
  `inline-flex items-center justify-center rounded px-3 py-2 font-medium disabled:opacity-50 ${STYLE[variant]}`;

export function Button({
  variant,
  type = 'button',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof STYLE }) {
  return <button type={type} className={`${buttonClass(variant)} ${className}`} {...props} />;
}
