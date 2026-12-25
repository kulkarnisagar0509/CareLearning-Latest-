import { Save, Loader2 } from 'lucide-react';

/**
 * Sticky save bar that appears at the bottom of the viewport when there are unsaved changes.
 * Renders a fixed bar with Save/Reset buttons and an "Unsaved changes" indicator.
 */
const StickySaveBar = ({ hasChanges, onSave, onReset, saving = false, saveLabel = 'Save Changes' }) => {
  if (!hasChanges) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-4px_12px_rgba(0,0,0,0.1)]">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
          <span className="text-sm text-gray-700 font-medium">Unsaved changes</span>
        </div>
        <div className="flex items-center gap-3">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              disabled={saving}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-secondary hover:bg-secondary-dark text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                {saveLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StickySaveBar;