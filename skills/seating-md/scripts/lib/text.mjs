// Text helpers: HTML escaping, text direction, sorting and labels.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(baseLang(lang)) ? 'rtl' : 'ltr';
}

export const baseLang = (lang) => String(lang ?? '').toLowerCase().split('-')[0];

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

/** The key a guest sorts under: the last word of the name, or the whole name. */
export function sortKey(name, sortBy = 'last') {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  if (sortBy === 'first' || words.length === 1) return words.join(' ');
  return [words[words.length - 1], ...words.slice(0, -1)].join(' ');
}

/** The heading letter for a sort key: the first letter, upper case, accents kept apart. */
export function indexLetter(key) {
  const ch = [...String(key ?? '').replace(/^[^\p{L}\p{N}]+/u, '')][0];
  if (!ch || /\p{N}/u.test(ch)) return '#';
  // Drop accents for alphabets that have them (É files under E); keep Hangul and CJK whole.
  const first = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u.test(ch) ? ch.normalize('NFD')[0] : ch;
  return first.toLocaleUpperCase();
}

/** A collator for the event language. Falls back to the root locale. */
export function collator(lang) {
  try {
    return new Intl.Collator(lang || 'en', { sensitivity: 'base', numeric: true });
  } catch {
    return new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  }
}

/** Fold a name for matching: trim, collapse spaces, case-insensitive. */
export function nameKey(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

// Words printed on the pages. "labels" in the event file overrides any of them.
export const LABELS = {
  en: { table: 'Table', findSeat: 'Find your seat', plan: 'Floor plan', guests: 'guests', guest: 'guest', child: 'child', children: 'children', adults: 'adults', dietary: 'Dietary notes', none: 'No notes', caterer: 'Caterer’s list', total: 'Total', meals: 'Meals', seats: 'seats', fold: 'Fold', name: 'Name', note: 'Note', welcome: 'Welcome' },
  es: { table: 'Mesa', findSeat: 'Encuentra tu sitio', plan: 'Plano de mesas', guests: 'invitados', guest: 'invitado', child: 'niño', children: 'niños', adults: 'adultos', dietary: 'Notas de dieta', none: 'Sin notas', caterer: 'Lista para el catering', total: 'Total', meals: 'Menús', seats: 'plazas', fold: 'Doblar', name: 'Nombre', note: 'Nota', welcome: 'Bienvenidos' },
  pt: { table: 'Mesa', findSeat: 'Encontre o seu lugar', plan: 'Planta das mesas', guests: 'convidados', guest: 'convidado', child: 'criança', children: 'crianças', adults: 'adultos', dietary: 'Notas alimentares', none: 'Sem notas', caterer: 'Lista para o catering', total: 'Total', meals: 'Refeições', seats: 'lugares', fold: 'Dobrar', name: 'Nome', note: 'Nota', welcome: 'Bem-vindos' },
  fr: { table: 'Table', findSeat: 'Trouvez votre place', plan: 'Plan de salle', guests: 'invités', guest: 'invité', child: 'enfant', children: 'enfants', adults: 'adultes', dietary: 'Régimes', none: 'Aucune note', caterer: 'Liste pour le traiteur', total: 'Total', meals: 'Repas', seats: 'places', fold: 'Plier', name: 'Nom', note: 'Note', welcome: 'Bienvenue' },
  de: { table: 'Tisch', findSeat: 'Finden Sie Ihren Platz', plan: 'Tischplan', guests: 'Gäste', guest: 'Gast', child: 'Kind', children: 'Kinder', adults: 'Erwachsene', dietary: 'Ernährung', none: 'Keine Hinweise', caterer: 'Liste für das Catering', total: 'Gesamt', meals: 'Essen', seats: 'Plätze', fold: 'Falzen', name: 'Name', note: 'Hinweis', welcome: 'Willkommen' },
  it: { table: 'Tavolo', findSeat: 'Trova il tuo posto', plan: 'Piantina dei tavoli', guests: 'ospiti', guest: 'ospite', child: 'bambino', children: 'bambini', adults: 'adulti', dietary: 'Note alimentari', none: 'Nessuna nota', caterer: 'Lista per il catering', total: 'Totale', meals: 'Pasti', seats: 'posti', fold: 'Piegare', name: 'Nome', note: 'Nota', welcome: 'Benvenuti' },
  ar: { table: 'طاولة', findSeat: 'ابحث عن مقعدك', plan: 'مخطط القاعة', guests: 'ضيفًا', guest: 'ضيف', child: 'طفل', children: 'أطفال', adults: 'بالغون', dietary: 'ملاحظات غذائية', none: 'لا ملاحظات', caterer: 'قائمة الطهاة', total: 'المجموع', meals: 'الوجبات', seats: 'مقاعد', fold: 'اطوِ هنا', name: 'الاسم', note: 'ملاحظة', welcome: 'أهلًا وسهلًا' },
  he: { table: 'שולחן', findSeat: 'מצאו את מקומכם', plan: 'מפת האולם', guests: 'אורחים', guest: 'אורח', child: 'ילד', children: 'ילדים', adults: 'מבוגרים', dietary: 'הערות תזונה', none: 'אין הערות', caterer: 'רשימה לקייטרינג', total: 'סה״כ', meals: 'מנות', seats: 'מקומות', fold: 'קפלו כאן', name: 'שם', note: 'הערה', welcome: 'ברוכים הבאים' },
};
export const LABEL_KEYS = Object.keys(LABELS.en);

/** Labels for a language, with the event's own overrides on top. */
export function labelsFor(lang, overrides = {}) {
  return { ...LABELS.en, ...(LABELS[baseLang(lang)] || {}), ...overrides };
}
