import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type Slots = { menu: HTMLElement | null; run: HTMLElement | null };

export const SlotContext = createContext<Slots>({ menu: null, run: null });

/**
 * 화면에서 사이드바에 내용을 더 넣을 때 씀. 그 화면을 벗어나면 함께 사라짐.
 * menu는 대시보드 메뉴 아래(보기, 내보내기), run은 회원 아이디 위(최근 실행)
 */
export function SidebarSlot({ name, children }: { name: keyof Slots; children: ReactNode }) {
  const target = useContext(SlotContext)[name];
  return target && createPortal(children, target);
}
