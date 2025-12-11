// lib/hooks/useApi.ts
import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
  UseMutationOptions,
} from '@tanstack/react-query';

// الـ Base URL بتاع الـ API (غيّره حسب مشروعك)
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

// دالة fetch عامة مع معالجة الأخطاء العربي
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
    throw new Error(error.message || `خطأ ${res.status}`);
  }

  return res.json();
}

// الهوك السحري اللي هتستخدمه في كل المشروع
function useApi<TData = unknown, TError = Error, TVariables = void>(
  key: string | any[],
  endpoint: string,
  options?: {
    query?: UseQueryOptions<TData, TError>;
    mutation?: UseMutationOptions<TData, TError, TVariables>;
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  }
) {
  const queryClient = useQueryClient();
  const method = options?.method || 'GET';

  // GET Request → useQuery
  if (method === 'GET') {
    return useQuery<TData, TError>({
      queryKey: Array.isArray(key) ? key : [key],
      queryFn: () => fetcher<TData>(endpoint),
      staleTime: 1000 * 60 * 5, // 5 دقايق كاش افتراضي
      ...options?.query,
    });
  }

  // POST / PUT / DELETE / PATCH → useMutation
  return useMutation<TData, TError, TVariables>({
    mutationFn: (variables) =>
      fetcher<TData>(endpoint, {
        method,
        body: JSON.stringify(variables),
      }),
    onSuccess: () => {
      // تحديث أي كويري فيها نفس الكلمة المفتاحية تلقائياً
      if (Array.isArray(key)) {
        queryClient.invalidateQueries({ queryKey: key.slice(0, 1) });
      } else {
        queryClient.invalidateQueries({ queryKey: [key.split('/')[0]] });
      }
    },
    ...options?.mutation,
  });
}

export default useApi;