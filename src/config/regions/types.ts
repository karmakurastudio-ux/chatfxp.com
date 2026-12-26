export type RegionCode = 'IL' | 'US';

export interface RegionFeatureFlags {
  dailyPasuk: boolean;
  shidduch: boolean;
  hebrewCalendar: boolean;
  shabbatZmanim: boolean;
  idfSoldierHooks: boolean;
  israeliRss: boolean;
  israeliAffiliates: boolean;
}

export interface RegionStrings {
  brandTagline: string;
  regionLabel: string;
  switchRegionTooltip: string;
  tabs: {
    home: string;
    homeFull: string;
    forum: string;
    forumFull: string;
    video: string;
    videoFull: string;
    news: string;
    newsFull: string;
    games: string;
    gamesFull: string;
  };
  nav: {
    allHubs: string;
    openMenu: string;
    close: string;
    createPost: string;
    chatAndVideo: string;
    notifications: string;
    notificationsTitle: string;
    notificationsEmpty: string;
    markAllRead: string;
    account: string;
    inbox: string;
    more: string;
    onlineNow: string;
  };
  dock: {
    stocks: string;
    news: string;
    weather: string;
    calendar: string;
    music: string;
    sounds: string;
    soundsActive: string;
    pet: string;
    themes: string;
    install: string;
  };
  popups: {
    stocksTitle: string;
    newsTitle: string;
    weatherTitle: string;
    calendarTitle: string;
    stocksTab: string;
    cryptoTab: string;
    newsTab: string;
    cultureTab: string;
    startTopic: string;
    refresh: string;
    emptyNews: string;
    emptyQuotes: string;
    noEvents: string;
  };
  feed: {
    forYouTitle: string;
    forYouSubtitle: string;
    exploreHubs: string;
  };
}

export interface RegionPack {
  code: RegionCode;
  name: string;
  nativeName: string;
  flag: string;
  language: 'he' | 'en';
  locale: string;
  dir: 'rtl' | 'ltr';
  timeZone: string;
  currency: 'ILS' | 'USD';
  currencySymbol: string;
  defaultCity: string;
  defaultCountryLabel: string;
  rssRegion: 'il' | 'global';
  affiliatesPackId: string;
  features: RegionFeatureFlags;
  strings: RegionStrings;
}
