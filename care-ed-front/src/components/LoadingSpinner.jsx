/**
 * LoadingSpinner - centered loading indicator used by public pages while
 * page data is being fetched from the API. Replaces the old behavior of
 * silently rendering bundled static data while waiting.
 *
 * @param {string} [label] - optional message shown under the spinner
 */
const LoadingSpinner = ({ label = "Loading..." }) => {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
      <div
        className="w-10 h-10 border-4 border-gray-200 border-t-primary rounded-full animate-spin"
        role="status"
        aria-label={label}
      />
      <p className="mt-4 text-gray-500 text-lg">{label}</p>
    </div>
  );
};

export default LoadingSpinner;