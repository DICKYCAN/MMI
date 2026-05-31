type ApiErrors = Record<string, string[]>;
type JsonBody = BodyInit | Blob | FormData | URLSearchParams | Record<string, unknown> | null | undefined;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

// ---------------------------------------------------------------------------
// CSRF token management
// ---------------------------------------------------------------------------
// Di setup cross-origin (Vercel → Render), document.cookie pada halaman
// frontend TIDAK BISA membaca cookie yang di-set oleh domain backend yang berbeda.
// Solusi: endpoint /api/auth/csrf/ mengembalikan token di body response,
// lalu kita simpan di memory dan kirim sebagai header X-CSRFToken.
// ---------------------------------------------------------------------------

let csrfPromise: Promise<void> | null = null;
let csrfTokenValue: string = '';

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

/** Fallback untuk same-origin: baca csrftoken dari document.cookie */
function getCsrfFromCookie(): string {
  return (
    document.cookie
      .split('; ')
      .find((c) => c.startsWith('csrftoken='))
      ?.split('=')
      .slice(1)
      .join('=') ?? ''
  );
}

/** Ambil CSRF token: prioritaskan nilai dari memory, fallback ke cookie (same-origin) */
function getActiveCsrfToken(): string {
  return csrfTokenValue || getCsrfFromCookie();
}

function isBodyInit(body: JsonBody): body is BodyInit | Blob | FormData | URLSearchParams {
  return (
    typeof body === 'string' ||
    body instanceof Blob ||
    body instanceof FormData ||
    body instanceof URLSearchParams
  );
}

/**
 * Fetch CSRF cookie & token dari backend.
 * Backend mengembalikan token di body JSON sehingga frontend cross-origin bisa membacanya.
 */
export async function ensureCsrfCookie(force = false) {
  if (force || !csrfPromise) {
    csrfPromise = fetch(buildApiUrl('/api/auth/csrf/'), {
      credentials: 'include',
      mode: 'cors',
    })
      .then((r) => r.json())
      .then((data: { csrfToken?: string }) => {
        if (data.csrfToken) {
          csrfTokenValue = data.csrfToken;
        }
      })
      .catch(() => {
        // Jika fetch gagal, biarkan token kosong — request berikutnya akan retry
        csrfTokenValue = '';
      });
  }

  return csrfPromise;
}

/**
 * Reset CSRF state. Panggil setelah logout agar sesi berikutnya
 * mendapat token baru dari backend.
 */
export function resetCsrfCookie() {
  csrfPromise = null;
  csrfTokenValue = '';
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

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    await ensureCsrfCookie();
    const token = getActiveCsrfToken();
    if (token) {
      headers.set('X-CSRFToken', token);
    }
  }

  let response = await fetch(buildApiUrl(path), {
    ...options,
    method,
    body,
    headers,
    credentials: 'include',
    mode: 'cors',
  });

  let { payload, text } = await parseResponsePayload(response);

  // Jika 403 CSRF, paksa refresh token lalu coba sekali lagi
  if (
    !response.ok &&
    response.status === 403 &&
    !['GET', 'HEAD', 'OPTIONS'].includes(method)
  ) {
    await ensureCsrfCookie(true);
    const token = getActiveCsrfToken();
    if (token) {
      headers.set('X-CSRFToken', token);
    }
    response = await fetch(buildApiUrl(path), {
      ...options,
      method,
      body,
      headers,
      credentials: 'include',
      mode: 'cors',
    });
    const parsed = await parseResponsePayload(response);
    payload = parsed.payload;
    text = parsed.text;
  }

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
