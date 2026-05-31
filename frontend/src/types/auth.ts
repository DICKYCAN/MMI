export interface MembershipSummary {
  memberId: string;
  planName: string;
  status: boolean;
  startDate: string | null;
  expiryDate: string | null;
  durationMonths: number;
  planPrice: number;
}

export interface AuthUser {
  idUser: string;
  username: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  institution: string;
  address: string;
  joinedAt: string;
  membership: MembershipSummary | null;
  isAdmin: boolean;
  roles: string[];
}

export interface SessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
  authToken: string;
}

export interface ForgotAccountResponse {
  message: string;
  expiresInMinutes: number;
  developmentRecoveryCode?: string;
}
