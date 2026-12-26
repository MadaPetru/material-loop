export type AccountType = 'individual' | 'business';
/** Role slug from the DB roles catalog (e.g. user, admin, marketing). */
export type UserRole = string;

export type RoleDefinition = {
  id: UserRole;
  label: string;
  description: string;
  /** Entitlement IDs from the fixed code catalog. */
  entitlements: string[];
  system: boolean;
  createdAt?: string;
};

export type HolidayCampaignSendResult = {
  campaignKey: string;
  campaignYear: number;
  emailSent: number;
  remaining: number;
  skipped?: string;
  errors?: string[];
};

export type MarketingAd = {
  id: string;
  title: string;
  body: string;
  active: boolean;
  /** Built-in template (e.g. holiday sends). Not deletable; shown with a system badge. */
  system: boolean;
  /** Stable key for system campaigns (`holiday_christmas`, …). Null for custom drafts. */
  campaignKey: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ListingStatus =
  | 'draft'
  | 'active'
  | 'reserved'
  | 'sold'
  | 'given_away'
  | 'expired'
  | 'removed';

export type ProductCondition =
  | 'new_unopened'
  | 'new_opened'
  | 'partially_used'
  | 'used_reclaimed';

export type MeasurementUnit =
  | 'bag'
  | 'piece'
  | 'm'
  | 'm2'
  | 'm3'
  | 'kg'
  | 'l'
  | 'bucket'
  | 'board'
  | 'other';

export type SortOption =
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'nearest'
  | 'relevant';

export interface Country {
  id: string;
  code: string;
  name: string;
  defaultCurrency: string;
  defaultLocale: string;
}

export interface County {
  id: string;
  countryId: string;
  slug: string;
  name: string;
}

export interface City {
  id: string;
  countyId: string;
  name: string;
  lat: number;
  lng: number;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Subcategory {
  id: string;
  categoryId: string;
  slug: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Profile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  accountType: AccountType;
  /** Assigned roles — entitlements are the union of these. */
  roles: UserRole[];
  cityId: string | null;
  phone: string | null;
  /** Set only after SMS OTP verification succeeds. */
  phoneVerifiedAt: string | null;
  bio: string | null;
  lat: number | null;
  lng: number | null;
  sellerRating: number | null;
  ratingCount: number;
  completedSales: number;
  createdAt: string;
  deactivatedAt: string | null;
  /** Sample cold-start account; safe to purge when organic supply grows. */
  isSeed?: boolean;
  /** Email when a new organic listing is published in the user's county. */
  notifyEmailNewListings: boolean;
  /** Push when a new organic listing is published in the user's county. */
  notifyPushNewListings: boolean;
}

export type EmailSendSourceStat = {
  source: string;
  channel: 'email' | 'push' | string;
  sendCount: number;
};

export type EmailSendRecentRow = {
  id: number;
  listingId: string;
  userId: string;
  channel: 'email' | 'push' | string;
  source: string;
  createdAt: string;
  listingTitle: string | null;
  recipientName: string | null;
};

export type EmailJobErrorRow = {
  listingId: string;
  listingTitle: string | null;
  error: string;
  at: string;
};

/** System SMTP/API delivery analytics (free-tier + listing alerts). */
export interface EmailSendAnalytics {
  provider: string;
  fromEmail: string;
  notes: string;
  dayLimit: number;
  monthLimit: number;
  maxPerListing: number;
  maxPerUserPerDay: number;
  dayKey: string;
  monthKey: string;
  daySent: number;
  monthSent: number;
  dayRemaining: number;
  monthRemaining: number;
  emailTotal: number;
  pushTotal: number;
  emailToday: number;
  pushToday: number;
  emailLast7Days: number;
  pushLast7Days: number;
  pendingJobs: number;
  failedJobs: number;
  lastJobErrors: EmailJobErrorRow[];
  bySource: EmailSendSourceStat[];
  recent: EmailSendRecentRow[];
  updatedAt: string | null;
}

/** Distinct people who opened listings in a period (seller analytics). */
export interface ListingViewStats {
  today: number;
  days7: number;
  days30: number;
}

export interface AdminAnalytics {
  usersTotal: number;
  usersActive: number;
  usersDeactivated: number;
  /** Fake / cold-start accounts (`profiles.is_seed`). */
  usersSeed: number;
  /** Real (non-seed) profiles. */
  usersOrganic: number;
  /** Active real (non-seed) profiles. */
  usersActiveOrganic: number;
  /** Deactivated real (non-seed) profiles. */
  usersDeactivatedOrganic: number;
  admins: number;
  /** Admins among real (non-seed) profiles. */
  adminsOrganic: number;
  listingsActive: number;
  listingsActiveSeed: number;
  listingsActiveOrganic: number;
  listingsTotal: number;
  /** All fake listings (`listings.is_seed`), any status. */
  listingsSeed: number;
  /** All real listings (not seed), excl. removed. */
  listingsOrganic: number;
  listingsSold: number;
  listingsGivenAway: number;
  listingsSoldSeed: number;
  listingsGivenAwaySeed: number;
  conversations: number;
  messages: number;
  countiesWithActiveListings: number;
  /** Counties with at least one real (non-seed) active listing. */
  countiesWithActiveListingsOrganic: number;
  countiesTotal: number;
}

export interface ListingPhoto {
  id: string;
  listingId: string;
  url: string;
  sortOrder: number;
}

export interface Listing {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  categoryId: string;
  subcategoryId: string | null;
  brand: string | null;
  model: string | null;
  condition: ProductCondition;
  quantity: number;
  unit: MeasurementUnit;
  originalPackageQuantity: number | null;
  price: number;
  currency: string;
  isNegotiable: boolean;
  isFree: boolean;
  cityId: string;
  countryId: string;
  lat: number;
  lng: number;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  storageNotes: string | null;
  status: ListingStatus;
  publishedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Sample cold-start listing; safe to purge when organic supply grows. */
  isSeed?: boolean;
}

export interface ListingWithRelations extends Listing {
  photos: ListingPhoto[];
  seller?: Profile;
  city?: City;
  county?: County;
  category?: Category;
  subcategory?: Subcategory | null;
  distanceKm?: number | null;
}

export interface Favorite {
  id: string;
  userId: string;
  listingId: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  lastMessageAt: string;
  createdAt: string;
  buyerLastReadAt: string | null;
  sellerLastReadAt: string | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface ConversationWithMeta extends Conversation {
  listingTitle?: string;
  /** Uploaded cover only; use category ids + resolveListingCoverUrl for defaults. */
  listingPhotoUrl?: string | null;
  listingCategoryId?: string | null;
  listingSubcategoryId?: string | null;
  otherUser?: Profile | null;
  lastMessageBody?: string | null;
  lastMessageSenderId?: string | null;
  unread?: boolean;
}

export interface SearchFilters {
  query?: string;
  categoryId?: string;
  subcategoryId?: string;
  countyId?: string;
  cityId?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: ProductCondition;
  freeOnly?: boolean;
  negotiableOnly?: boolean;
  newOnly?: boolean;
  usedOnly?: boolean;
  pickupAvailable?: boolean;
  deliveryAvailable?: boolean;
  radiusKm?: number | null;
  centerLat?: number | null;
  centerLng?: number | null;
  countryWide?: boolean;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}

export interface AuthSession {
  user: Profile;
  accessToken: string;
}

export type ListingDraft = {
  title: string;
  description: string;
  categoryId: string;
  subcategoryId: string | null;
  brand: string | null;
  model: string | null;
  condition: ProductCondition;
  quantity: number;
  unit: MeasurementUnit;
  originalPackageQuantity: number | null;
  price: number;
  currency: string;
  isNegotiable: boolean;
  isFree: boolean;
  cityId: string;
  countryId: string;
  lat: number;
  lng: number;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  storageNotes: string | null;
  status: ListingStatus;
  photoUrls: string[];
};
