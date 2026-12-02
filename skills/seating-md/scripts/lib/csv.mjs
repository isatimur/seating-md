// A small CSV reader and writer (RFC 4180: quotes, doubled quotes, CRLF, BOM).
// The guest list maps header names to guest fields; extra columns are ignored.

/** Parse CSV text into rows of cells. Throws with a line number on a broken quote. */
export function parseCsv(text) {
  const raw = String(text ?? '');
  const src = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let quoteLine = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else {
        if (c === '\n') line++;
        cell += c;
      }
    } else if (c === '"' && cell === '') {
      quoted = true;
      quoteLine = line;
    } else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push({ cells: row, line });
      row = [];
      cell = '';
      line++;
    } else cell += c;
  }
  if (quoted) throw new Error(`line ${quoteLine}: a quote opens but never closes`);
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push({ cells: row, line });
  }
  return rows.filter((r) => r.cells.some((c) => c.trim() !== ''));
}

// Header names people use, mapped to guest fields.
const HEADERS = {
  name: ['name', 'guest', 'guest name', 'full name', 'nombre', 'nome', 'nom', 'invitado', 'convidado', 'invité', 'gast', 'الاسم', 'اسم', 'שם'],
  table: ['table', 'table number', 'table name', 'table no', 'table #', 'mesa', 'tisch', 'tavolo', 'طاولة', 'الطاولة', 'שולחן'],
  group: ['group', 'household', 'party', 'family', 'familia', 'família', 'famille', 'familie', 'famiglia', 'grupo', 'groupe', 'gruppe', 'العائلة', 'عائلة', 'משפחה'],
  dietary: ['dietary', 'diet', 'dietary note', 'dietary notes', 'meal', 'allergies', 'note', 'dieta', 'régime', 'ernährung', 'ملاحظات', 'ملاحظة غذائية', 'תזונה'],
  child: ['child', 'kid', 'is child', 'children', 'niño', 'niña', 'criança', 'enfant', 'kind', 'bambino', 'طفل', 'ילד'],
};
export const GUEST_FIELDS = Object.keys(HEADERS);

const YES = new Set(['yes', 'y', 'true', '1', 'x', 'child', 'kid', 'sí', 'si', 'sim', 'oui', 'ja', 'نعم', 'כן']);
const NO = new Set(['', 'no', 'n', 'false', '0', 'adult', 'não', 'nao', 'non', 'nein', 'لا', 'לא']);

/** Read a yes/no cell. Returns true, false, or null when it is neither. */
export function yesNo(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (YES.has(v)) return true;
  if (NO.has(v)) return false;
  return null;
}

/**
 * Turn CSV text into guests. Returns { guests, errors }.
 * Each guest keeps its CSV line for error messages.
 */
export function guestsFromCsv(text, source = 'guests.csv') {
  const errors = [];
  let rows;
  try {
    rows = parseCsv(text);
  } catch (e) {
    return { guests: [], errors: [`${source}: ${e.message}`] };
  }
  if (!rows.length) return { guests: [], errors: [`${source}: the file is empty; add a header row and one row per guest`] };
  const header = rows[0].cells.map((h) => h.trim().toLowerCase().replace(/\s+/g, ' '));
  const col = {};
  for (const [field, names] of Object.entries(HEADERS)) {
    const i = header.findIndex((h) => names.includes(h));
    if (i !== -1) col[field] = i;
  }
  if (col.name === undefined) {
    return { guests: [], errors: [`${source}: no "name" column in the header (found: ${header.join(', ') || 'nothing'}). Name the columns name, table, group, dietary, child.`] };
  }
  const guests = [];
  for (const { cells, line } of rows.slice(1)) {
    const get = (f) => (col[f] === undefined ? '' : String(cells[col[f]] ?? '').trim());
    const child = yesNo(get('child'));
    if (child === null) errors.push(`${source} line ${line}: child is "${get('child')}"; use yes or no`);
    guests.push({ name: get('name'), table: get('table'), group: get('group'), dietary: get('dietary'), child: Boolean(child), line });
  }
  return { guests, errors };
}

/** Quote a cell when it holds a comma, a quote or a line break. */
const cellOut = (v) => {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Write guests back to CSV with the standard header. */
export function guestsToCsv(guests) {
  const lines = [GUEST_FIELDS.join(',')];
  for (const g of guests) lines.push([g.name, g.table, g.group, g.dietary, g.child ? 'yes' : 'no'].map(cellOut).join(','));
  return lines.join('\n') + '\n';
}
