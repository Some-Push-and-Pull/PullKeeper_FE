import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';

const MIN = 0.25;
const MAX = 2;
const clamp = (zoom: number) => Math.min(MAX, Math.max(MIN, Math.round(zoom * 100) / 100));

/** 지도의 배율과 끌어서 움직이기 (4.1.6). size는 배율 100%일 때 지도 전체의 크기, bottom은 버튼 때문에 비워 둘 높이 */
export function useMapZoom(size: { width: number; height: number }, bottom: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  // 배율이 바뀐 뒤 옮길 스크롤 위치. 지도 크기가 바뀐 다음에야 옮길 수 있어 따로 기억
  const scrollTo = useRef<{ left: number; top: number } | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);

  useLayoutEffect(() => {
    if (scrollTo.current) ref.current?.scrollTo(scrollTo.current);
    scrollTo.current = null;
  }, [zoom]);

  /** x, y는 배율을 바꿔도 그대로 있을 지도 칸 안의 자리. 없으면 가운데 */
  const zoomTo = useCallback((change: (zoom: number) => number, x?: number, y?: number) => {
    const box = ref.current!;
    const cx = x ?? box.clientWidth / 2;
    const cy = y ?? box.clientHeight / 2;
    setZoom((now) => {
      const next = clamp(change(now));
      const rate = next / now;
      if (rate !== 1) scrollTo.current = { left: (box.scrollLeft + cx) * rate - cx, top: (box.scrollTop + cy) * rate - cy };
      return next;
    });
  }, []);

  // React의 onWheel로는 브라우저 확대를 막을 수 없어 직접 등록
  useEffect(() => {
    const box = ref.current!;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const { left, top } = box.getBoundingClientRect();
      zoomTo((z) => z + (e.deltaY < 0 ? 0.1 : -0.1), e.clientX - left, e.clientY - top);
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => box.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0) return;
    const box = ref.current!;
    drag.current = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };

    // 지도 밖에서 손을 떼도 끝나게 window에 등록
    const move = (m: globalThis.MouseEvent) => {
      const d = drag.current!;
      const dx = m.clientX - d.x;
      const dy = m.clientY - d.y;
      if (Math.hypot(dx, dy) > 5) d.moved = true;
      if (d.moved) box.scrollTo({ left: d.left - dx, top: d.top - dy });
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', () => window.removeEventListener('mousemove', move), { once: true });
  };

  /** 5px 넘게 끌었으면 화면 선택으로 보지 않음 */
  const onClickCapture = (e: MouseEvent) => {
    // detail이 0이면 키보드로 누른 것
    if (drag.current?.moved && e.detail) e.stopPropagation();
    drag.current = null;
  };

  const fit = () => {
    const box = ref.current!;
    scrollTo.current = { left: 0, top: 0 };
    // 반올림으로 지도 칸을 넘지 않게 내림
    setZoom(clamp(Math.floor(Math.min(box.clientWidth / size.width, (box.clientHeight - bottom) / size.height, 1) * 100) / 100));
    box.scrollTo({ left: 0, top: 0 });
  };

  return {
    ref,
    zoom,
    handlers: { onMouseDown, onClickCapture },
    zoomIn: () => zoomTo((z) => z + 0.1),
    zoomOut: () => zoomTo((z) => z - 0.1),
    reset: () => zoomTo(() => 1),
    fit,
  };
}
