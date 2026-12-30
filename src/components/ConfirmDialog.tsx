import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, type ButtonVariant } from './Button';

interface Props {
  title: string;
  /** 할 일을 그대로 적음. 예: 프로젝트 삭제 */
  confirmLabel: string;
  cancelLabel?: string;
  variant?: ButtonVariant;
  /** 체크해야 누를 수 있을 때 */
  confirmDisabled?: boolean;
  /** 요청을 보내는 중. 두 버튼과 Esc를 모두 막음 */
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

/** 확인창. 대상 웹에 요청을 보내거나 되돌릴 수 없는 일 앞에만 띄움. 보일 때만 그림. 예: {open && <ConfirmDialog … />} */
export function ConfirmDialog({ title, confirmLabel, cancelLabel = '취소', variant, confirmDisabled, busy, onConfirm, onCancel, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // showModal이 초점 가두기와 Esc로 닫기를 맡음
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // onCancel만 막으면 Esc를 두 번 눌렀을 때 브라우저가 창을 닫음
  // 보내는 중에는 누른 버튼이 비활성되어 초점이 창 밖에 있으므로 document에서 막음
  useEffect(() => {
    if (!busy) return;
    const blockEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') e.preventDefault();
    };
    document.addEventListener('keydown', blockEsc);
    return () => document.removeEventListener('keydown', blockEsc);
  }, [busy]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-40px)] max-w-[480px] rounded-lg border border-line bg-surface p-7 text-ink backdrop:bg-[rgb(31_32_35/0.5)]"
    >
      <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
      {children && <div className="mt-2 text-muted">{children}</div>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" disabled={busy} onClick={onCancel}>{cancelLabel}</Button>
        <Button variant={variant} disabled={busy || confirmDisabled} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}
