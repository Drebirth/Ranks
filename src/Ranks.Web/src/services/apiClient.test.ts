import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch, extractErrorMessage, loadSession, saveSession } from './apiClient';

describe('apiClient', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parses RFC 7807 ProblemDetails and 409 existingId/existingSlug', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 409,
          title: 'Conflito.',
          detail: 'Já existe um Rank com este título na categoria.',
          existingId: '11111111-1111-1111-1111-111111111111',
          existingSlug: 'melhores-rpgs',
        }),
        { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    );

    await expect(apiFetch('/api/ranks', { method: 'POST' })).rejects.toMatchObject({
      status: 409,
      existingId: '11111111-1111-1111-1111-111111111111',
      existingSlug: 'melhores-rpgs',
    });
  });

  it('extracts validation messages cleanly', () => {
    const err = new ApiError(400, 'Erro de validação.', {
      errors: { title: ['O título é obrigatório.'] },
    });
    expect(extractErrorMessage(err)).toBe('O título é obrigatório.');
  });

  it('refreshes access token on 401 and retries original request', async () => {
    saveSession({
      accessToken: 'expired-token',
      refreshToken: 'valid-refresh',
      user: {
        id: 'u1',
        username: 'alice',
        email: 'alice@example.com',
        displayName: 'Alice',
        createdAt: '2026-12-04T00:00:00Z',
      },
    });

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accessToken: 'fresh-token',
            accessTokenExpiresAt: '2026-12-04T01:00:00Z',
            refreshToken: 'next-refresh',
            refreshTokenExpiresAt: '2026-12-11T00:00:00Z',
            user: {
              id: 'u1',
              username: 'alice',
              email: 'alice@example.com',
              displayName: 'Alice',
              createdAt: '2026-12-04T00:00:00Z',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const result = await apiFetch<{ ok: boolean }>('/api/auth/me');
    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(loadSession()?.accessToken).toBe('fresh-token');
    expect(loadSession()?.refreshToken).toBe('next-refresh');
  });
});
