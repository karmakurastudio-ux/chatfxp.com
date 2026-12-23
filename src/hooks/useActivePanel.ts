import { useCallback, useState } from 'react';

export type ActivePanelId = 'none' | 'music' | 'drawer' | 'dataBar' | 'chat' | 'mail';

/**
 * Lightweight Single-Active-Floating-Window manager.
 * Guarantees that opening any floating panel, drawer, or bottom sheet
 * automatically closes the previously open one so windows never stack.
 */
export function useActivePanel(initial: ActivePanelId = 'none') {
  const [activePanel, setActivePanel] = useState<ActivePanelId>(initial);

  const openPanel = useCallback((panel: ActivePanelId) => {
    setActivePanel(panel);
  }, []);

  const togglePanel = useCallback((panel: Exclude<ActivePanelId, 'none'>) => {
    setActivePanel((prev) => (prev === panel ? 'none' : panel));
  }, []);

  const closePanel = useCallback((panel?: ActivePanelId) => {
    setActivePanel((prev) => {
      if (!panel || prev === panel) return 'none';
      return prev;
    });
  }, []);

  const closeAllPanels = useCallback(() => {
    setActivePanel('none');
  }, []);

  return {
    activePanel,
    openPanel,
    togglePanel,
    closePanel,
    closeAllPanels,
  };
}
