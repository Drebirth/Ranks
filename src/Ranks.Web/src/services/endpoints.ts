import { apiFetch, apiUpload } from './apiClient';
import type {
  AuthResponse,
  CategoryResponse,
  CommentRequest,
  CommentResponse,
  CreateRankItemRequest,
  CreateRankRequest,
  DuplicateCheckResponse,
  LikeResponse,
  LoginRequest,
  PagedResponse,
  RankDetailResponse,
  RankItemResponse,
  RankSummaryResponse,
  RegisterRequest,
  UpdateProfileRequest,
  UpdateRankItemRequest,
  UpdateRankRequest,
  UploadResponse,
  UpsertMyRankingRequest,
  UserProfileResponse,
  UserRankingResponse,
  UserResponse,
} from '../types/api';

function qs(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      sp.set(key, String(val));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const authApi = {
  register: (data: RegisterRequest) =>
    apiFetch<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: LoginRequest) =>
    apiFetch<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  refresh: (refreshToken: string) =>
    apiFetch<AuthResponse>('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
      skipAuthRefresh: true,
    }),
  logout: (refreshToken: string) =>
    apiFetch<void>('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
      skipAuthRefresh: true,
    }),
  me: () => apiFetch<UserResponse>('/api/auth/me'),
};

export const categoriesApi = {
  list: () => apiFetch<CategoryResponse[]>('/api/categories'),
  getBySlug: (slug: string) => apiFetch<CategoryResponse>(`/api/categories/${encodeURIComponent(slug)}`),
};

export const ranksApi = {
  list: (params: { categorySlug?: string; search?: string; sort?: 'recent' | 'popular' | 'mostLiked'; page?: number; pageSize?: number }) =>
    apiFetch<PagedResponse<RankSummaryResponse>>(`/api/ranks${qs(params)}`),
  check: (categoryId: number, title: string) =>
    apiFetch<DuplicateCheckResponse>(`/api/ranks/check${qs({ categoryId, title })}`),
  getById: (rankId: string) => apiFetch<RankDetailResponse>(`/api/ranks/${encodeURIComponent(rankId)}`),
  getBySlug: (categorySlug: string, rankSlug: string) =>
    apiFetch<RankDetailResponse>(`/api/ranks/by-slug/${encodeURIComponent(categorySlug)}/${encodeURIComponent(rankSlug)}`),
  create: (data: CreateRankRequest) =>
    apiFetch<RankDetailResponse>('/api/ranks', { method: 'POST', body: JSON.stringify(data) }),
  update: (rankId: string, data: UpdateRankRequest) =>
    apiFetch<RankDetailResponse>(`/api/ranks/${encodeURIComponent(rankId)}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (rankId: string) =>
    apiFetch<void>(`/api/ranks/${encodeURIComponent(rankId)}`, { method: 'DELETE' }),
};

export const rankItemsApi = {
  list: (rankId: string, params: { search?: string; sort?: 'global' | 'recent'; page?: number; pageSize?: number } = {}) =>
    apiFetch<PagedResponse<RankItemResponse>>(`/api/ranks/${encodeURIComponent(rankId)}/items${qs(params)}`),
  listAll: async (rankId: string): Promise<RankItemResponse[]> => {
    const first = await rankItemsApi.list(rankId, { sort: 'global', page: 1, pageSize: 50 });
    const all = [...first.items];
    for (let page = 2; page <= first.totalPages; page += 1) {
      const next = await rankItemsApi.list(rankId, { sort: 'global', page, pageSize: 50 });
      all.push(...next.items);
    }
    return all;
  },
  check: (rankId: string, title: string) =>
    apiFetch<DuplicateCheckResponse>(`/api/ranks/${encodeURIComponent(rankId)}/items/check${qs({ title })}`),
  create: (rankId: string, data: CreateRankItemRequest) =>
    apiFetch<RankItemResponse>(`/api/ranks/${encodeURIComponent(rankId)}/items`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (rankId: string, itemId: string, data: UpdateRankItemRequest) =>
    apiFetch<RankItemResponse>(`/api/ranks/${encodeURIComponent(rankId)}/items/${encodeURIComponent(itemId)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (rankId: string, itemId: string) =>
    apiFetch<void>(`/api/ranks/${encodeURIComponent(rankId)}/items/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
    }),
};

export const userRankingsApi = {
  list: (rankId: string, params: { page?: number; pageSize?: number } = {}) =>
    apiFetch<PagedResponse<UserRankingResponse>>(`/api/ranks/${encodeURIComponent(rankId)}/rankings${qs(params)}`),
  getByUsername: (rankId: string, username: string) =>
    apiFetch<UserRankingResponse>(`/api/ranks/${encodeURIComponent(rankId)}/rankings/${encodeURIComponent(username)}`),
  getMine: (rankId: string) =>
    apiFetch<UserRankingResponse>(`/api/ranks/${encodeURIComponent(rankId)}/my-ranking`),
  upsertMine: (rankId: string, data: UpsertMyRankingRequest) =>
    apiFetch<UserRankingResponse>(`/api/ranks/${encodeURIComponent(rankId)}/my-ranking`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteMine: (rankId: string) =>
    apiFetch<void>(`/api/ranks/${encodeURIComponent(rankId)}/my-ranking`, { method: 'DELETE' }),
};

export const engagementApi = {
  like: (rankId: string) =>
    apiFetch<LikeResponse>(`/api/ranks/${encodeURIComponent(rankId)}/likes`, { method: 'PUT' }),
  unlike: (rankId: string) =>
    apiFetch<LikeResponse>(`/api/ranks/${encodeURIComponent(rankId)}/likes`, { method: 'DELETE' }),
  listComments: (rankId: string, params: { page?: number; pageSize?: number } = {}) =>
    apiFetch<PagedResponse<CommentResponse>>(`/api/ranks/${encodeURIComponent(rankId)}/comments${qs(params)}`),
  createComment: (rankId: string, data: CommentRequest) =>
    apiFetch<CommentResponse>(`/api/ranks/${encodeURIComponent(rankId)}/comments`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateComment: (rankId: string, commentId: string, data: CommentRequest) =>
    apiFetch<CommentResponse>(
      `/api/ranks/${encodeURIComponent(rankId)}/comments/${encodeURIComponent(commentId)}`,
      { method: 'PUT', body: JSON.stringify(data) },
    ),
  deleteComment: (rankId: string, commentId: string) =>
    apiFetch<void>(
      `/api/ranks/${encodeURIComponent(rankId)}/comments/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' },
    ),
};

export const usersApi = {
  getProfile: (username: string) =>
    apiFetch<UserProfileResponse>(`/api/users/${encodeURIComponent(username)}`),
  getRanks: (username: string, params: { page?: number; pageSize?: number } = {}) =>
    apiFetch<PagedResponse<RankSummaryResponse>>(`/api/users/${encodeURIComponent(username)}/ranks${qs(params)}`),
  getParticipations: (username: string, params: { page?: number; pageSize?: number } = {}) =>
    apiFetch<PagedResponse<RankSummaryResponse>>(
      `/api/users/${encodeURIComponent(username)}/participations${qs(params)}`,
    ),
  updateMe: (data: UpdateProfileRequest) =>
    apiFetch<UserResponse>('/api/users/me', { method: 'PUT', body: JSON.stringify(data) }),
};

export const uploadsApi = {
  uploadImage: (file: File) => apiUpload<UploadResponse>('/api/uploads', file),
};
