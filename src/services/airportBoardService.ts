export type AirportIataCode = 'TLV' | 'ETM' | 'HFA' | 'SDV';

export type FlightBoardDirection = 'arrivals' | 'departures';

export type FlightStatusKind = 'on_time' | 'boarding' | 'landed' | 'departed' | 'delayed';

export interface AirportSpec {
  iata: AirportIataCode;
  labelHe: string;
  shortHe: string;
  cityHe: string;
  lat: number;
  lon: number;
  radarZoom: number;
}

export interface AirportFlightRow {
  id: string;
  flightNumber: string;
  airline: string;
  cityHe: string;
  cityIata: string;
  scheduledTime: string;
  estimatedTime: string;
  terminal: string;
  statusKind: FlightStatusKind;
  statusLabelHe: string;
}

export interface AirportBoardResponse {
  iata: AirportIataCode;
  airport: AirportSpec;
  dateIso: string;
  updatedAtHHMM: string;
  arrivals: AirportFlightRow[];
  departures: AirportFlightRow[];
  sourceNoteHe: string;
}

export const ISRAEL_AIRPORTS: readonly AirportSpec[] = [
  {
    iata: 'TLV',
    labelHe: 'TLV - בן גוריון',
    shortHe: 'בן גוריון',
    cityHe: 'תל אביב / לוד',
    lat: 32.0055,
    lon: 34.8854,
    radarZoom: 8,
  },
  {
    iata: 'ETM',
    labelHe: 'ETM - רמון',
    shortHe: 'רמון אילת',
    cityHe: 'אילת / תמנע',
    lat: 29.7237,
    lon: 35.0114,
    radarZoom: 9,
  },
  {
    iata: 'HFA',
    labelHe: 'HFA - חיפה',
    shortHe: 'חיפה',
    cityHe: 'חיפה',
    lat: 32.8094,
    lon: 35.0431,
    radarZoom: 10,
  },
  {
    iata: 'SDV',
    labelHe: 'SDV / אחר',
    shortHe: 'תעופה כללית',
    cityHe: 'מרכז / הרצליה / שדה דב',
    lat: 32.1147,
    lon: 34.7822,
    radarZoom: 9,
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatOffsetHHMM(base: Date, offsetMinutes: number): string {
  const dt = new Date(base.getTime() + offsetMinutes * 60_000);
  return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

interface RawFlightTemplate {
  flightNumber: string;
  airline: string;
  cityHe: string;
  cityIata: string;
  offsetMin: number;
  delayMin?: number;
  terminal: string;
}

const BOARD_TEMPLATES: Record<
  AirportIataCode,
  { arrivals: RawFlightTemplate[]; departures: RawFlightTemplate[] }
> = {
  TLV: {
    arrivals: [
      { flightNumber: 'LY 316', airline: 'EL AL', cityHe: 'לונדון הית׳רו', cityIata: 'LHR', offsetMin: -25, terminal: 'T3' },
      { flightNumber: 'LY 008', airline: 'EL AL', cityHe: 'ניו יורק JFK', cityIata: 'JFK', offsetMin: 15, terminal: 'T3' },
      { flightNumber: 'IZ 742', airline: 'Arkia', cityHe: 'אתונה', cityIata: 'ATH', offsetMin: 40, delayMin: 15, terminal: 'T3' },
      { flightNumber: '6H 254', airline: 'Israir', cityHe: 'לרנקה', cityIata: 'LCA', offsetMin: 65, terminal: 'T3' },
      { flightNumber: 'FZ 1625', airline: 'flydubai', cityHe: 'דובאי', cityIata: 'DXB', offsetMin: 95, terminal: 'T3' },
      { flightNumber: 'LY 324', airline: 'EL AL', cityHe: 'פריז CDG', cityIata: 'CDG', offsetMin: 130, terminal: 'T3' },
    ],
    departures: [
      { flightNumber: 'LY 315', airline: 'EL AL', cityHe: 'לונדון הית׳רו', cityIata: 'LHR', offsetMin: -18, terminal: 'T3' },
      { flightNumber: '6H 891', airline: 'Israir', cityHe: 'רומא פיומיצ׳ינו', cityIata: 'FCO', offsetMin: 22, terminal: 'T1' },
      { flightNumber: 'IZ 801', airline: 'Arkia', cityHe: 'אילת רמון', cityIata: 'ETM', offsetMin: 48, terminal: 'T1' },
      { flightNumber: 'LY 081', airline: 'EL AL', cityHe: 'בנגקוק', cityIata: 'BKK', offsetMin: 75, delayMin: 20, terminal: 'T3' },
      { flightNumber: 'EY 598', airline: 'Etihad', cityHe: 'אבו דאבי', cityIata: 'AUH', offsetMin: 110, terminal: 'T3' },
      { flightNumber: 'LY 337', airline: 'EL AL', cityHe: 'אמסטרדם', cityIata: 'AMS', offsetMin: 145, terminal: 'T3' },
    ],
  },
  ETM: {
    arrivals: [
      { flightNumber: 'IZ 801', airline: 'Arkia', cityHe: 'תל אביב בן גוריון', cityIata: 'TLV', offsetMin: -12, terminal: 'M' },
      { flightNumber: '6H 043', airline: 'Israir', cityHe: 'תל אביב בן גוריון', cityIata: 'TLV', offsetMin: 35, terminal: 'M' },
      { flightNumber: '6H 047', airline: 'Israir', cityHe: 'חיפה', cityIata: 'HFA', offsetMin: 80, terminal: 'M' },
      { flightNumber: 'IZ 815', airline: 'Arkia', cityHe: 'תל אביב בן גוריון', cityIata: 'TLV', offsetMin: 140, delayMin: 10, terminal: 'M' },
    ],
    departures: [
      { flightNumber: 'IZ 802', airline: 'Arkia', cityHe: 'תל אביב בן גוריון', cityIata: 'TLV', offsetMin: -10, terminal: 'M' },
      { flightNumber: '6H 044', airline: 'Israir', cityHe: 'תל אביב בן גוריון', cityIata: 'TLV', offsetMin: 28, terminal: 'M' },
      { flightNumber: '6H 048', airline: 'Israir', cityHe: 'חיפה', cityIata: 'HFA', offsetMin: 95, terminal: 'M' },
      { flightNumber: 'IZ 816', airline: 'Arkia', cityHe: 'תל אביב בן גוריון', cityIata: 'TLV', offsetMin: 160, terminal: 'M' },
    ],
  },
  HFA: {
    arrivals: [
      { flightNumber: 'A5 102', airline: 'airHaifa', cityHe: 'לרנקה', cityIata: 'LCA', offsetMin: -15, terminal: 'H1' },
      { flightNumber: 'A5 204', airline: 'airHaifa', cityHe: 'אילת רמון', cityIata: 'ETM', offsetMin: 45, terminal: 'H1' },
      { flightNumber: 'A5 306', airline: 'airHaifa', cityHe: 'אתונה', cityIata: 'ATH', offsetMin: 115, terminal: 'H1' },
    ],
    departures: [
      { flightNumber: 'A5 103', airline: 'airHaifa', cityHe: 'לרנקה', cityIata: 'LCA', offsetMin: 20, terminal: 'H1' },
      { flightNumber: 'A5 205', airline: 'airHaifa', cityHe: 'אילת רמון', cityIata: 'ETM', offsetMin: 70, terminal: 'H1' },
      { flightNumber: 'A5 307', airline: 'airHaifa', cityHe: 'אתונה', cityIata: 'ATH', offsetMin: 150, delayMin: 15, terminal: 'H1' },
    ],
  },
  SDV: {
    arrivals: [
      { flightNumber: '4X-CGM', airline: 'General Aviation', cityHe: 'ראש פינה', cityIata: 'RPN', offsetMin: -20, terminal: 'GA' },
      { flightNumber: '4X-AYL', airline: 'Private Charter', cityHe: 'לרנקה', cityIata: 'LCA', offsetMin: 55, terminal: 'GA' },
      { flightNumber: '4X-EKT', airline: 'Coastal Patrol', cityHe: 'חיפה', cityIata: 'HFA', offsetMin: 105, terminal: 'GA' },
    ],
    departures: [
      { flightNumber: '4X-CGN', airline: 'General Aviation', cityHe: 'מצדה / בר יהודה', cityIata: 'MTZ', offsetMin: 18, terminal: 'GA' },
      { flightNumber: '4X-AYM', airline: 'Private Charter', cityHe: 'פאפוס', cityIata: 'PFO', offsetMin: 85, terminal: 'GA' },
      { flightNumber: '4X-EKU', airline: 'Medical Flight', cityHe: 'אילת רמון', cityIata: 'ETM', offsetMin: 135, terminal: 'GA' },
    ],
  },
};

function buildFlightRows(
  iata: AirportIataCode,
  direction: FlightBoardDirection,
  templates: RawFlightTemplate[],
  now: Date,
): AirportFlightRow[] {
  return templates.map((tpl, idx) => {
    const delay = tpl.delayMin || 0;
    const scheduledTime = formatOffsetHHMM(now, tpl.offsetMin);
    const estimatedTime = formatOffsetHHMM(now, tpl.offsetMin + delay);

    let statusKind: FlightStatusKind = 'on_time';
    let statusLabelHe = 'בזמן';

    if (tpl.offsetMin < -5) {
      statusKind = direction === 'arrivals' ? 'landed' : 'departed';
      statusLabelHe = direction === 'arrivals' ? 'נחתה' : 'המריאה';
    } else if (delay > 0) {
      statusKind = 'delayed';
      statusLabelHe = `עיכוב ${delay} דק׳`;
    } else if (direction === 'departures' && tpl.offsetMin <= 30) {
      statusKind = 'boarding';
      statusLabelHe = 'עלייה למטוס';
    }

    return {
      id: `${iata}-${direction}-${tpl.flightNumber}-${idx}`,
      flightNumber: tpl.flightNumber,
      airline: tpl.airline,
      cityHe: tpl.cityHe,
      cityIata: tpl.cityIata,
      scheduledTime,
      estimatedTime,
      terminal: tpl.terminal,
      statusKind,
      statusLabelHe,
    };
  });
}

/**
 * Clean service stub for same-day Israeli airport arrivals & departures boards.
 * Ready to swap directly to a live aviation feed while providing deterministic same-day data now.
 */
export async function fetchAirportBoard(
  iata: AirportIataCode,
  dateIso: string,
): Promise<AirportBoardResponse> {
  const airport = ISRAEL_AIRPORTS.find((a) => a.iata === iata) || ISRAEL_AIRPORTS[0];
  const tpl = BOARD_TEMPLATES[airport.iata] || BOARD_TEMPLATES.TLV;
  const now = new Date();
  const updatedAtHHMM = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

  return Promise.resolve({
    iata: airport.iata,
    airport,
    dateIso,
    updatedAtHHMM,
    arrivals: buildFlightRows(airport.iata, 'arrivals', tpl.arrivals, now),
    departures: buildFlightRows(airport.iata, 'departures', tpl.departures, now),
    sourceNoteHe: `לוח טיסות יומי (${airport.labelHe}) · עודכן ${updatedAtHHMM}`,
  });
}
