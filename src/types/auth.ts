export interface MembershipSummary {
  memberId: string;
  planName: string;
  status: boolean;
  startDate: string | null;
  expiryDate: string | null;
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
  isStaff: boolean;
  membership: MembershipSummary | null;
}

export interface SessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
}

export interface ForgotAccountResponse {
  message: string;
  expiresInMinutes: number;
  developmentRecoveryCode?: string;
}
