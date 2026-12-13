export interface DbUser {
  id: number;
  public_id: string;
  name: string;
  email: string;
  username: string;
  phone: string | null;
  biometric_enabled: number;
  pin_hash: string | null;
  created_at: number;
  updated_at: number;
}

export interface CreateUserInput {
  name: string;
  email: string;
  username: string;
  phone?: string | null;
}
