import { AlertCircle, RefreshCw } from "lucide-react";

/**
 * ErrorState - centered error message shown by public pages when the API
 * fetch fails (or data is missing). Replaces the old behavior of silently
 * falling back to bundled static data, which masked real outages such as
 * the revoked SSL certificate on the backend (iOS Safari refused the
 * connection and the site showed stale static content instead of an error).
 *
 * @param {string} [message] - error message to display
 * @param {function} [onRetry] - optional retry handler (calls the hook's refetch)
 */
const ErrorState = ({
  message = "We couldn't load this content right now. Please try again.",
  onRetry,
}) => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md mx-auto">
        <AlertCircle size={48} className="text-gray-300 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-primary mb-3">
          Content Unavailable
        </h1>
        <p className="text-gray-600 mb-8">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            <RefreshCw size={18} />
            Try Again
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorState;