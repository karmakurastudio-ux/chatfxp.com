import type { MutableRefObject } from 'react';

export interface DockTriggerRefs {
  stocks: MutableRefObject<HTMLButtonElement | null>;
  news: MutableRefObject<HTMLButtonElement | null>;
  weather: MutableRefObject<HTMLButtonElement | null>;
  calendar: MutableRefObject<HTMLButtonElement | null>;
  music: MutableRefObject<HTMLButtonElement | null>;
  mobileMusic: MutableRefObject<HTMLButtonElement | null>;
  sounds: MutableRefObject<HTMLButtonElement | null>;
  pet: MutableRefObject<HTMLButtonElement | null>;
  themes: MutableRefObject<HTMLButtonElement | null>;
}
