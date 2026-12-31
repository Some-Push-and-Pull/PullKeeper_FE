import { useEffect, useLayoutEffect, useRef } from 'react';
import { buttonClass, iconButtonClass } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Photo } from './ScreenPhoto';
import { moveScreen, orderScreens } from './screenOrder';
import { EnterTag } from './ViewTag';
import { useCapture, type ScreenSummary } from './viewApi';
import { captureState, enterState } from './viewText';

interface Props {
  screens: ScreenSummary[];
  screen: ScreenSummary;
  roleId: number;
  onMove: (screenId: number) => void;
  onClose: () => void;
}

/** 화면 사진 크게 보기 (4.3.2). 보일 때만 그림. 사진이 없는 화면도 건너뛰지 않음 */
export function PhotoViewer({ screens, screen, roleId, onMove, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const ordered = orderScreens(screens);
  const step = (by: 1 | -1) => onMove(moveScreen(ordered, screen.screenId, by).screenId);

  // showModal이 초점 가두기와 Esc로 닫기, 뒤쪽 지도의 조작 막기를 맡음
  // useEffect는 창이 사라진 뒤에 close를 불러 초점이 누른 버튼으로 돌아가지 않음
  useLayoutEffect(() => {
    const box = dialog.current!;
    box.showModal();
    // 열자마자 위아래 방향키로 긴 사진을 내려 볼 수 있게 함
    scroller.current!.focus();
    return () => box.close();
  }, []);

  // 사진을 누르면 초점이 창 밖(body)으로 나가므로 document에서 받음
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const by = ({ ArrowLeft: -1, ArrowRight: 1 } as const)[e.key];
      if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      step(by);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    scroller.current!.scrollTop = 0;
  }, [screen.screenId]);

  return (
    <dialog
      ref={dialog}
      aria-label="화면 크게 보기"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // 안쪽을 누르면 target이 자식이라 바깥을 눌렀을 때만 닫힘
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto h-[calc(100dvh-48px)] max-h-none w-[min(1440px,calc(100%-48px))] max-w-none overflow-hidden rounded-lg bg-surface text-ink backdrop:bg-[rgb(31_32_35/0.6)]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-line px-5 py-3">
          <div className="min-w-0" aria-live="polite">
            {screen.name && <strong className="block truncate text-lg">{screen.name}</strong>}
            <h2 title={screen.routeTemplate} className="truncate font-mono text-base font-bold">{screen.routeTemplate}</h2>
          </div>
          <EnterTag state={enterState(screen, roleId)} />
          <span className="ml-auto shrink-0 text-note text-muted">{ordered.indexOf(screen) + 1} / {ordered.length}</span>
          <button type="button" aria-label="닫기" onClick={onClose} className={`${iconButtonClass} text-lg`}>×</button>
        </div>
        <div className="flex min-h-0 flex-1 items-center gap-3 bg-canvas px-3">
          <button type="button" onClick={() => step(-1)} className={buttonClass('secondary')}><Icon name="prev" size={16} />이전</button>
          <div ref={scroller} tabIndex={0} role="group" aria-label="화면 사진" className="flex h-full min-w-0 flex-1 overflow-auto py-4">
            <LargePhoto screen={screen} roleId={roleId} />
          </div>
          <button type="button" onClick={() => step(1)} className={buttonClass('secondary')}>다음<Icon name="next" size={16} /></button>
        </div>
      </div>
    </dialog>
  );
}

function LargePhoto({ screen, roleId }: { screen: ScreenSummary; roleId: number }) {
  const state = captureState(screen, roleId);
  const { data: photo, isError } = useCapture(screen.screenId, roleId, state === 'ready', 'full');

  if (state === 'missed') return <Note>방문 기록 없음</Note>;
  if (state === 'check') return <Note>확인 필요</Note>;
  if (isError) return <Note>사진을 불러오지 못했습니다.</Note>;
  if (!photo) return <Note>불러오는 중</Note>;
  return (
    // key: 앞 화면의 사진이 잠깐 남지 않게 함
    <Photo
      key={`${screen.screenId}-${roleId}`}
      photo={photo}
      alt={`${screen.routeTemplate} 화면 사진`}
      broken={<Note>사진을 불러오지 못했습니다.</Note>}
      className="m-auto max-w-full rounded-md border border-line bg-surface"
    />
  );
}

const Note = ({ children }: { children: string }) => <p role="status" className="m-auto text-muted">{children}</p>;
