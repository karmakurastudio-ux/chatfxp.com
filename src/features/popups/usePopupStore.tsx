import { useCallback, useSyncExternalStore, type ReactNode } from 'react';
import { popupStore, type PopupId, type PopupState } from './popupStore';

export function PopupProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function usePopupState(): PopupState {
  return useSyncExternalStore(popupStore.subscribe, popupStore.getState, popupStore.getState);
}

export function usePopupStore() {
  const state = usePopupState();

  const open = useCallback((id: PopupId, anchorEl: HTMLElement | null = null) => {
    popupStore.open(id, anchorEl);
  }, []);

  const toggle = useCallback((id: PopupId, anchorEl: HTMLElement | null = null) => {
    popupStore.toggle(id, anchorEl);
  }, []);

  const close = useCallback((id?: PopupId) => {
    popupStore.close(id);
  }, []);

  const closeAll = useCallback(() => {
    popupStore.closeAll();
  }, []);

  const isOpen = useCallback((id: PopupId) => state.activePopup === id, [state.activePopup]);

  const setOpen = useCallback((id: PopupId, next: boolean | ((prev: boolean) => boolean)) => {
    const prevBool = popupStore.isOpen(id);
    const resolved = typeof next === 'function' ? next(prevBool) : next;
    if (resolved) {
      popupStore.open(id, null);
    } else {
      popupStore.close(id);
    }
  }, []);

  return {
    activePopup: state.activePopup,
    anchorEl: state.anchorEl,
    open,
    toggle,
    close,
    closeAll,
    isOpen,
    setOpen,
  };
}
