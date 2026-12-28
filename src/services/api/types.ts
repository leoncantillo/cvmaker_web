import type { CVDesignCustomization } from '../../config/cv_design';

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  error: ApiErrorPayload;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  database: string;
}

export interface Plan {
  isPremium: boolean;
  isLifetime: boolean;
  premiumUntil: string | null;
  /** null means unlimited */
  cvLimit: number | null;
}

export interface User {
  id: string;
  email: string;
  plan: Plan;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface UserResponse {
  user: User;
}

export interface ProfileLink {
  label: string;
  url: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location?: string;
  startDate?: string;
  endDate?: string | null;
  current?: boolean;
  description?: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  location?: string;
  startDate?: string;
  endDate?: string | null;
  current?: boolean;
  description?: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  issueDate?: string;
  expiryDate?: string | null;
  credentialUrl?: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: 'technical' | 'soft';
  level?: string;
}

export interface LanguageItem {
  id: string;
  language: string;
  proficiency?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  description?: string;
  url?: string;
  startDate?: string;
  endDate?: string | null;
}

export interface AchievementItem {
  id: string;
  title: string;
  description?: string;
  date?: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  relationship?: string;
  company?: string;
  contact?: string;
}

export interface Profile {
  id: string;
  userId: string;
  fullName: string | null;
  headline: string | null;
  phone: string | null;
  location: string | null;
  bio: string | null;
  photoUrl: string | null;
  links: ProfileLink[] | null;
  experiences?: ExperienceItem[] | null;
  educations?: EducationItem[] | null;
  certifications?: CertificationItem[] | null;
  skills?: SkillItem[] | null;
  languages?: LanguageItem[] | null;
  projects?: ProjectItem[] | null;
  achievements?: AchievementItem[] | null;
  references?: ReferenceItem[] | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfileResponse {
  profile: Profile;
}

export interface PhotoResponse {
  photoUrl: string | null;
  success?: boolean;
}

export interface CVPersonalInfo {
  fullName: string;
  headline?: string;
  email: string;
  phone?: string;
  location?: string;
  photoUrl?: string | null;
  links?: ProfileLink[];
}

export interface GenericSectionItem {
  id?: string;
  role?: string;
  company?: string;
  location?: string;
  startDate?: string;
  endDate?: string | null;
  current?: boolean;
  description?: string;
  institution?: string;
  degree?: string;
  name?: string;
  category?: 'technical' | 'soft';
  level?: string;
  title?: string;
  language?: string;
  proficiency?: string;
  issuer?: string;
  issueDate?: string;
  credentialUrl?: string;
  relationship?: string;
  date?: string;
  contact?: string;
  url?: string;
}

export interface CVSection {
  id: string;
  type: string;
  title: string;
  visible: boolean;
  paginationRule: string;
  column?: 'sidebar' | 'main';
  content?: string;
  items?: GenericSectionItem[];
}

export interface CVHeader {
  id: string;
  title: string;
  template: string;
  layout: string;
  isPublic?: boolean;
  slug?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CVPublication {
  isPublic: boolean;
  slug: string | null;
  showEmail: boolean;
  showPhone: boolean;
  showReferences: boolean;
}

export interface CV extends Partial<CVPublication> {
  id: string;
  userId: string;
  title: string;
  template: string;
  layout: string;
  design?: CVDesignCustomization | null;
  personalInfo: CVPersonalInfo;
  sections: CVSection[];
  createdAt: string;
  updatedAt: string;
}

/** What a visitor receives: hidden data is removed by the API. */
export interface PublicCV {
  template: string;
  design?: CVDesignCustomization | null;
  /** Contact details are requested apart, when the visitor asks for them. */
  hasContact: boolean;
  /** Pages of premium accounts carry no ads. */
  showAds: boolean;
  personalInfo: Pick<Partial<CVPersonalInfo>, 'fullName' | 'headline' | 'location' | 'photoUrl' | 'links'>;
  sections: Pick<CVSection, 'id' | 'type' | 'title' | 'content' | 'items'>[];
}

export interface PublicContact {
  email?: string;
  phone?: string;
  references: { name: string; contact: string }[];
}

/** Progress of the ads needed to download a CV. */
export interface PdfDownload {
  /** null when no ads are needed */
  id: string | null;
  adsRequired: number;
  adsViewed: number;
  /** Seconds left to open the PDF; 0 while ads are missing. */
  openSeconds: number;
}

export interface PdfDownloadResponse {
  download: PdfDownload;
}

export type Product = 'download' | 'pass' | 'lifetime' | 'coffee';

/** Prices in Colombian pesos. */
export interface ProductsResponse {
  isAvailable: boolean;
  prices: Record<Exclude<Product, 'coffee'>, number>;
  coffee: number[];
}

export interface PurchaseRequest {
  product: Product;
  /** Only for a coffee */
  amount?: number;
  cvId?: string | undefined;
  guestCode?: string | undefined;
}

export interface PurchaseResponse {
  reference: string;
  /** Form to send to the page of Wompi */
  checkout: { url: string; fields: Record<string, string> };
}

export interface PaymentStatusResponse {
  payment: {
    product: Product;
    status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
    cvId: string | null;
  };
}

export interface CVSavedResponse {
  cv: Pick<CV, 'id' | 'updatedAt'>;
}

export interface PublicCVResponse {
  cv: PublicCV;
}

export interface CVListResponse {
  cvs: CVHeader[];
}

export interface CVResponse {
  cv: CV;
}
