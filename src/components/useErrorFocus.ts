import { useEffect, useRef } from 'react';

/** 저장이나 보내기를 누른 뒤 첫 번째 틀린 칸으로 이동. 누를 때 markSent()를 부르고, form에 ref를 붙임 */
export function useErrorFocus(busy: boolean) {
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef(false);

  // 서버가 답한 오류는 요청이 끝난 뒤에 나오므로 틀린 칸이 생길 때까지 기다림
  useEffect(() => {
    if (busy || !sent.current) return;
    const wrong = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!wrong) return;
    sent.current = false;
    wrong.focus();
  });

  return { form, markSent: () => { sent.current = true; } };
}
