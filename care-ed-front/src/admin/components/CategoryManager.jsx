import { useState } from 'react';
import { getEffectiveCategories } from '../../data/programCategories';

// Local slugifier — mirrors the one in PageEditor. Used to derive a stable
// `value` (the key programs are tagged with) from a category's label.
const slugify = (v) =>
  (v || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Admin UI for managing the list of program categories.
 *
 * Categories are stored on the programs section as `categories: [{ value, label }]`.
 * `value` is the stable key programs reference (never changes when the label
 * is renamed, so programs stay tagged correctly). `label` is what shows in the
 * navbar columns and the filter pills.
 *
 * When `categories` is null/empty (legacy data), the built-in defaults are
 * shown so the admin starts from a sensible baseline.
 */
export default function CategoryManager({ categories, onChange }) {
  const [newLabel, setNewLabel] = useState('');
  const list = getEffectiveCategories(categories);

  const handleAdd = () => {
    const label = newLabel.trim();
    if (!label) return;

    let value = slugify(label) || 'category';
    const taken = new Set(list.map((c) => c.value));
    const base = value;
    let n = 2;
    while (taken.has(value)) value = `${base}-${n++}`;

    onChange([...list, { value, label }]);
    setNewLabel('');
  };

  const handleLabelChange = (idx, label) => {
    // Keep `value` stable so programs tagged to this category stay linked.
    onChange(list.map((c, i) => (i === idx ? { ...c, label } : c)));
  };

  const handleDelete = (idx) => {
    onChange(list.filter((_, i) => i !== idx));
  };

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-semibold text-gray-700">Program Categories</label>
        <span className="text-xs text-gray-400">Navbar columns &amp; filter pills</span>
      </div>
      <p className="text-xs text-gray-400 mb-3">
        Add, rename, or remove categories. These become the navbar dropdown columns and the
        filter options on the All Programs page.
      </p>

      <div className="space-y-2 mb-3">
        {list.map((cat, idx) => (
          <div key={cat.value} className="flex items-center gap-2">
            <input
              type="text"
              value={cat.label}
              onChange={(e) => handleLabelChange(idx, e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-secondary focus:border-secondary outline-none"
              placeholder="Category name"
            />
            <span
              className="text-xs text-gray-400 font-mono shrink-0 w-28 truncate text-right"
              title={cat.value}
            >
              {cat.value}
            </span>
            <button
              type="button"
              onClick={() => handleDelete(idx)}
              className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg p-2 transition-colors text-sm shrink-0"
              aria-label={`Delete ${cat.label}`}
              title="Delete category"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="New category name…"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-secondary focus:border-secondary outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors shrink-0"
        >
          + Add
        </button>
      </div>
      <p className="text-xs text-gray-400 mt-2">
        Renaming keeps programs tagged to it. Deleting a category doesn&rsquo;t delete its
        programs — they&rsquo;ll fall back to &ldquo;Other&rdquo; until re-tagged.
      </p>
    </div>
  );
}