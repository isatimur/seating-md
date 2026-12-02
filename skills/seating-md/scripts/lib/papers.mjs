// Paper sizes in millimetres, portrait.
// The chart prints on a poster; cards and the caterer's list print on office paper.

export const POSTERS = {
  a2: { w: 420, h: 594, label: 'A2' },
  a3: { w: 297, h: 420, label: 'A3' },
  '24x36': { w: 609.6, h: 914.4, label: '24 × 36 in' },
};
export const POSTER_IDS = Object.keys(POSTERS);
export const DEFAULT_POSTER = 'a2';

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';

// What each output is, which paper it uses, and how many items fit on a sheet.
export const KINDS = {
  chart: { file: 'seating-chart.html', label: 'seating chart', paper: 'poster' },
  cards: { file: 'place-cards.html', label: 'place cards', paper: 'paper', perSheet: 2 },
  escort: { file: 'escort-cards.html', label: 'escort cards', paper: 'paper', perSheet: 10 },
  numbers: { file: 'table-numbers.html', label: 'table numbers', paper: 'paper', perSheet: 1 },
  caterer: { file: 'caterer-list.html', label: 'caterer’s list', paper: 'paper' },
};
export const KIND_IDS = Object.keys(KINDS);

// Card sizes in millimetres.
export const TENT = { w: 150, face: 60, gap: 14 }; // place card: two faces of 150 x 60
export const ESCORT = { w: 85, h: 48, cols: 2, rows: 5, gapX: 6, gapY: 4 };
