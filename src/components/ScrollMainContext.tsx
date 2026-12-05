import { createContext, useContext, type ReactNode, type RefObject } from 'react';

const ScrollMainC = createContext<RefObject<HTMLElement | null> | null>(null);

export function ScrollMainProvider({
  scrollRef,
  children,
}: {
  scrollRef: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  return <ScrollMainC.Provider value={scrollRef}>{children}</ScrollMainC.Provider>;
}

export function useScrollMainRef() {
  return useContext(ScrollMainC);
}