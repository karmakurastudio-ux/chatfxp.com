const MY_NIGHTLIFE_CARD_KEY = 'chatfxp_my_nightlife_card_v1';

export interface MyNightlifeCardPrefs {
  moodId: string;
  vibeTags: string[];
  anthemTrackId: string;
  customTrackLabel: string;
  voiceIntroText: string;
  voiceDurationLabel: string;
  voiceAudioDataUrl?: string;
  checkedInVenue: string;
  checkedInCity: string;
  cityOverride: string;
  countryOverride: string;
}

export function loadMyNightlifeCardPrefs(
  fallbackCity: string,
  fallbackCountry: string,
): MyNightlifeCardPrefs {
  const defaults: MyNightlifeCardPrefs = {
    moodId: 'heading-out',
    vibeTags: ['רופטופ ונוף', 'קוקטיילים', 'טכנו ודיפ האוס'],
    anthemTrackId: 'anthem-1075-megamix',
    customTrackLabel: '',
    voiceIntroText: `יוצא/ת לערב טוב ב-${fallbackCity || 'תל אביב-יפו'} — מי פנוי לדרינק או המלצה שווה?`,
    voiceDurationLabel: '0:05',
    checkedInVenue: '',
    checkedInCity: fallbackCity || 'תל אביב-יפו',
    cityOverride: fallbackCity || 'תל אביב-יפו',
    countryOverride: fallbackCountry || 'ישראל',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(MY_NIGHTLIFE_CARD_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<MyNightlifeCardPrefs>;
    return {
      ...defaults,
      ...parsed,
      vibeTags:
        Array.isArray(parsed.vibeTags) && parsed.vibeTags.length > 0
          ? parsed.vibeTags
          : defaults.vibeTags,
    };
  } catch {
    return defaults;
  }
}

export function saveMyNightlifeCardPrefs(next: MyNightlifeCardPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MY_NIGHTLIFE_CARD_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}
