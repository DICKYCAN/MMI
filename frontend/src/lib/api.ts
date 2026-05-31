type ApiErrors = Record<string, string[]>;
type JsonBody = BodyInit | Blob | FormData | URLSearchParams | Record<string, unknown> | null | undefined;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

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
  let body: BodyInit | undefined;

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

  return 'Terjadi kesalahan tak terduga. Silakan coba lagi.';
}
