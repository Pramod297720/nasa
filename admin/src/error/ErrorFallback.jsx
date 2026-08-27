import React from "react";

const ErrorFallback = ({ error }) => {
  const handleRetry = () => {
    window.location.reload();
  };
  const handleGoHome = () => {
    window.location.href = "/";
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-3xl font-semibold text-gray-800">
        Something went wrong!
      </h1>
      <p className="text-gray-500 mt-2">
        {error?.error?.message ||
          "  We couldn't load the page. Please try again."}
      </p>
      <button
        onClick={handleRetry}
        className="mt-4 px-4 py-2 border border-blue-600 text-blue-600 rounded-md cursor-pointer hover:bg-blue-600 hover:text-white transition duration-200"
        type="button"
      >
        Retry
      </button>
      <button
        onClick={handleGoHome}
        className="mt-4 px-4 py-2 border border-gray-600 text-gray-600 rounded-md cursor-pointer hover:bg-gray-600 hover:text-white transition duration-200"
        type="button"
      >
        Go Home
      </button>
    </div>
  );
};

export default ErrorFallback;
