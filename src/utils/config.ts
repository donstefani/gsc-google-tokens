import { GoogleOAuthConfig } from '../types';

export const getGoogleOAuthConfig = (): GoogleOAuthConfig => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUrl = process.env.GOOGLE_REDIRECT_URL;

  if (!clientId || !clientSecret || !redirectUrl) {
    throw new Error('Missing required Google OAuth environment variables');
  }

  return {
    clientId,
    clientSecret,
    redirectUrl,
  };
};

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/webmasters',
];

export const AUTH_CONFIG = {
  accessType: 'offline' as const,
  includeGrantedScopes: true,
  prompt: 'consent' as const,
};
