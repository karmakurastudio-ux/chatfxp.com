// Auto-ingested public directory from https://laila-nightlife.com/cities
// Refreshed live at runtime via /api/nightlife/laila-cities with this snapshot as instant fallback.

export interface LailaCityEntry {
  slug: string;
  nameHe: string;
  regionId: string;
  regionNameHe: string;
  venuesCount: number;
  eventsCount: number;
  venuesUrl: string;
  eventsUrl: string | null;
}

export interface LailaRegionGroup {
  id: string;
  nameHe: string;
  url: string;
  citiesCount: number;
  totalVenues: number;
  totalEvents: number;
  cities: LailaCityEntry[];
}

export interface LailaVenueEntry {
  slug: string;
  nameHe: string;
  categoryHe: string;
  hoursHe: string;
  addressHe: string;
  logoUrl: string;
  verified: boolean;
  lat: number | null;
  lng: number | null;
  url: string;
}

export interface LailaCitiesPayload {
  source: string;
  fetchedAt: string;
  live: boolean;
  totalRegions: number;
  totalCities: number;
  totalVenues: number;
  totalEvents: number;
  regions: LailaRegionGroup[];
}

export const LAILA_CITIES_SNAPSHOT: LailaCitiesPayload = {
  "source": "https://laila-nightlife.com/cities",
  "fetchedAt": "2026-12-12T15:46:38.360Z",
  "live": false,
  "totalRegions": 4,
  "totalCities": 152,
  "totalVenues": 1107,
  "totalEvents": 914,
  "regions": [
    {
      "id": "gush-dan",
      "nameHe": "גוש דן והשרון",
      "url": "https://laila-nightlife.com/venues/region/gush-dan",
      "citiesCount": 46,
      "totalVenues": 597,
      "totalEvents": 538,
      "cities": [
        {
          "slug": "tel-aviv-yafo",
          "nameHe": "תל אביב",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 275,
          "eventsCount": 338,
          "venuesUrl": "https://laila-nightlife.com/venues/tel-aviv-yafo",
          "eventsUrl": "https://laila-nightlife.com/events/tel-aviv-yafo"
        },
        {
          "slug": "rishon-lezion",
          "nameHe": "ראשון לציון",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 47,
          "eventsCount": 25,
          "venuesUrl": "https://laila-nightlife.com/venues/rishon-lezion",
          "eventsUrl": "https://laila-nightlife.com/events/rishon-lezion"
        },
        {
          "slug": "netanya",
          "nameHe": "נתניה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 27,
          "eventsCount": 8,
          "venuesUrl": "https://laila-nightlife.com/venues/netanya",
          "eventsUrl": "https://laila-nightlife.com/events/netanya"
        },
        {
          "slug": "herzliya",
          "nameHe": "הרצליה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 24,
          "eventsCount": 13,
          "venuesUrl": "https://laila-nightlife.com/venues/herzliya",
          "eventsUrl": "https://laila-nightlife.com/events/herzliya"
        },
        {
          "slug": "petah-tikva",
          "nameHe": "פתח תקווה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 23,
          "eventsCount": 19,
          "venuesUrl": "https://laila-nightlife.com/venues/petah-tikva",
          "eventsUrl": "https://laila-nightlife.com/events/petah-tikva"
        },
        {
          "slug": "ramat-gan",
          "nameHe": "רמת גן",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 20,
          "eventsCount": 6,
          "venuesUrl": "https://laila-nightlife.com/venues/ramat-gan",
          "eventsUrl": "https://laila-nightlife.com/events/ramat-gan"
        },
        {
          "slug": "rehovot",
          "nameHe": "רחובות",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 20,
          "eventsCount": 8,
          "venuesUrl": "https://laila-nightlife.com/venues/rehovot",
          "eventsUrl": "https://laila-nightlife.com/events/rehovot"
        },
        {
          "slug": "pardes-hanna-karkur",
          "nameHe": "פרדס חנה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 17,
          "eventsCount": 31,
          "venuesUrl": "https://laila-nightlife.com/venues/pardes-hanna-karkur",
          "eventsUrl": "https://laila-nightlife.com/events/pardes-hanna-karkur"
        },
        {
          "slug": "raanana",
          "nameHe": "רעננה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 17,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/raanana",
          "eventsUrl": null
        },
        {
          "slug": "givatayim",
          "nameHe": "גבעתיים",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 16,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/givatayim",
          "eventsUrl": null
        },
        {
          "slug": "hod-hasharon",
          "nameHe": "הוד השרון",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 13,
          "eventsCount": 37,
          "venuesUrl": "https://laila-nightlife.com/venues/hod-hasharon",
          "eventsUrl": "https://laila-nightlife.com/events/hod-hasharon"
        },
        {
          "slug": "kfar-saba",
          "nameHe": "כפר סבא",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 13,
          "eventsCount": 10,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-saba",
          "eventsUrl": "https://laila-nightlife.com/events/kfar-saba"
        },
        {
          "slug": "holon",
          "nameHe": "חולון",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 12,
          "eventsCount": 7,
          "venuesUrl": "https://laila-nightlife.com/venues/holon",
          "eventsUrl": "https://laila-nightlife.com/events/holon"
        },
        {
          "slug": "bat-yam",
          "nameHe": "בת ים",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 11,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/bat-yam",
          "eventsUrl": null
        },
        {
          "slug": "ramat-hasharon",
          "nameHe": "רמת השרון",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 9,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ramat-hasharon",
          "eventsUrl": null
        },
        {
          "slug": "hadera",
          "nameHe": "חדרה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 6,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/hadera",
          "eventsUrl": null
        },
        {
          "slug": "even-yehuda",
          "nameHe": "אבן יהודה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 4,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/even-yehuda",
          "eventsUrl": null
        },
        {
          "slug": "ness-ziona",
          "nameHe": "נס ציונה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 4,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ness-ziona",
          "eventsUrl": null
        },
        {
          "slug": "rosh-haayin",
          "nameHe": "ראש העין",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 4,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/rosh-haayin",
          "eventsUrl": null
        },
        {
          "slug": "gedera",
          "nameHe": "גדרה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 3,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/gedera",
          "eventsUrl": null
        },
        {
          "slug": "givat-brenner",
          "nameHe": "גבעת ברנר",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 3,
          "eventsCount": 6,
          "venuesUrl": "https://laila-nightlife.com/venues/givat-brenner",
          "eventsUrl": "https://laila-nightlife.com/events/givat-brenner"
        },
        {
          "slug": "kfar-vitkin",
          "nameHe": "כפר ויתקין",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 3,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-vitkin",
          "eventsUrl": null
        },
        {
          "slug": "yavne",
          "nameHe": "יבנה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/yavne",
          "eventsUrl": null
        },
        {
          "slug": "yehud-monosson",
          "nameHe": "יהוד",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 2,
          "eventsCount": 23,
          "venuesUrl": "https://laila-nightlife.com/venues/yehud-monosson",
          "eventsUrl": "https://laila-nightlife.com/events/yehud-monosson"
        },
        {
          "slug": "ariel",
          "nameHe": "אריאל",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ariel",
          "eventsUrl": null
        },
        {
          "slug": "beer-yaakov",
          "nameHe": "באר יעקב",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/beer-yaakov",
          "eventsUrl": null
        },
        {
          "slug": "beit-dagan",
          "nameHe": "צומת בית דגן",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/beit-dagan",
          "eventsUrl": null
        },
        {
          "slug": "bnei-dror",
          "nameHe": "בני דרור",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/bnei-dror",
          "eventsUrl": null
        },
        {
          "slug": "bnei-zion",
          "nameHe": "בני ציון",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/bnei-zion",
          "eventsUrl": null
        },
        {
          "slug": "gan-yavne",
          "nameHe": "גן יבנה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/gan-yavne",
          "eventsUrl": null
        },
        {
          "slug": "givat-haim-ihud",
          "nameHe": "גבעת חיים איחוד",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/givat-haim-ihud",
          "eventsUrl": null
        },
        {
          "slug": "hamaapil",
          "nameHe": "המעפיל",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/hamaapil",
          "eventsUrl": null
        },
        {
          "slug": "kadima-zoran",
          "nameHe": "קדימה צורן",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kadima-zoran",
          "eventsUrl": null
        },
        {
          "slug": "kfar-hess",
          "nameHe": "כפר הס",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-hess",
          "eventsUrl": null
        },
        {
          "slug": "kiryat-ono",
          "nameHe": "קריית אונו",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 3,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-ono",
          "eventsUrl": "https://laila-nightlife.com/events/kiryat-ono"
        },
        {
          "slug": "lehavot-haviva",
          "nameHe": "להבות חביבה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/lehavot-haviva",
          "eventsUrl": null
        },
        {
          "slug": "lod",
          "nameHe": "לוד",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/lod",
          "eventsUrl": null
        },
        {
          "slug": "neve-yarak",
          "nameHe": "נווה ירק",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 4,
          "venuesUrl": "https://laila-nightlife.com/venues/neve-yarak",
          "eventsUrl": "https://laila-nightlife.com/events/neve-yarak"
        },
        {
          "slug": "nordia",
          "nameHe": "נורדיה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/nordia",
          "eventsUrl": null
        },
        {
          "slug": "pardesiya",
          "nameHe": "פרדסיה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/pardesiya",
          "eventsUrl": null
        },
        {
          "slug": "ramla",
          "nameHe": "רמלה",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ramla",
          "eventsUrl": null
        },
        {
          "slug": "rishpon",
          "nameHe": "רישפון",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/rishpon",
          "eventsUrl": null
        },
        {
          "slug": "shefayim",
          "nameHe": "שפיים",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/shefayim",
          "eventsUrl": null
        },
        {
          "slug": "srigim",
          "nameHe": "שריגים לי און",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/srigim",
          "eventsUrl": null
        },
        {
          "slug": "tel-mond",
          "nameHe": "תל מונד",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/tel-mond",
          "eventsUrl": null
        },
        {
          "slug": "tnuvot",
          "nameHe": "אזור התעשייה תנובות",
          "regionId": "gush-dan",
          "regionNameHe": "גוש דן והשרון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/tnuvot",
          "eventsUrl": null
        }
      ]
    },
    {
      "id": "north",
      "nameHe": "הצפון",
      "url": "https://laila-nightlife.com/venues/region/north",
      "citiesCount": 74,
      "totalVenues": 242,
      "totalEvents": 136,
      "cities": [
        {
          "slug": "haifa",
          "nameHe": "חיפה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 100,
          "eventsCount": 94,
          "venuesUrl": "https://laila-nightlife.com/venues/haifa",
          "eventsUrl": "https://laila-nightlife.com/events/haifa"
        },
        {
          "slug": "zichron-yaakov",
          "nameHe": "זכרון יעקב",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 11,
          "eventsCount": 4,
          "venuesUrl": "https://laila-nightlife.com/venues/zichron-yaakov",
          "eventsUrl": "https://laila-nightlife.com/events/zichron-yaakov"
        },
        {
          "slug": "nahariya",
          "nameHe": "נהריה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 10,
          "eventsCount": 5,
          "venuesUrl": "https://laila-nightlife.com/venues/nahariya",
          "eventsUrl": "https://laila-nightlife.com/events/nahariya"
        },
        {
          "slug": "karmiel",
          "nameHe": "כרמיאל",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 9,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/karmiel",
          "eventsUrl": null
        },
        {
          "slug": "safed",
          "nameHe": "צפת",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 6,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/safed",
          "eventsUrl": null
        },
        {
          "slug": "kiryat-tivon",
          "nameHe": "קריית טבעון",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 5,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-tivon",
          "eventsUrl": null
        },
        {
          "slug": "ramat-yishai",
          "nameHe": "רמת ישי",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 5,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ramat-yishai",
          "eventsUrl": null
        },
        {
          "slug": "afula",
          "nameHe": "עפולה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 4,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/afula",
          "eventsUrl": null
        },
        {
          "slug": "binyamina",
          "nameHe": "בנימינה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 4,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/binyamina",
          "eventsUrl": null
        },
        {
          "slug": "caesarea",
          "nameHe": "קיסריה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 4,
          "eventsCount": 10,
          "venuesUrl": "https://laila-nightlife.com/venues/caesarea",
          "eventsUrl": "https://laila-nightlife.com/events/caesarea"
        },
        {
          "slug": "rosh-pinna",
          "nameHe": "ראש פינה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 4,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/rosh-pinna",
          "eventsUrl": null
        },
        {
          "slug": "miilya",
          "nameHe": "מעיליא",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 3,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/miilya",
          "eventsUrl": null
        },
        {
          "slug": "nof-hagalil",
          "nameHe": "נוף הגליל",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 3,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/nof-hagalil",
          "eventsUrl": null
        },
        {
          "slug": "tiberias",
          "nameHe": "טבריה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 3,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/tiberias",
          "eventsUrl": null
        },
        {
          "slug": "acre",
          "nameHe": "עכו",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/acre",
          "eventsUrl": null
        },
        {
          "slug": "ein-hashofet",
          "nameHe": "עין השופט",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 6,
          "venuesUrl": "https://laila-nightlife.com/venues/ein-hashofet",
          "eventsUrl": "https://laila-nightlife.com/events/ein-hashofet"
        },
        {
          "slug": "ein-zivan",
          "nameHe": "עין זיוון",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ein-zivan",
          "eventsUrl": null
        },
        {
          "slug": "fassuta",
          "nameHe": "פסוטה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/fassuta",
          "eventsUrl": null
        },
        {
          "slug": "hagoshrim",
          "nameHe": "קיבוץ הגושרים",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/hagoshrim",
          "eventsUrl": null
        },
        {
          "slug": "kfar-yasif",
          "nameHe": "כפר יאסיף",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-yasif",
          "eventsUrl": null
        },
        {
          "slug": "kiryat-ata",
          "nameHe": "קרית אתא",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-ata",
          "eventsUrl": null
        },
        {
          "slug": "maalot-tarshiha",
          "nameHe": "מעלות תרשיחא",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/maalot-tarshiha",
          "eventsUrl": null
        },
        {
          "slug": "majdal-shams",
          "nameHe": "מג׳דל שמס",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/majdal-shams",
          "eventsUrl": null
        },
        {
          "slug": "merom-golan",
          "nameHe": "מרום גולן",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/merom-golan",
          "eventsUrl": null
        },
        {
          "slug": "nazareth",
          "nameHe": "נצרת",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/nazareth",
          "eventsUrl": null
        },
        {
          "slug": "en-ya-aqov",
          "nameHe": "עין יעקב",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/en-ya-aqov",
          "eventsUrl": null
        },
        {
          "slug": "afikim",
          "nameHe": "אפיקים",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/afikim",
          "eventsUrl": null
        },
        {
          "slug": "alonei-abba",
          "nameHe": "אלוני אבא",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/alonei-abba",
          "eventsUrl": null
        },
        {
          "slug": "amiad",
          "nameHe": "עמיעד",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/amiad",
          "eventsUrl": null
        },
        {
          "slug": "amir",
          "nameHe": "קיבוץ עמיר",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/amir",
          "eventsUrl": null
        },
        {
          "slug": "beit-hillel",
          "nameHe": "בית הלל",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/beit-hillel",
          "eventsUrl": null
        },
        {
          "slug": "beit-shean",
          "nameHe": "בית שאן",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/beit-shean",
          "eventsUrl": null
        },
        {
          "slug": "binyamina-givat-ada",
          "nameHe": "גבעת עדה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/binyamina-givat-ada",
          "eventsUrl": null
        },
        {
          "slug": "buqata",
          "nameHe": "בוקעאתא",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/buqata",
          "eventsUrl": null
        },
        {
          "slug": "dan",
          "nameHe": "דן",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/dan",
          "eventsUrl": null
        },
        {
          "slug": "degania-bet",
          "nameHe": "עמק הירדן",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/degania-bet",
          "eventsUrl": null
        },
        {
          "slug": "eilon",
          "nameHe": "אילון",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/eilon",
          "eventsUrl": null
        },
        {
          "slug": "el-rom",
          "nameHe": "קיבוץ אל רום",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/el-rom",
          "eventsUrl": null
        },
        {
          "slug": "geshur",
          "nameHe": "גשור",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/geshur",
          "eventsUrl": null
        },
        {
          "slug": "givat-yoav",
          "nameHe": "גבעת יואב",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/givat-yoav",
          "eventsUrl": null
        },
        {
          "slug": "hamadia",
          "nameHe": "חמדיה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 4,
          "venuesUrl": "https://laila-nightlife.com/venues/hamadia",
          "eventsUrl": "https://laila-nightlife.com/events/hamadia"
        },
        {
          "slug": "hayogev",
          "nameHe": "היוגב",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/hayogev",
          "eventsUrl": null
        },
        {
          "slug": "hazorea",
          "nameHe": "קיבוץ הזורע",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 3,
          "venuesUrl": "https://laila-nightlife.com/venues/hazorea",
          "eventsUrl": "https://laila-nightlife.com/events/hazorea"
        },
        {
          "slug": "jish",
          "nameHe": "ג׳ש (גוש חלב)",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/jish",
          "eventsUrl": null
        },
        {
          "slug": "katzrin",
          "nameHe": "קצרין",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/katzrin",
          "eventsUrl": null
        },
        {
          "slug": "kfar-giladi",
          "nameHe": "כפר גלעדי",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-giladi",
          "eventsUrl": null
        },
        {
          "slug": "kfar-hanassi",
          "nameHe": "כפר הנשיא",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-hanassi",
          "eventsUrl": null
        },
        {
          "slug": "kfar-haruv",
          "nameHe": "כפר חרוב",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-haruv",
          "eventsUrl": null
        },
        {
          "slug": "kfar-ruppin",
          "nameHe": "כפר רופין",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-ruppin",
          "eventsUrl": null
        },
        {
          "slug": "kfar-tavor",
          "nameHe": "כפר תבור",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-tavor",
          "eventsUrl": null
        },
        {
          "slug": "kidmat-tzvi",
          "nameHe": "קדמת צבי",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kidmat-tzvi",
          "eventsUrl": null
        },
        {
          "slug": "kiryat-bialik",
          "nameHe": "קרית ביאליק",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-bialik",
          "eventsUrl": null
        },
        {
          "slug": "kiryat-motzkin",
          "nameHe": "קרית מוצקין",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-motzkin",
          "eventsUrl": null
        },
        {
          "slug": "kiryat-shmona",
          "nameHe": "קריית שמונה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-shmona",
          "eventsUrl": null
        },
        {
          "slug": "kiryat-yam",
          "nameHe": "קרית ים",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-yam",
          "eventsUrl": null
        },
        {
          "slug": "kvutzat-kinneret",
          "nameHe": "קבוצת כנרת",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kvutzat-kinneret",
          "eventsUrl": null
        },
        {
          "slug": "manof",
          "nameHe": "משגב",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/manof",
          "eventsUrl": null
        },
        {
          "slug": "masada",
          "nameHe": "מסעדה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/masada",
          "eventsUrl": null
        },
        {
          "slug": "merhavia",
          "nameHe": "מרחביה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/merhavia",
          "eventsUrl": null
        },
        {
          "slug": "metula",
          "nameHe": "מטולה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/metula",
          "eventsUrl": null
        },
        {
          "slug": "migdal-tefen",
          "nameHe": "אזור התעשייה מגדל תפן",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/migdal-tefen",
          "eventsUrl": null
        },
        {
          "slug": "mizra",
          "nameHe": "מזרע",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/mizra",
          "eventsUrl": null
        },
        {
          "slug": "moran",
          "nameHe": "מורן",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/moran",
          "eventsUrl": null
        },
        {
          "slug": "nahalal",
          "nameHe": "נהלל",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/nahalal",
          "eventsUrl": null
        },
        {
          "slug": "natur",
          "nameHe": "נטור",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/natur",
          "eventsUrl": null
        },
        {
          "slug": "neot-mordechai",
          "nameHe": "קיבוץ נאות מרדכי",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/neot-mordechai",
          "eventsUrl": null
        },
        {
          "slug": "or-akiva",
          "nameHe": "אור עקיבא",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/or-akiva",
          "eventsUrl": null
        },
        {
          "slug": "ortal",
          "nameHe": "אורטל",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ortal",
          "eventsUrl": null
        },
        {
          "slug": "ramat-hashofet",
          "nameHe": "קיבוץ רמת השופט",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ramat-hashofet",
          "eventsUrl": null
        },
        {
          "slug": "rameh",
          "nameHe": "ראמה",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/rameh",
          "eventsUrl": null
        },
        {
          "slug": "shavei-tzion",
          "nameHe": "שבי ציון",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 10,
          "venuesUrl": "https://laila-nightlife.com/venues/shavei-tzion",
          "eventsUrl": "https://laila-nightlife.com/events/shavei-tzion"
        },
        {
          "slug": "upper-galilee-regional-council",
          "nameHe": "מועצה אזורית הגליל העליון",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/upper-galilee-regional-council",
          "eventsUrl": null
        },
        {
          "slug": "yehi-am",
          "nameHe": "יחיעם",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/yehi-am",
          "eventsUrl": null
        },
        {
          "slug": "yokneam",
          "nameHe": "יקנעם",
          "regionId": "north",
          "regionNameHe": "הצפון",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/yokneam",
          "eventsUrl": null
        }
      ]
    },
    {
      "id": "jerusalem-area",
      "nameHe": "ירושלים והסביבה",
      "url": "https://laila-nightlife.com/venues/region/jerusalem-area",
      "citiesCount": 9,
      "totalVenues": 102,
      "totalEvents": 130,
      "cities": [
        {
          "slug": "jerusalem",
          "nameHe": "ירושלים",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 77,
          "eventsCount": 108,
          "venuesUrl": "https://laila-nightlife.com/venues/jerusalem",
          "eventsUrl": "https://laila-nightlife.com/events/jerusalem"
        },
        {
          "slug": "modiin",
          "nameHe": "מודיעין",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 14,
          "eventsCount": 22,
          "venuesUrl": "https://laila-nightlife.com/venues/modiin",
          "eventsUrl": "https://laila-nightlife.com/events/modiin"
        },
        {
          "slug": "kiryat-anavim",
          "nameHe": "קריית ענבים",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 3,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kiryat-anavim",
          "eventsUrl": null
        },
        {
          "slug": "beit-shemesh",
          "nameHe": "בית שמש",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/beit-shemesh",
          "eventsUrl": null
        },
        {
          "slug": "megilot-dead-sea-regional-council",
          "nameHe": "מועצה אזורית מגילות ים המלח",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/megilot-dead-sea-regional-council",
          "eventsUrl": null
        },
        {
          "slug": "har-tuv",
          "nameHe": "הר טוב",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/har-tuv",
          "eventsUrl": null
        },
        {
          "slug": "mevaseret-zion",
          "nameHe": "מבשרת ציון",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/mevaseret-zion",
          "eventsUrl": null
        },
        {
          "slug": "shoresh",
          "nameHe": "שורש",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/shoresh",
          "eventsUrl": null
        },
        {
          "slug": "tzur-hadassah",
          "nameHe": "צור הדסה",
          "regionId": "jerusalem-area",
          "regionNameHe": "ירושלים והסביבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/tzur-hadassah",
          "eventsUrl": null
        }
      ]
    },
    {
      "id": "south",
      "nameHe": "הדרום והערבה",
      "url": "https://laila-nightlife.com/venues/region/south",
      "citiesCount": 23,
      "totalVenues": 166,
      "totalEvents": 110,
      "cities": [
        {
          "slug": "eilat",
          "nameHe": "אילת",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 58,
          "eventsCount": 27,
          "venuesUrl": "https://laila-nightlife.com/venues/eilat",
          "eventsUrl": "https://laila-nightlife.com/events/eilat"
        },
        {
          "slug": "beersheba",
          "nameHe": "באר שבע",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 45,
          "eventsCount": 51,
          "venuesUrl": "https://laila-nightlife.com/venues/beersheba",
          "eventsUrl": "https://laila-nightlife.com/events/beersheba"
        },
        {
          "slug": "ashdod",
          "nameHe": "אשדוד",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 21,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ashdod",
          "eventsUrl": null
        },
        {
          "slug": "ashkelon",
          "nameHe": "אשקלון",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 12,
          "eventsCount": 5,
          "venuesUrl": "https://laila-nightlife.com/venues/ashkelon",
          "eventsUrl": "https://laila-nightlife.com/events/ashkelon"
        },
        {
          "slug": "mitzpe-ramon",
          "nameHe": "מצפה רמון",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 4,
          "eventsCount": 27,
          "venuesUrl": "https://laila-nightlife.com/venues/mitzpe-ramon",
          "eventsUrl": "https://laila-nightlife.com/events/mitzpe-ramon"
        },
        {
          "slug": "sderot",
          "nameHe": "שדרות",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 3,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/sderot",
          "eventsUrl": null
        },
        {
          "slug": "arad",
          "nameHe": "ערד",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/arad",
          "eventsUrl": null
        },
        {
          "slug": "dimona",
          "nameHe": "דימונה",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/dimona",
          "eventsUrl": null
        },
        {
          "slug": "ein-yahav",
          "nameHe": "עין יהב",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ein-yahav",
          "eventsUrl": null
        },
        {
          "slug": "netivot",
          "nameHe": "נתיבות",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/netivot",
          "eventsUrl": null
        },
        {
          "slug": "nir-am",
          "nameHe": "ניר עם",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/nir-am",
          "eventsUrl": null
        },
        {
          "slug": "ofakim",
          "nameHe": "אופקים",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 2,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/ofakim",
          "eventsUrl": null
        },
        {
          "slug": "beit-yanai",
          "nameHe": "בית ינאי",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/beit-yanai",
          "eventsUrl": null
        },
        {
          "slug": "hatzerim",
          "nameHe": "קיבוץ חצרים",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/hatzerim",
          "eventsUrl": null
        },
        {
          "slug": "kfar-haim",
          "nameHe": "כפר חיים",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kfar-haim",
          "eventsUrl": null
        },
        {
          "slug": "kibbutz-revivim",
          "nameHe": "קיבוץ רביבים",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/kibbutz-revivim",
          "eventsUrl": null
        },
        {
          "slug": "meishar",
          "nameHe": "מישר",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/meishar",
          "eventsUrl": null
        },
        {
          "slug": "midreshet-ben-gurion",
          "nameHe": "מדרשת בן גוריון",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/midreshet-ben-gurion",
          "eventsUrl": null
        },
        {
          "slug": "mikhmoret",
          "nameHe": "מכמורת",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/mikhmoret",
          "eventsUrl": null
        },
        {
          "slug": "reim",
          "nameHe": "רעים",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/reim",
          "eventsUrl": null
        },
        {
          "slug": "tamar-regional-council",
          "nameHe": "מועצה אזורית תמר",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/tamar-regional-council",
          "eventsUrl": null
        },
        {
          "slug": "tlalim",
          "nameHe": "טללים",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/tlalim",
          "eventsUrl": null
        },
        {
          "slug": "yeruham",
          "nameHe": "ירוחם",
          "regionId": "south",
          "regionNameHe": "הדרום והערבה",
          "venuesCount": 1,
          "eventsCount": 0,
          "venuesUrl": "https://laila-nightlife.com/venues/yeruham",
          "eventsUrl": null
        }
      ]
    }
  ]
};
