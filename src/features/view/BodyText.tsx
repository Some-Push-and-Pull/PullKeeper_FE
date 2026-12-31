import { useState } from 'react';
import { prettyJson } from './exchangeText';

const STEP_LINES = 500;
// 줄바꿈 없이 긴 본문도 한 번에 다 그리지 않게 글자 수도 제한
const STEP_CHARS = 50_000;

export const CODE = 'rounded-md bg-soft px-3.5 py-3 font-mono text-note leading-[1.55] break-all whitespace-pre-wrap';

/** 응답 본문 (4.4.4). 대상 웹에서 온 글이므로 HTML로 그리지 않고 글자로만 표시 */
export function BodyText({ text, isCutJson = false }: { text: string; isCutJson?: boolean }) {
  const [raw, setRaw] = useState(false);
  const [steps, setSteps] = useState(1);
  const [copy, setCopy] = useState('복사');

  const pretty = prettyJson(text, isCutJson);
  const isRaw = raw || pretty === null;
  const full = isRaw ? text : pretty;
  const shown = full.split('\n', STEP_LINES * steps).join('\n').slice(0, STEP_CHARS * steps);

  const show = (next: boolean) => {
    setRaw(next);
    setCopy('복사');
  };
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(full);
      setCopy('복사함');
    } catch {
      setCopy('복사하지 못함');
    }
  };

  const button = 'min-h-7 px-1.5 text-xs disabled:text-muted';
  return (
    <>
      <div className="-mt-1.5 -ml-1.5 mb-1 flex gap-1">
        <button type="button" aria-pressed={!isRaw} disabled={pretty === null} onClick={() => show(false)} className={`${button} ${isRaw ? '' : 'font-bold'}`}>
          Pretty
        </button>
        <button type="button" aria-pressed={isRaw} onClick={() => show(true)} className={`${button} ${isRaw ? 'font-bold' : ''}`}>
          Raw
        </button>
        <button type="button" aria-live="polite" onClick={onCopy} className={`${button} ml-auto underline`}>
          {copy}
        </button>
      </div>
      <pre tabIndex={0} aria-label="응답 본문" className={`${CODE} max-h-[220px] overflow-auto`}>{shown}</pre>
      {shown.length < full.length && (
        <button type="button" onClick={() => setSteps(steps + 1)} className="mt-1.5 underline">더 보기</button>
      )}
    </>
  );
}
