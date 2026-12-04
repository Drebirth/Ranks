export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ProblemDetailsResponse {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
  existingId?: string;
  existingSlug?: string;
}

// ---------- Auth / Users ----------
export interface UserResponse {
  id: string;
  username: string;
  email: string;
  displayName: string;
  bio?: string | null;
  avatarUrl?: string | null;
  createdAt: string;
}

export interface UserSummaryResponse {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: UserResponse;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  displayName?: string | null;
}

export interface LoginRequest {
  login: string;
  password: string;
}

export interface UserStatsResponse {
  ranksCreated: number;
  participations: number;
  likesReceived: number;
}

export interface UserProfileResponse {
  id: string;
  username: string;
  displayName: string;
  bio?: string | null;
  avatarUrl?: string | null;
  createdAt: string;
  stats: UserStatsResponse;
}

export interface UpdateProfileRequest {
  displayName?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
}

// ---------- Categories ----------
export interface CategoryResponse {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  displayOrder: number;
  ranksCount: number;
}

export interface CategorySummaryResponse {
  id: number;
  name: string;
  slug: string;
}

// ---------- Ranks ----------
export interface RankSummaryResponse {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  coverImageUrl?: string | null;
  category: CategorySummaryResponse;
  creator: UserSummaryResponse;
  likesCount: number;
  participantsCount: number;
  itemsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RankDetailResponse extends RankSummaryResponse {
  likedByCurrentUser: boolean;
}

export interface CreateRankItemRequest {
  title: string;
  description?: string | null;
  imageUrl?: string | null;
}

export interface CreateRankRequest {
  categoryId: number;
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
  initialItems?: CreateRankItemRequest[];
}

export interface UpdateRankRequest {
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
}

export interface ResourceSummaryResponse {
  id: string;
  title: string;
  slug?: string | null;
}

export interface SimilarResourceResponse {
  id: string;
  title: string;
  slug?: string | null;
  score: number;
}

export interface DuplicateCheckResponse {
  exactMatchExists: boolean;
  exactMatch?: ResourceSummaryResponse | null;
  similarItems: SimilarResourceResponse[];
}

// ---------- Rank Items ----------
export interface RankItemResponse {
  id: string;
  rankId: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  globalScore: number;
  averageRelativeScore: number;
  averagePosition?: number | null;
  voteCount: number;
  globalPosition?: number | null;
  creator: UserSummaryResponse;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateRankItemRequest {
  title: string;
  description?: string | null;
  imageUrl?: string | null;
}

// ---------- User Rankings ----------
export interface RankingEntryRequest {
  rankItemId: string;
  position?: number | null;
  note?: string | null;
}

export interface UpsertMyRankingRequest {
  items: RankingEntryRequest[];
}

export interface RankingEntryResponse {
  rankItemId: string;
  title: string;
  imageUrl?: string | null;
  position: number;
  note?: string | null;
}

export interface UserRankingResponse {
  id: string;
  rankId: string;
  user: UserSummaryResponse;
  items: RankingEntryResponse[];
  createdAt: string;
  updatedAt: string;
}

// ---------- Likes & Comments ----------
export interface LikeResponse {
  likesCount: number;
  likedByCurrentUser: boolean;
}

export interface CommentRequest {
  content: string;
}

export interface CommentResponse {
  id: string;
  rankId: string;
  user: UserSummaryResponse;
  content: string;
  createdAt: string;
  updatedAt: string;
}

// ---------- Uploads ----------
export interface UploadResponse {
  url: string;
  fileName: string;
  sizeBytes: number;
  contentType: string;
}
