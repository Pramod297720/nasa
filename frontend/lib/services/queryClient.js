import { QueryClient } from "@tanstack/react-query";

// Create a client with default options
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Disable automatic refetching on window focus
      refetchOnWindowFocus: false,
      // Retry failed queries 1 time before showing an error
      retry: 1,
      // Cache time in milliseconds
      cacheTime: 5 * 60 * 1000, // 5 minutes
      // Stale time in milliseconds
      staleTime: 0, // Data is considered fresh immediately
    },
  },
});

// Export a function to get the query client
export const getQueryClient = () => queryClient;
