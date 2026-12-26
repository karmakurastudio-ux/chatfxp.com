import type { ReactNode } from 'react';
import { LocaleProvider } from '../core/locale/LocaleContext';
import { UIStoreProvider } from '../core/store/useUIStore';
import { AuthProvider } from './AuthContext';
import { ChatProvider } from './ChatContext';
import { DataFeedProvider } from './DataFeedContext';
import { LocationProvider } from './LocationContext';
import { MediaPlayerProvider } from './MediaPlayerContext';
import { SocialProvider } from './SocialContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <UIStoreProvider>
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
      </UIStoreProvider>
    </LocaleProvider>
  );
}
