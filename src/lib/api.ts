type ApiErrors = Record<string, string[]>;
type JsonBody = BodyInit | Blob | FormData | URLSearchParams | Record<string, unknown> | null | undefined;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

let csrfPromise: Promise<void> | null = null;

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

function buildApiUrl(path: string) {
  return `${API_BASE_URL}${path}`;
}

function getCookie(name: string) {
  return (
    document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith(`${name}=`))
      ?.split('=')
      .slice(1)
      .join('=') ?? ''
  );
}

function isBodyInit(body: JsonBody): body is BodyInit | Blob | FormData | URLSearchParams {
  return (
    typeof body === 'string' ||
    body instanceof Blob ||
    body instanceof FormData ||
    body instanceof URLSearchParams
  );
}

export async function ensureCsrfCookie(force = false) {
  if (force || !csrfPromise) {
    csrfPromise = fetch(buildApiUrl('/api/auth/csrf/'), {
      credentials: 'include',
    }).then(() => undefined);
  }

  return csrfPromise;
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
    const csrfToken = getCookie('csrftoken');
    if (csrfToken) {
      headers.set('X-CSRFToken', csrfToken);
    }
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    method,
    body,
    headers,
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.message ?? 'Terjadi kesalahan saat memproses permintaan.',
      payload?.errors ?? {},
    );
  }

  return payload as T;
}

export async function apiDownload(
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
    const csrfToken = getCookie('csrftoken');
    if (csrfToken) {
      headers.set('X-CSRFToken', csrfToken);
    }
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    method,
    body,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? '';
    const payload = contentType.includes('application/json') ? await response.json() : null;
    throw new ApiError(
      response.status,
      payload?.message ?? 'Terjadi kesalahan saat mengunduh file.',
      payload?.errors ?? {},
    );
  }

  const disposition = response.headers.get('content-disposition') ?? '';
  const filename = disposition.match(/filename="?([^"]+)"?/i)?.[1] ?? 'download.xlsx';
  return { blob: await response.blob(), filename };
}

export function getApiErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    const firstFieldError = Object.values(error.errors)[0]?.[0];
    return firstFieldError ?? error.message;
  }

  return 'Terjadi kesalahan tak terduga. Silakan coba lagi.';
}
