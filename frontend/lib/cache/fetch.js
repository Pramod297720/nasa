// Wrapped fetch with caching capabilities
export async function cachedFetch(url, options = {}) {
  const defaultOptions = {
    next: {
      revalidate: 3600, // Default revalidation time (1 hour)
    },
    ...options,
  };

  return fetch(url, defaultOptions);
}
