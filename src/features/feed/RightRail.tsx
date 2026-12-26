import type { ReactNode } from 'react';
import { useLocale } from '../../core/locale/LocaleContext';
import { useUIStore } from '../../core/store/useUIStore';

export interface RightRailProps {
  chatDrawerOpen: boolean;
  onCloseMobileChat: () => void;
  renderChatPanel: (isMobile: boolean) => ReactNode;
}

/**
 * Single canonical End-Side Docked Live Chat Rail (Desktop) + Slide-Over Chat Drawer (Mobile).
 * Uses logical CSS (`end-0`, `border-s`) so it mirrors naturally between RTL (IL) and LTR (US).
 */
export function RightRail({
  chatDrawerOpen,
  onCloseMobileChat,
  renderChatPanel,
}: RightRailProps) {
  const { region, dir } = useLocale();
  const isEn = region.language === 'en';
  const { desktopChatDocked } = useUIStore();

  return (
    <>
      {desktopChatDocked && (
        <aside
          dir={dir}
          aria-label={isEn ? 'Live Chat' : 'צ׳אט חי'}
          className="hidden md:flex flex-col fixed end-0 top-[60px] lg:top-[66px] bottom-[60px] lg:bottom-[64px] z-35 w-[352px] bg-[var(--surface-elevated)] border-s border-[var(--border)] shadow-2xl overflow-hidden"
        >
          <div className="flex-1 min-h-0 overflow-hidden">{renderChatPanel(false)}</div>
        </aside>
      )}

      {chatDrawerOpen && (
        <div
          dir={dir}
          className="fixed inset-0 z-40 md:hidden bg-slate-950/45 flex justify-end"
          onClick={onCloseMobileChat}
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Live Chat' : 'צ׳אט חי'}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--surface-elevated)] border-s border-[var(--border)] w-full sm:w-[400px] h-dvh flex flex-col overflow-hidden"
          >
            {renderChatPanel(true)}
          </div>
        </div>
      )}
    </>
  );
}
