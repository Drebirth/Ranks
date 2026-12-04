import type { AuthResponse, ProblemDetailsResponse, UserResponse } from '../types/api';

const SESSION_STORAGE_KEY = 'ranks_auth_session';

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: UserResponse;
}

export class ApiError extends Error {
  status: number;
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
  existingId?: string;
  existingSlug?: string;

  constructor(status: number, message: string, problem?: ProblemDetailsResponse) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.title = problem?.title;
    this.detail = problem?.detail;
    this.errors = problem?.errors;
    this.existingId = problem?.existingId;
    this.existingSlug = problem?.existingSlug;
  }
}

export function extractErrorMessage(err: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (err instanceof ApiError) {
    if (err.errors) {
      const firstList = Object.values(err.errors).find((msgs) => msgs.length > 0);
      if (firstList?.[0]) return firstList[0];
    }
    return err.detail || err.message || fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed.accessToken || !parsed.refreshToken || !parsed.user) return null;
    return parsed as StoredSession;
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function sessionFromAuthResponse(auth: AuthResponse): StoredSession {
  return {
    accessToken: auth.accessToken,
    refreshToken: auth.refreshToken,
    user: auth.user,
  };
}

let sessionListener: ((session: StoredSession | null) => void) | null = null;
export function setSessionChangeListener(listener: ((session: StoredSession | null) => void) | null): void {
  sessionListener = listener;
}

function notifySessionChange(session: StoredSession | null): void {
  saveSession(session);
  sessionListener?.(session);
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

function buildUrl(path: string): string {
  return `${API_BASE}${path}`;
}

let inflightRefresh: Promise<StoredSession | null> | null = null;

async function refreshSession(): Promise<StoredSession | null> {
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = (async () => {
    const current = loadSession();
    if (!current?.refreshToken) return null;

    try {
      const res = await fetch(buildUrl('/api/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });

      if (!res.ok) {
        notifySessionChange(null);
        return null;
      }

      const data = (await res.json()) as AuthResponse;
      const updated = sessionFromAuthResponse(data);
      notifySessionChange(updated);
      return updated;
    } catch {
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let problem: ProblemDetailsResponse | undefined;
  try {
    const text = await res.text();
    if (text) problem = JSON.parse(text) as ProblemDetailsResponse;
  } catch {
    // Ignore non-JSON error payloads
  }

  const firstValidationError = problem?.errors
    ? Object.values(problem.errors).flat().find(Boolean)
    : undefined;
  const message =
    firstValidationError ||
    problem?.detail ||
    problem?.title ||
    (res.status === 401
      ? 'Sua sessão expirou. Faça login novamente.'
      : res.status === 403
        ? 'Você não tem permissão para realizar esta ação.'
        : `Erro HTTP ${res.status}`);

  return new ApiError(res.status, message, problem);
}

export interface ApiFetchOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { skipAuthRefresh = false, headers: customHeaders, body, ...rest } = options;

  const execute = async (token?: string): Promise<Response> => {
    const headers = new Headers(customHeaders);
    if (body && !(body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(buildUrl(path), { ...rest, headers, body });
  };

  const session = loadSession();
  let res = await execute(session?.accessToken);

  const isAuthEndpoint =
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/register') ||
    path.startsWith('/api/auth/refresh');

  if (res.status === 401 && !skipAuthRefresh && !isAuthEndpoint && session?.refreshToken) {
    const refreshed = await refreshSession();
    if (refreshed?.accessToken) {
      res = await execute(refreshed.accessToken);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function apiUpload<T>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<T>(path, { method: 'POST', body: form });
}
