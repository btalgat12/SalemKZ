import type { Timestamp } from 'firebase/firestore';

export type AdminSection =
  | 'dashboard'
  | 'users'
  | 'references'
  | 'places'
  | 'tips'
  | 'legal'
  | 'services'
  | 'documents'
  | 'suppliers';

export type BookingStatus = 'new' | 'processing' | 'confirmed' | 'cancelled';

export interface TouristUser {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  birthDate?: string;
  citizenship?: string;
  arrivedFrom?: string;
  visitPurpose?: string;
  visitRegion?: string;
  daysInKz?: number;
  registrationDate?: string | Timestamp;
  passportBase64?: string;
  passportUrl?: string;
  passportPath?: string;
  driverLicenseBase64?: string;
  driverLicenseUrl?: string;
  driverLicensePath?: string;
  documentStatus?: 'pending' | 'approved' | 'rejected';
  documentRejectReason?: string;
  expoPushToken?: string;
  pushNotificationsEnabled?: boolean;
  role?: string;
}

export interface PlaceItem {
  id: string;
  title?: string;
  category?: string;
  shortDesc?: string;
  story?: string;
  region?: string;
  images?: string[];
  videos?: string[];
  address?: string;
  isRecommended?: boolean;
  badges?: string[];
  difficulty?: string;
  duration?: string;
  season?: string;
  sortOrder?: number;
  createdAt?: string | Timestamp;
  coords?: {
    lat?: number;
    lon?: number;
  };
}

export interface TipItem {
  id: string;
  title?: string;
  icon?: string;
  category?: string;
  region?: string;
  items?: Array<{
    subtitle?: string;
    content?: string;
  }>;
}

export interface LegalItem {
  id: string;
  title?: string;
  content?: string;
  icon?: string;
  type?: 'global' | 'regional';
  region?: string;
}

export interface ServiceItem {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  price?: string;
  priceUnit?: string;
  availableSpots?: number;
  imageUrl?: string;
  vendorPhone?: string;
  region?: string;
  address?: string;
  coords?: {
    lat?: number;
    lon?: number;
  };
}

export interface BookingItem {
  id: string;
  userId?: string;
  userEmail?: string;
  serviceId?: string;
  serviceTitle?: string;
  serviceCategory?: string;
  region?: string;
  status?: BookingStatus;
  price?: string;
  priceUnit?: string;
  vendorPhone?: string;
  address?: string;
  coords?: {
    lat?: number;
    lon?: number;
  } | null;
  createdAt?: string | Timestamp;
  updatedAt?: string | Timestamp;
  comment?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'booking' | 'document';
  title: string;
  message: string;
  status?: BookingStatus | TouristUser['documentStatus'];
  relatedId?: string;
  isRead?: boolean;
  pushSent?: boolean;
  pushSentAt?: string | Timestamp;
  pushTicketId?: string;
  createdAt?: string | Timestamp;
}

export interface SupplierItem {
  id: string;
  ownerId?: string;
  category?: string;
  regionMode?: 'single' | 'network';
  regions?: string[];
  legalName?: string;
  brandName?: string;
  bin?: string;
  legalAddress?: string;
  phone?: string;
  email?: string;
  status?: 'pending' | 'approved' | 'rejected';
  contractStatus?: 'pending' | 'signed' | 'rejected';
  contractAcceptedAt?: string;
  createdAt?: string | Timestamp;
  updatedAt?: string | Timestamp;
}

export interface ReferenceItem {
  id: string;
  name: string;
  code?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface DashboardStats {
  usersTotal: number;
  bookingsTotal: number;
  pendingBookings: number;
  pendingDocuments: number;
  topRegions: Array<{
    name: string;
    count: number;
  }>;
  topPurposes: Array<{
    name: string;
    count: number;
  }>;
}
