import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useCapture, type ScreenSummary } from './viewApi';
import { captureState } from './viewText';

interface Props {
  screen: ScreenSummary;
  roleId: number;
  /** 들어갈 수 없는 화면은 사진을 회색으로 표시 */
  isDenied: boolean;
  size?: keyof typeof SIZE;
}

// named는 이름 줄이 들어갈 만큼 낮춘 카드 사진
const SIZE = { card: 'h-[108px] w-full', named: 'h-[84px] w-full', detail: 'h-[240px] w-[460px] max-w-full self-center' };

/** 고른 역할로 찍은 화면 사진 (4.1.4). 없으면 다른 역할의 사진 대신 안내 문구 표시 */
export function ScreenPhoto({ screen, roleId, isDenied, size = 'card' }: Props) {
  const box = useRef<HTMLSpanElement>(null);
  const isSeen = useSeen(box);
  const state = captureState(screen, roleId);
  const { data: photo, isError } = useCapture(screen.screenId, roleId, isSeen && state === 'ready');

  return (
    <span ref={box} className={`flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-soft text-xs text-muted ${SIZE[size]}`}>
      {state === 'missed' && '방문 기록 없음'}
      {(state === 'check' || isError) && '확인 필요'}
      {/* key: 역할을 바꿨을 때 앞 역할의 사진이 잠깐 남지 않게 함 */}
      {state === 'ready' && photo && <Photo key={roleId} photo={photo} isDenied={isDenied} />}
    </span>
  );
}

function Photo({ photo, isDenied }: { photo: Blob; isDenied: boolean }) {
  const img = useRef<HTMLImageElement>(null);
  const [isBroken, setIsBroken] = useState(false);

  useLayoutEffect(() => {
    const url = URL.createObjectURL(photo);
    img.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  // 받은 파일이 깨져 있으면 사진을 받지 못한 것과 같게 표시
  if (isBroken) return '확인 필요';

  // 바로 아래에 주소가 있어 alt는 비움. 끌면 지도 대신 사진이 끌리지 않게 함
  return (
    <img
      ref={img}
      alt=""
      draggable={false}
      onError={() => setIsBroken(true)}
      className={`size-full object-cover object-top ${isDenied ? 'opacity-45 grayscale' : ''}`}
    />
  );
}

/** 지도에서 한 번이라도 보였는지. 보이는 카드의 사진부터 받는 데 사용 */
function useSeen(box: RefObject<HTMLElement | null>) {
  const [isSeen, setIsSeen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      setIsSeen(true);
      observer.disconnect();
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, [box]);

  return isSeen;
}
