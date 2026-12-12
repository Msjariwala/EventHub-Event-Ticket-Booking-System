import {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
} from '../../domain/types/auth';
import { HttpClient } from './httpClient';

export interface AuthApi {
  register(payload: RegisterPayload): Promise<AuthResponse>;
  login(payload: LoginPayload): Promise<AuthResponse>;
}

/**
 * Auth API adapter communicating with /api/auth endpoints.
 */
export function createAuthApi(httpClient: HttpClient): AuthApi {
  return {
    register(payload: RegisterPayload): Promise<AuthResponse> {
      return httpClient.post<AuthResponse>('/auth/register', payload);
    },
    login(payload: LoginPayload): Promise<AuthResponse> {
      return httpClient.post<AuthResponse>('/auth/login', payload);
    },
  };
}
