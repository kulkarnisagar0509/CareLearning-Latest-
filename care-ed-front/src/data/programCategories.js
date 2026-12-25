// Single source of truth for program categories.
// Used by the admin program editor (to tag programs) and the navbar
// (to group programs into columns). Keep these in display order —
// the navbar renders one column per category in this order.

export const PROGRAM_CATEGORIES = [
  { value: 'Healthcare', label: 'Healthcare Programs' },
  { value: 'Language', label: 'Language Programs' },
  { value: 'Construction', label: 'Construction Programs' },
  { value: 'Education', label: 'Education Programs' },
  { value: 'Other', label: 'Other Programs' },
];

// Category assigned to a program that has none set (e.g. legacy data
// created before categories existed). Also the default for new programs
// created in the admin panel.
export const DEFAULT_PROGRAM_CATEGORY = 'Healthcare';

// Normalize an arbitrary value to a known category value, falling back
// to 'Other' for anything unknown/missing.
export const normalizeProgramCategory = (value) => {
  const match = PROGRAM_CATEGORIES.find((c) => c.value === value);
  return match ? match.value : 'Other';
};

// Minimal slugifier (mirrors the one in PageEditor) used when a stored
// category is missing a value.
const slugifyLabel = (v) =>
  (v || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Resolve the effective category list for a page.
 *
 * Categories are admin-managed and stored on the programs section as
 * `categories: [{ value, label }]`. When a page has no categories stored yet
 * (legacy data, or the admin never touched them), we fall back to the
 * built-in PROGRAM_CATEGORIES so the site always has a sensible default set.
 *
 * Each entry is normalized to `{ value, label }`; a missing value is derived
 * from the label.
 */
export const getEffectiveCategories = (stored) => {
  if (Array.isArray(stored) && stored.length > 0) {
    return stored
      .filter((c) => c && (c.value || c.label))
      .map((c) => ({
        value: c.value || slugifyLabel(c.label),
        label: c.label || c.value,
      }));
  }
  return PROGRAM_CATEGORIES.map((c) => ({ ...c }));
};