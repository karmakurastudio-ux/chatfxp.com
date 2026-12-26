import type { ReactNode } from 'react';
import { LocaleProvider } from '../features/locale';
import { PopupProvider } from '../features/popups';
import { AuthProvider } from './AuthContext';
import { ChatProvider } from './ChatContext';
import { DataFeedProvider } from './DataFeedContext';
import { LocationProvider } from './LocationContext';
import { MediaPlayerProvider } from './MediaPlayerContext';
import { SocialProvider } from './SocialContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <PopupProvider>
        <AuthProvider>
          <LocationProvider>
            <DataFeedProvider>
              <SocialProvider>
                <MediaPlayerProvider>
                  <ChatProvider>{children}</ChatProvider>
                </MediaPlayerProvider>
              </SocialProvider>
            </DataFeedProvider>
          </LocationProvider>
        </AuthProvider>
      </PopupProvider>
    </LocaleProvider>
  );
}
