import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, type ButtonVariant } from './Button';

interface Props {
  title: string;
  /** 할 일을 그대로 적음. 예: 프로젝트 삭제 */
  confirmLabel: string;
  cancelLabel?: string;
  variant?: ButtonVariant;
  /** 체크해야 누를 수 있거나 요청을 보내는 중일 때 */
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

/** 확인창. 대상 웹에 요청을 보내거나 되돌릴 수 없는 일 앞에만 띄움. 보일 때만 그림. 예: {open && <ConfirmDialog … />} */
export function ConfirmDialog({ title, confirmLabel, cancelLabel = '취소', variant, confirmDisabled, onConfirm, onCancel, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // showModal이 초점 가두기와 Esc로 닫기를 맡음
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[calc(100%-40px)] max-w-[440px] rounded-lg border border-line bg-surface p-6 text-ink backdrop:bg-[rgb(10_10_12/0.5)]"
    >
      <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
      {children && <div className="mt-2 text-muted">{children}</div>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>{cancelLabel}</Button>
        <Button variant={variant} disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}
