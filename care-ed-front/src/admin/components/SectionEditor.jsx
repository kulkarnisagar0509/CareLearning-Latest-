import { useState, useEffect, useRef } from 'react';
import { Save, RefreshCw, Loader2, Upload, X, Image as ImageIcon } from 'lucide-react';
import { mediaAPI } from '../../services/api';
import StickySaveBar from './StickySaveBar';

// Simple text input component
export const TextInput = ({ label, value, onChange, placeholder, type = 'text', required = false, hint }) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-700">
      {label}
      {required && <span className="text-red-500 ml-1">*</span>}
    </label>
    <input
      type={type}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none"
    />
    {hint && <p className="text-xs text-gray-500">{hint}</p>}
  </div>
);

// Textarea component
export const TextArea = ({ label, value, onChange, placeholder, rows = 4, hint }) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-700">{label}</label>
    <textarea
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none resize-none"
    />
    {hint && <p className="text-xs text-gray-500">{hint}</p>}
  </div>
);

// Toggle/Checkbox component
export const Toggle = ({ label, checked, onChange, hint }) => (
  <div className="flex items-center justify-between">
    <div>
      <label className="text-sm font-medium text-gray-700">{label}</label>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-6 rounded-full transition-colors ${
        checked ? 'bg-secondary' : 'bg-gray-300'
      }`}
    >
      <span
        className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

// Select component
export const Select = ({ label, value, onChange, options, placeholder }) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-700">{label}</label>
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none"
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((opt, index) =>
        // Grouped option: { label: 'Group', options: [{value, label}, ...] }
        opt.options ? (
          <optgroup key={index} label={opt.label}>
            {opt.options.map((o, i) => (
              <option key={i} value={o.value}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ) : (
          <option key={index} value={opt.value}>
            {opt.label}
          </option>
        )
      )}
    </select>
  </div>
);

// Image uploader component with Cloudinary upload
export const ImageUpload = ({ label, value, onChange, hint, folder = 'images' }) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [debugInfo, setDebugInfo] = useState(null);

  const handleFileChange = async (e) => {
    console.log('[ImageUpload] File input changed');
    console.log('[ImageUpload] Files:', e.target.files);

    const file = e.target.files[0];
    if (!file) {
      console.log('[ImageUpload] No file selected');
      return;
    }

    console.log('[ImageUpload] Selected file:', {
      name: file.name,
      type: file.type,
      size: `${(file.size / 1024).toFixed(2)} KB`
    });

    // Reset state
    setError(null);
    setDebugInfo(null);

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/avif'];
    if (!allowedTypes.includes(file.type)) {
      const errorMsg = `Invalid file type: ${file.type}. Please upload an image file (JPG, PNG, GIF, WebP, SVG)`;
      console.error('[ImageUpload]', errorMsg);
      setError(errorMsg);
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      const errorMsg = `File size too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Maximum size is 10MB`;
      console.error('[ImageUpload]', errorMsg);
      setError(errorMsg);
      return;
    }

    setUploading(true);
    setDebugInfo('Uploading...');

    try {
      console.log('[ImageUpload] Creating form data for:', file.name);

      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('alt', file.name.split('.')[0]);
      if (folder) {
        formData.append('folder', folder);
      }

      console.log('[ImageUpload] Sending request to server...');
      setDebugInfo('Sending to server...');

      // Upload to backend which uploads to Cloudinary
      const response = await mediaAPI.uploadImage(formData);

      console.log('[ImageUpload] Server response:', response);

      // Check for success
      if (response && response.success && response.data?.url) {
        console.log('[ImageUpload] Upload successful:', response.data.url);
        setDebugInfo('Upload complete!');
        onChange({
          url: response.data.url,
          publicId: response.data.publicId,
          alt: file.name.split('.')[0]
        });
      } else if (response && !response.success) {
        // API returned an error
        const errorMsg = response.error || response.message || 'Upload failed';
        console.error('[ImageUpload] Server returned error:', errorMsg);
        throw new Error(errorMsg);
      } else {
        console.error('[ImageUpload] Unexpected response format:', response);
        throw new Error('Upload failed - unexpected response format');
      }
    } catch (err) {
      console.error('[ImageUpload] Upload error:', err);

      // Extract error message
      let errorMessage = 'Failed to upload image. ';

      if (err.response) {
        // Axios error response
        console.error('[ImageUpload] Error response:', err.response);
        errorMessage += err.response.data?.error || err.response.data?.message || err.message;
      } else if (err.request) {
        // Network error
        console.error('[ImageUpload] Network error - no response received');
        errorMessage += 'Network error. Please check your connection and ensure the server is running.';
      } else {
        // Other error
        errorMessage += err.message || 'Unknown error';
      }

      setError(errorMessage);
      setDebugInfo('Error: ' + errorMessage);
    } finally {
      setUploading(false);
      // Clear file input
      e.target.value = '';
    }
  };

  const handleRemove = () => {
    onChange(null);
    setError(null);
    setDebugInfo(null);
  };

  // Get image URL - validate it's not a blob URL
  const getImageUrl = () => {
    const url = value?.url || value;

    // Don't use blob URLs - they're temporary and cause errors
    if (url && typeof url === 'string' && url.startsWith('blob:')) {
      console.warn('[ImageUpload] Invalid blob URL detected, clearing value');
      // Clear the invalid blob URL
      setTimeout(() => onChange(null), 0);
      return null;
    }

    // Return valid URL or null
    return (typeof url === 'string' && url.length > 0) ? url : null;
  };

  const imageUrl = getImageUrl();

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">{label}</label>

      {imageUrl ? (
        <div className="space-y-2">
          <div className="relative inline-block">
            <div className="w-64 h-40 border border-gray-300 rounded-lg overflow-hidden bg-gray-100">
              <img
                src={imageUrl}
                alt={value?.alt || 'Image'}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<div class="flex items-center justify-center w-full h-full text-gray-400 text-sm"><p>Image failed to load</p></div>';
                }}
              />
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 shadow-md"
              title="Remove image"
            >
              <X size={14} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs text-gray-500 truncate max-w-[200px]" title={imageUrl}>
              {imageUrl.split('/').pop()?.substring(0, 30) || 'Current image'}
            </p>
            <label className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg cursor-pointer hover:bg-secondary/20 transition-colors text-sm font-medium">
              <Upload size={14} />
              Replace
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
                onClick={(e) => { e.target.value = null; }}
              />
            </label>
          </div>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center w-48 h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-secondary hover:bg-gray-50 transition-colors">
          {uploading ? (
            <>
              <Loader2 size={24} className="animate-spin text-gray-400" />
              <span className="mt-2 text-sm text-gray-500">{debugInfo || 'Uploading...'}</span>
            </>
          ) : (
            <>
              <Upload size={24} className="text-gray-400" />
              <span className="mt-2 text-sm text-gray-500">Click to upload</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={uploading}
            onClick={(e) => {
              console.log('[ImageUpload] Input clicked');
              // Reset the input so same file can be selected again
              e.target.value = null;
            }}
          />
        </label>
      )}

      {error && (
        <div className="p-2 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600 font-medium">Upload Error</p>
          <p className="text-xs text-red-500">{error}</p>
        </div>
      )}
      {debugInfo && !error && !uploading && (
        <p className="text-xs text-blue-500">{debugInfo}</p>
      )}
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
};

// URL Input component for external images
export const URLInput = ({ label, value, onChange, hint }) => {
  const [showPreview, setShowPreview] = useState(false);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <div className="flex gap-2">
        <input
          type="url"
          value={value?.url || value || ''}
          onChange={(e) => onChange({ url: e.target.value, alt: value?.alt })}
          placeholder="https://example.com/image.jpg"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none"
        />
        {value?.url && (
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
          >
            <ImageIcon size={18} />
          </button>
        )}
      </div>
      {showPreview && value?.url && (
        <div className="w-48 h-32 border border-gray-300 rounded-lg overflow-hidden">
          <img
            src={value.url}
            alt={value?.alt || 'Preview'}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        </div>
      )}
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
};

// Array/List editor for items
export const ArrayEditor = ({ label, items, onChange, renderItem, addItemLabel = 'Add Item', defaultItem = {} }) => {
  const handleAdd = () => {
    // Handle both string and object default items
    const newItem = typeof defaultItem === 'string' ? defaultItem : { ...defaultItem };
    onChange([...(items || []), newItem]);
  };

  const handleRemove = (index) => {
    const newItems = [...(items || [])];
    newItems.splice(index, 1);
    onChange(newItems);
  };

  const handleUpdate = (index, updatedItem) => {
    const newItems = [...(items || [])];
    newItems[index] = updatedItem;
    onChange(newItems);
  };

  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newItems = [...(items || [])];
    [newItems[index - 1], newItems[index]] = [newItems[index], newItems[index - 1]];
    onChange(newItems);
  };

  const handleMoveDown = (index) => {
    if (index === (items || []).length - 1) return;
    const newItems = [...(items || [])];
    [newItems[index], newItems[index + 1]] = [newItems[index + 1], newItems[index]];
    onChange(newItems);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <div className="space-y-3">
        {(items || []).map((item, index) => (
          <div key={index} className="relative bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="absolute top-2 right-2 flex gap-1">
              <button
                type="button"
                onClick={() => handleMoveUp(index)}
                disabled={index === 0}
                className="w-6 h-6 bg-gray-200 text-gray-600 rounded flex items-center justify-center hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => handleMoveDown(index)}
                disabled={index === (items || []).length - 1}
                className="w-6 h-6 bg-gray-200 text-gray-600 rounded flex items-center justify-center hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="w-6 h-6 bg-red-500 text-white rounded flex items-center justify-center hover:bg-red-600"
              >
                <X size={12} />
              </button>
            </div>
            <div className="mt-4">
              {renderItem(item, (updated) => handleUpdate(index, updated), index)}
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={handleAdd}
        className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-sm transition-colors"
      >
        + {addItemLabel}
      </button>
    </div>
  );
};

// List Editor — a simple textarea where each line is one item.
// Use for string lists like program Features / Prerequisites instead of the
// per-item ArrayEditor cards, which are clunky for short bullet strings.
export const ListEditor = ({ label, items, onChange, placeholder, hint, rows = 5 }) => {
  // Normalize legacy object items ({ title: '...' }) to plain strings.
  const toStringItem = (i) => (typeof i === 'string' ? i : i?.title || '');

  const [text, setText] = useState(() => (items || []).map(toStringItem).join('\n'));

  // Sync from props when items change externally (program switch, save reload),
  // but don't clobber the textarea while the admin is mid-edit (empties/cursor).
  useEffect(() => {
    const joined = (items || []).map(toStringItem).join('\n');
    setText((prev) => {
      const currentDerived = prev.split('\n').map((s) => s.trim()).filter(Boolean).join('\n');
      return joined === currentDerived ? prev : joined;
    });
  }, [items]);

  const handleChange = (e) => {
    const newText = e.target.value;
    setText(newText);
    onChange(newText.split('\n').map((s) => s.trim()).filter(Boolean));
  };

  return (
    <div className="space-y-1">
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <textarea
        value={text}
        onChange={handleChange}
        placeholder={placeholder}
        rows={rows}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none resize-y font-sans"
      />
      <p className="text-xs text-gray-500">{hint || 'One item per line — empty lines are ignored.'}</p>
    </div>
  );
};

// Collapsible List Editor — shows items as a collapsed list (one row each) with
// Edit / Delete + reorder controls, expanding only the item being edited.
// Use for complex object lists (e.g. Programs) where rendering every item's full
// form at once is overwhelming. Add opens the new item for editing immediately.
export const CollapsibleListEditor = ({
  label,
  items,
  onChange,
  renderItem,
  addItemLabel = 'Add Item',
  defaultItem = {},
  getTitle = (item) => item?.title || 'Untitled',
  getMeta,
}) => {
  const [openIndex, setOpenIndex] = useState(null);
  const [scrollToOpen, setScrollToOpen] = useState(false);
  const openRowRef = useRef(null);

  // When a new item is added, bring its editor into view at the top.
  useEffect(() => {
    if (scrollToOpen && openRowRef.current) {
      openRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setScrollToOpen(false);
    }
  }, [scrollToOpen, openIndex]);

  const handleAdd = () => {
    const newItem = typeof defaultItem === 'string' ? defaultItem : { ...defaultItem };
    const newItems = [...(items || []), newItem];
    onChange(newItems);
    setOpenIndex(newItems.length - 1); // add to the end (queue order) and open it
    setScrollToOpen(true);
  };

  const handleRemove = (index) => {
    if (!window.confirm('Delete this item? This action cannot be undone.')) return;
    const newItems = [...(items || [])];
    newItems.splice(index, 1);
    onChange(newItems);
    setOpenIndex((cur) => {
      if (cur === index) return null;
      if (cur !== null && cur > index) return cur - 1;
      return cur;
    });
  };

  const handleUpdate = (index, updated) => {
    const newItems = [...(items || [])];
    newItems[index] = updated;
    onChange(newItems);
  };

  // Enable/Disable — soft-hides an item from the public site without deleting
  // it, so it can be brought back later exactly as it was. Items without the
  // flag (legacy data) are treated as enabled.
  const handleToggleEnabled = (index) => {
    const item = (items || [])[index];
    handleUpdate(index, { ...item, enabled: !(item?.enabled !== false) });
  };

  const handleMove = (index, dir) => {
    const newItems = [...(items || [])];
    const target = dir === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= newItems.length) return;
    [newItems[index], newItems[target]] = [newItems[target], newItems[index]];
    onChange(newItems);
    setOpenIndex((cur) => (cur === index ? target : cur === target ? index : cur));
  };

  return (
    <div className="space-y-3">
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <button
        type="button"
        onClick={handleAdd}
        className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-sm transition-colors"
      >
        + {addItemLabel}
      </button>
      <div className="space-y-2">
        {(items || []).map((item, index) => {
          const isOpen = openIndex === index;
          return (
            <div key={index} ref={isOpen ? openRowRef : null} className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between gap-3 bg-gray-50 px-3 py-2.5">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => handleMove(index, 'up')}
                      disabled={index === 0}
                      className="w-5 h-4 bg-gray-200 text-gray-600 rounded text-xs leading-none flex items-center justify-center hover:bg-gray-300 disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 'down')}
                      disabled={index === (items || []).length - 1}
                      className="w-5 h-4 bg-gray-200 text-gray-600 rounded text-xs leading-none flex items-center justify-center hover:bg-gray-300 disabled:opacity-40 disabled:cursor-not-allowed mt-0.5"
                      title="Move down"
                    >
                      ↓
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className={`font-medium truncate ${item?.enabled === false ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                      {getTitle(item)}
                    </div>
                    {getMeta ? <div className="mt-0.5">{getMeta(item)}</div> : null}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleEnabled(index)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                      item?.enabled === false
                        ? 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                    title={item?.enabled === false ? 'Hidden from the website — click to show it again' : 'Showing on the website — click to hide it'}
                  >
                    <span
                      className={`relative inline-block w-7 h-4 rounded-full transition-colors flex-shrink-0 ${
                        item?.enabled === false ? 'bg-gray-400' : 'bg-green-500'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform ${
                          item?.enabled === false ? 'translate-x-3' : ''
                        }`}
                      />
                    </span>
                    {item?.enabled === false ? 'Disabled' : 'Enabled'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors ${
                      isOpen
                        ? 'border-secondary bg-secondary text-white hover:bg-secondary-dark'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {isOpen ? 'Close' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-red-500 text-white hover:bg-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {isOpen && (
                <div className="p-4 bg-white border-t border-gray-100">
                  {renderItem(item, (updated) => handleUpdate(index, updated), index)}
                </div>
              )}
            </div>
          );
        })}
        {(!items || items.length === 0) && (
          <p className="text-sm text-gray-400 italic px-1">
            No items yet. Click &ldquo;{addItemLabel}&rdquo; above to add one.
          </p>
        )}
      </div>
    </div>
  );
};

// Button Editor component
export const ButtonEditor = ({ label, value, onChange }) => (
  <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
    <label className="block text-sm font-medium text-gray-700">{label}</label>
    <div className="grid grid-cols-2 gap-3">
      <TextInput
        label="Button Text"
        value={value?.text}
        onChange={(val) => onChange({ ...value, text: val })}
        placeholder="Click here"
      />
      <TextInput
        label="Link URL"
        value={value?.link}
        onChange={(val) => onChange({ ...value, link: val })}
        placeholder="/page-url"
      />
    </div>
    <Select
      label="Style"
      value={value?.style || 'primary'}
      onChange={(val) => onChange({ ...value, style: val })}
      options={[
        { value: 'primary', label: 'Primary (Filled)' },
        { value: 'secondary', label: 'Secondary (Outline)' },
        { value: 'link', label: 'Link (Text only)' }
      ]}
    />
  </div>
);

// Main Section Editor component
const SectionEditor = ({
  sectionId,
  sectionName,
  data,
  onSave,
  renderFields,
  isLoading = false
}) => {
  const [formData, setFormData] = useState(data || {});
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Update form data when section changes (switching tabs) or after save
  useEffect(() => {
    if (data) {
      setFormData(data);
      setHasChanges(false);
    }
  }, [sectionId]); // Re-sync when switching sections

  // Also sync when data prop changes after a save/refetch, but only if no local changes
  useEffect(() => {
    if (data && !hasChanges) {
      setFormData(data);
    }
  }, [data]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(sectionId, formData);
      setHasChanges(false);
    } catch (err) {
      console.error('Save error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setFormData(data || {});
    setHasChanges(false);
  };

  return (
    <>
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden pb-4">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-primary">{sectionName}</h3>
            <p className="text-sm text-gray-500">Section ID: {sectionId}</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : (
          renderFields(formData, handleChange)
        )}
      </div>
    </div>

    <StickySaveBar
      hasChanges={hasChanges}
      onSave={handleSave}
      onReset={handleReset}
      saving={isSaving}
      saveLabel="Save"
    />
    </>
  );
};

export default SectionEditor;