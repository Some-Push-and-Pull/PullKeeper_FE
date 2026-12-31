import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useCapture, type ScreenSummary } from './viewApi';
import { captureState } from './viewText';

interface Props {
  screen: ScreenSummary;
  roleId: number;
  /** 들어갈 수 없는 화면은 사진을 회색으로 표시 */
  isDenied: boolean;
  size?: keyof typeof SIZE;
}

const SIZE = { card: 'h-[108px] w-full', detail: 'h-[240px] w-[460px] max-w-full' };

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
      {state === 'ready' && photo && <Photo key={roleId} photo={photo} broken="확인 필요" className={`size-full object-cover object-top ${isDenied ? 'opacity-45 grayscale' : ''}`} />}
    </span>
  );
}

interface PhotoProps {
  photo: Blob;
  /** 바로 옆에 주소가 있으면 비움 */
  alt?: string;
  className: string;
  /** 받은 파일이 깨져 있을 때 사진 대신 표시 */
  broken: ReactNode;
}

/** 받은 사진 파일. 지도, 상세, 크게 보기가 함께 씀 */
export function Photo({ photo, alt = '', className, broken }: PhotoProps) {
  const img = useRef<HTMLImageElement>(null);
  const [isBroken, setIsBroken] = useState(false);

  useLayoutEffect(() => {
    const url = URL.createObjectURL(photo);
    img.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (isBroken) return broken;

  // 끌면 지도 대신 사진이 끌리지 않게 함
  return <img ref={img} alt={alt} draggable={false} onError={() => setIsBroken(true)} className={className} />;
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
