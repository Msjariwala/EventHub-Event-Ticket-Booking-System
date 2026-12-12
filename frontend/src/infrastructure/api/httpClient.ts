export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface HttpClientConfig {
  baseUrl: string;
  getToken?: () => string | null;
  onUnauthorized?: () => void;
}

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
  delete(path: string): Promise<void>;
}

interface BackendErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const payload = (await response.json()) as BackendErrorPayload;
    if (payload?.error?.message) {
      return new ApiError(
        response.status,
        payload.error.code || 'API_ERROR',
        payload.error.message,
        payload.error.details
      );
    }
  } catch {
    // Non-JSON error body fallback handled below
  }
  return new ApiError(
    response.status,
    'HTTP_ERROR',
    response.statusText || `Request failed with status ${response.status}`
  );
}

/**
 * Creates a fetch-based HTTP client with Bearer JWT injection and structured error handling.
 */
export function createHttpClient(config: HttpClientConfig): HttpClient {
  const normalizedBaseUrl = config.baseUrl.replace(/\/+$/, '');

  async function request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown
  ): Promise<T> {
    const headers: Record<string, string> = {};
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const token = config.getToken?.();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const response = await fetch(`${normalizedBaseUrl}${normalizedPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      if (response.status === 401) {
        config.onUnauthorized?.();
      }
      throw await parseErrorResponse(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  return {
    get: <T>(path: string) => request<T>('GET', path),
    post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
    put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
    delete: (path: string) => request<void>('DELETE', path),
  };
}
