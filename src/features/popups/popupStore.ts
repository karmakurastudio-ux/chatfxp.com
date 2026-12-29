/**
 * Single Popup Store IDs — guarantees strict mutual exclusion across all
 * floating popovers, top-bar dropdowns, bottom-bar info popups, mobile sheets,
 * and quick modals so two popups can never stack or overlap.
 */
export type BottomInfoPopupId = 'stocks' | 'forex' | 'news' | 'weather' | 'calendar';

export type PopupId =
  | 'music'
  | 'sounds'
  | 'pet'
  | 'themes'
  | 'install'
  | BottomInfoPopupId
  | 'messenger'
  | 'notifications'
  | 'account'
  | 'mobileMore'
  | 'moreNav'
  | 'composer'
  | 'login'
  | 'qrApprove';

export interface PopupState {
  activePopup: PopupId | null;
  anchorEl: HTMLElement | null;
}

type PopupListener = (state: PopupState) => void;

const INITIAL_POPUP_STATE: PopupState = {
  activePopup: null,
  anchorEl: null,
};

let currentState: PopupState = INITIAL_POPUP_STATE;
const listeners = new Set<PopupListener>();

function emit(): void {
  for (const listener of listeners) {
    listener(currentState);
  }
}

export const popupStore = {
  getState(): PopupState {
    return currentState;
  },

  subscribe(listener: PopupListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  open(id: PopupId, anchorEl: HTMLElement | null = null): void {
    if (currentState.activePopup === id && currentState.anchorEl === anchorEl) return;
    currentState = { activePopup: id, anchorEl };
    emit();
  },

  toggle(id: PopupId, anchorEl: HTMLElement | null = null): void {
    const sameAnchor =
      anchorEl === null || anchorEl === undefined || currentState.anchorEl === anchorEl;
    if (currentState.activePopup === id && sameAnchor) {
      currentState = INITIAL_POPUP_STATE;
    } else {
      currentState = { activePopup: id, anchorEl };
    }
    emit();
  },

  close(id?: PopupId): void {
    if (currentState.activePopup === null) return;
    if (id && currentState.activePopup !== id) return;
    currentState = INITIAL_POPUP_STATE;
    emit();
  },

  closeAll(): void {
    if (currentState.activePopup === null && currentState.anchorEl === null) return;
    currentState = INITIAL_POPUP_STATE;
    emit();
  },

  isOpen(id: PopupId): boolean {
    return currentState.activePopup === id;
  },
};

export function isBottomInfoPopupId(id: PopupId | null): id is BottomInfoPopupId {
  return id === 'stocks' || id === 'forex' || id === 'news' || id === 'weather' || id === 'calendar';
}
