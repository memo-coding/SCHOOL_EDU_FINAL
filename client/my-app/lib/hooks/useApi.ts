// lib/hooks/useApi.ts
import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
  UseMutationOptions,
} from '@tanstack/react-query';

// API Base URL
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

// Generic fetcher function
async function fetcher<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || `Error ${res.status}`);
  }

  return res.json();
}

// Hook for fetching data (GET)
export function useApiQuery<TData = unknown, TError = Error>(
  key: string | unknown[],
  endpoint: string,
  options?: UseQueryOptions<TData, TError>
) {
  return useQuery<TData, TError>({
    queryKey: Array.isArray(key) ? key : [key],
    queryFn: () => fetcher<TData>(endpoint),
    staleTime: 1000 * 60 * 5, // 5 minutes default cache
    ...options,
  });
}

// Hook for modifying data (POST, PUT, DELETE, PATCH)
export function useApiMutation<TData = unknown, TError = Error, TVariables = void>(
  key: string | unknown[],
  endpoint: string,
  method: 'POST' | 'PUT' | 'DELETE' | 'PATCH' = 'POST',
  options?: UseMutationOptions<TData, TError, TVariables>
) {
  const queryClient = useQueryClient();

  return useMutation<TData, TError, TVariables>({
    mutationFn: (variables) =>
      fetcher<TData>(endpoint, {
        method,
        body: variables ? JSON.stringify(variables) : undefined,
      }),
    onSuccess: (data, variables, context) => {
      // Invalidate queries based on the key
      if (Array.isArray(key)) {
        queryClient.invalidateQueries({ queryKey: key.slice(0, 1) });
      } else {
        queryClient.invalidateQueries({ queryKey: [key.split('/')[0]] });
      }

      (options?.onSuccess as any)?.(data, variables, context);
    },
    ...options,
  });
}

// Backward compatibility (deprecated) - DO NOT USE IN NEW CODE
// This is kept only if there are existing import references, but since we are fixing errors, 
// we should prefer the split hooks. The original default export implementation was broken.
const useApi = {
  query: useApiQuery,
  mutation: useApiMutation
};

export default useApi;