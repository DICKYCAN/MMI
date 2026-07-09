type ApiErrors = Record<string, string[]>;
type JsonBody = BodyInit | Blob | FormData | URLSearchParams | Record<string, unknown> | null | undefined;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const AUTH_TOKEN_KEY = 'mmi_auth_token';

// ---------------------------------------------------------------------------
// Backend /api/ sekarang diexempt dari CSRF (lihat config/api_csrf_exempt.py).
// Proteksi cross-origin ditangani sepenuhnya oleh CORS (django-cors-headers).
// Tidak perlu lagi melakukan CSRF token handshake — semua request cukup
// menggunakan credentials:'include' agar session cookie terkirim.
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  status: number;
  errors: ApiErrors;

  constructor(status: number, message: string, errors: ApiErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export function buildApiUrl(path: string) {
  return `${API_BASE_URL}${path}`;
}

export function getAuthToken() {
  return window.sessionStorage.getItem(AUTH_TOKEN_KEY) ?? window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token: string | null, persist = false) {
  window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(AUTH_TOKEN_KEY);

  if (token) {
    const storage = persist ? window.localStorage : window.sessionStorage;
    storage.setItem(AUTH_TOKEN_KEY, token);
  }
}

function isBodyInit(body: JsonBody): body is BodyInit | Blob | FormData | URLSearchParams {
  return (
    typeof body === 'string' ||
    body instanceof Blob ||
    body instanceof FormData ||
    body instanceof URLSearchParams
  );
}

function fallbackErrorMessage(response: Response, text: string) {
  const lowerText = text.toLowerCase();
  if (response.status === 403 && lowerText.includes('csrf')) {
    return 'Sesi keamanan halaman sudah kedaluwarsa. Refresh halaman lalu coba lagi.';
  }
  if (response.status === 401) {
    return 'Sesi login sudah habis. Silakan login ulang.';
  }
  if (response.status === 403) {
    return 'Anda tidak memiliki akses untuk aksi ini.';
  }
  if (response.status >= 500) {
    return 'Server backend sedang bermasalah. Coba ulang setelah backend direstart.';
  }
  return `Request gagal diproses. Status ${response.status}.`;
}

async function parseResponsePayload(response: Response) {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return {
      payload: await response.json(),
      text: '',
    };
  }

  return {
    payload: null,
    text: await response.text().catch(() => ''),
  };
}

export async function apiRequest<T>(
  path: string,
  options: Omit<RequestInit, 'body'> & { body?: JsonBody } = {},
) {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers ?? {});
  const authToken = getAuthToken();
  let body: BodyInit | undefined;

  if (authToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  if (options.body !== undefined && options.body !== null) {
    if (isBodyInit(options.body)) {
      body = options.body;
    } else {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(options.body);
    }
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    method,
    body,
    headers,
    // credentials:'include' wajib agar session cookie (sessionid) dikirim
    // ke backend Render pada setiap request cross-origin.
    credentials: 'include',
    mode: 'cors',
  });

  const { payload, text } = await parseResponsePayload(response);

  if (!response.ok) {
    if (response.status === 401) {
      setAuthToken(null);
    }

    throw new ApiError(
      response.status,
      payload?.message ?? fallbackErrorMessage(response, text),
      payload?.errors ?? {},
    );
  }

  return payload as T;
}

export function getApiErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    const firstFieldError = Object.values(error.errors)[0]?.[0];
    return firstFieldError ?? error.message;
  }

  if (error instanceof TypeError) {
    return 'Tidak bisa terhubung ke backend local. Pastikan backend sudah direstart dan berjalan di http://localhost:8000.';
  }

  return 'Terjadi kesalahan tak terduga. Silakan coba lagi.';
}
