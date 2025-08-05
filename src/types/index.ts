export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUrl: string;
}

export interface AuthUrlOptions {
  accessType: 'online' | 'offline';
  scope: string[];
  includeGrantedScopes: boolean;
  state: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  scope: string;
  token_type: string;
  expiry_date?: number;
}

export interface GoogleAuthState {
  state: string;
  timestamp: number;
}

export interface DynamoDBTokenRecord extends TokenResponse {
  userId: string;
  provider: string;
  createdAt: number;
  updatedAt: number;
  ttl?: number; // For automatic expiration
}
