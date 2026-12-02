// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import classic from './classic.mjs';
import kraft from './kraft.mjs';
import mono from './mono.mjs';
import garden from './garden.mjs';
import gala from './gala.mjs';

export const THEMES = Object.fromEntries([classic, kraft, mono, garden, gala].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'classic';
