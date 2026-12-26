import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type BottomDockPopupId =
  | 'stocks'
  | 'news'
  | 'weather'
  | 'calendar'
  | 'sounds'
  | 'pet'
  | 'music'
  | 'themes'
  | 'install';

export type HeaderPopupId = 'notifications' | 'chat' | 'account';
export type DrawerId = 'hubs_drawer' | 'mobile_more' | 'mobile_chat' | 'dataBar';
export type ActivePopupId = BottomDockPopupId | HeaderPopupId | DrawerId;

export interface UIStoreContextValue {
  activePopup: ActivePopupId | null;
  popupAnchorEl: HTMLElement | null;
  drawerPinned: boolean;
  desktopChatDocked: boolean;
  openPopup: (id: ActivePopupId, anchorEl?: HTMLElement | null) => void;
  togglePopup: (id: ActivePopupId, anchorEl?: HTMLElement | null) => void;
  closePopup: (id?: ActivePopupId) => void;
  closeAllPopups: () => void;
  setDrawerPinned: (pinned: boolean | ((prev: boolean) => boolean)) => void;
  setDesktopChatDocked: (docked: boolean | ((prev: boolean) => boolean)) => void;
  isPopupOpen: (id: ActivePopupId) => boolean;
}

const UIStoreContext = createContext<UIStoreContextValue | null>(null);

/**
 * Single Source of Truth for popups, drawers, and dock overlays.
 * Guarantees at most ONE popup/drawer is open at a time and tracks its trigger element
 * so bottom-dock popups anchor directly above their trigger with zero background blur.
 */
export function UIStoreProvider({ children }: { children: ReactNode }) {
  const [activePopup, setActivePopup] = useState<ActivePopupId | null>(null);
  const [popupAnchorEl, setPopupAnchorEl] = useState<HTMLElement | null>(null);
  const [drawerPinned, setDrawerPinned] = useState(false);
  const [desktopChatDocked, setDesktopChatDocked] = useState(false);

  const openPopup = useCallback((id: ActivePopupId, anchorEl?: HTMLElement | null) => {
    setActivePopup(id);
    setPopupAnchorEl(anchorEl ?? null);
  }, []);

  const togglePopup = useCallback((id: ActivePopupId, anchorEl?: HTMLElement | null) => {
    setActivePopup((curr) => {
      if (curr === id && (!anchorEl || popupAnchorEl === anchorEl)) {
        setPopupAnchorEl(null);
        return null;
      }
      setPopupAnchorEl(anchorEl ?? null);
      return id;
    });
  }, [popupAnchorEl]);

  const closePopup = useCallback((id?: ActivePopupId) => {
    setActivePopup((curr) => {
      if (!id || curr === id) {
        setPopupAnchorEl(null);
        return null;
      }
      return curr;
    });
  }, []);

  const closeAllPopups = useCallback(() => {
    setActivePopup(null);
    setPopupAnchorEl(null);
  }, []);

  const isPopupOpen = useCallback(
    (id: ActivePopupId) => activePopup === id,
    [activePopup],
  );

  const value = useMemo<UIStoreContextValue>(
    () => ({
      activePopup,
      popupAnchorEl,
      drawerPinned,
      desktopChatDocked,
      openPopup,
      togglePopup,
      closePopup,
      closeAllPopups,
      setDrawerPinned,
      setDesktopChatDocked,
      isPopupOpen,
    }),
    [
      activePopup,
      popupAnchorEl,
      drawerPinned,
      desktopChatDocked,
      openPopup,
      togglePopup,
      closePopup,
      closeAllPopups,
      isPopupOpen,
    ],
  );

  return <UIStoreContext.Provider value={value}>{children}</UIStoreContext.Provider>;
}

export function useUIStore(): UIStoreContextValue {
  const ctx = useContext(UIStoreContext);
  if (!ctx) {
    throw new Error('useUIStore must be used inside <UIStoreProvider>');
  }
  return ctx;
}
