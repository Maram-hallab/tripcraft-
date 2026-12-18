export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  created_at?: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: User;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
}
