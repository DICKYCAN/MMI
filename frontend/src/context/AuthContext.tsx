import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { apiRequest, setAuthToken } from '../lib/api';
import type { AuthResponse, AuthUser, ForgotAccountResponse, SessionResponse } from '../types/auth';

interface SendVerificationResponse {
  message: string;
  expiresInMinutes: number;
  developmentVerificationCode?: string;
}

interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface RegisterPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  institution: string;
  address: string;
  password: string;
  confirmPassword: string;
  rememberMe: boolean;
  verificationCode: string;
}

interface ResetPasswordPayload {
  email: string;
  recoveryCode: string;
  password: string;
  confirmPassword: string;
  rememberMe: boolean;
}

interface ProfilePayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  institution: string;
  address: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  register: (payload: RegisterPayload) => Promise<AuthResponse>;
  sendVerification: (payload: Omit<RegisterPayload, 'verificationCode'>) => Promise<SendVerificationResponse>;
  verifyAndRegister: (payload: RegisterPayload) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  requestAccountRecovery: (email: string) => Promise<ForgotAccountResponse>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<AuthResponse>;
  updateProfile: (payload: ProfilePayload) => Promise<AuthResponse>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      try {
        const session = await apiRequest<SessionResponse>('/api/auth/me/');
        if (isMounted) {
          setUser(session.user);
          if (!session.authenticated) {
            setAuthToken(null);
          }
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadSession();

    return () => {
      isMounted = false;
    };
  }, []);

  async function refreshUser() {
    const session = await apiRequest<SessionResponse>('/api/auth/me/');
    setUser(session.user);
    return session.user;
  }

  async function login(payload: LoginPayload) {
    const response = await apiRequest<AuthResponse>('/api/auth/login/', {
      method: 'POST',
      body: {
        email: payload.email,
        password: payload.password,
        remember_me: payload.rememberMe,
      },
    });

    setAuthToken(response.authToken, payload.rememberMe);
    setUser(response.user);
    return response;
  }

  async function register(payload: RegisterPayload) {
    const response = await apiRequest<AuthResponse>('/api/auth/register/', {
      method: 'POST',
      body: {
        full_name: payload.fullName,
        email: payload.email,
        phone_number: payload.phoneNumber,
        institution: payload.institution,
        address: payload.address,
        password: payload.password,
        confirm_password: payload.confirmPassword,
        remember_me: payload.rememberMe,
      },
    });

    setAuthToken(response.authToken, payload.rememberMe);
    setUser(response.user);
    return response;
  }

  async function sendVerification(payload: Omit<RegisterPayload, 'verificationCode'>) {
    return apiRequest<SendVerificationResponse>('/api/auth/send-verification/', {
      method: 'POST',
      body: {
        full_name: payload.fullName,
        email: payload.email,
        phone_number: payload.phoneNumber,
        institution: payload.institution,
        address: payload.address,
        password: payload.password,
        confirm_password: payload.confirmPassword,
        remember_me: payload.rememberMe,
      },
    });
  }

  async function verifyAndRegister(payload: RegisterPayload) {
    const response = await apiRequest<AuthResponse>('/api/auth/verify-and-register/', {
      method: 'POST',
      body: {
        full_name: payload.fullName,
        email: payload.email,
        phone_number: payload.phoneNumber,
        institution: payload.institution,
        address: payload.address,
        password: payload.password,
        confirm_password: payload.confirmPassword,
        remember_me: payload.rememberMe,
        verification_code: payload.verificationCode,
      },
    });

    setAuthToken(response.authToken, payload.rememberMe);
    setUser(response.user);
    return response;
  }

  async function logout() {
    try {
      await apiRequest<{ message: string }>('/api/auth/logout/', {
        method: 'POST',
      });
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }

  function requestAccountRecovery(email: string) {
    return apiRequest<ForgotAccountResponse>('/api/auth/forgot-account/', {
      method: 'POST',
      body: { email },
    });
  }

  async function resetPassword(payload: ResetPasswordPayload) {
    const response = await apiRequest<AuthResponse>('/api/auth/reset-password/', {
      method: 'POST',
      body: {
        email: payload.email,
        recovery_code: payload.recoveryCode,
        password: payload.password,
        confirm_password: payload.confirmPassword,
        remember_me: payload.rememberMe,
      },
    });

    setAuthToken(response.authToken, payload.rememberMe);
    setUser(response.user);
    return response;
  }

  async function updateProfile(payload: ProfilePayload) {
    const response = await apiRequest<AuthResponse>('/api/auth/profile/', {
      method: 'PATCH',
      body: {
        full_name: payload.fullName,
        email: payload.email,
        phone_number: payload.phoneNumber,
        institution: payload.institution,
        address: payload.address,
      },
    });

    setUser(response.user);
    return response;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        sendVerification,
        verifyAndRegister,
        logout,
        refreshUser,
        requestAccountRecovery,
        resetPassword,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
