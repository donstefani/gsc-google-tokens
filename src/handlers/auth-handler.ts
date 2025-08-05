import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { saveToken, getToken as getTokenFromDynamoDB, hasToken } from '../utils/dynamodb';
import { TokenResponse } from '../types';

// Simple configuration - like your working script
const CREDENTIALS_PATH = path.join(__dirname, '../../../config/credentials.json');
const TOKEN_PATH = path.join(__dirname, '../../../config/token.json');
const SCOPES = ['https://www.googleapis.com/auth/webmasters.readonly'];

// MVP: Single user configuration
const DEFAULT_USER_ID = 'default-user';
const DEFAULT_PROVIDER = 'google';

// Load credentials from file
function loadCredentials() {
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    throw new Error(`Credentials file not found at ${CREDENTIALS_PATH}`);
  }
  
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, 'utf8'));
  const { client_secret, client_id, redirect_uris } = credentials.installed;
  
  return { clientId: client_id, clientSecret: client_secret, redirectUri: redirect_uris[0] };
}

// Check for existing token in DynamoDB
async function hasStoredToken(): Promise<boolean> {
  try {
    return await hasToken(DEFAULT_USER_ID, DEFAULT_PROVIDER);
  } catch (error) {
    console.error('Error checking for stored token:', error);
    return false;
  }
}

// Load stored token from DynamoDB
async function loadStoredToken() {
  try {
    const token = await getTokenFromDynamoDB(DEFAULT_USER_ID, DEFAULT_PROVIDER);
    if (token) {
      // Return only the token fields, not the DynamoDB metadata
      const { userId, provider, createdAt, updatedAt, ttl, ...tokenData } = token;
      return tokenData;
    }
    return null;
  } catch (error) {
    console.error('Error loading stored token:', error);
    return null;
  }
}

// Save token to DynamoDB
async function saveTokenToDynamoDB(token: any): Promise<void> {
  await saveToken(DEFAULT_USER_ID, DEFAULT_PROVIDER, token);
}

// Get OAuth2 client
function getOAuth2Client() {
  const { clientId, clientSecret, redirectUri } = loadCredentials();
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

// Test connection
async function testGoogleConnection(): Promise<string[]> {
  const token = await loadStoredToken();
  if (!token) {
    throw new Error('No token available');
  }

  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials(token);
  
  const searchconsole = google.searchconsole({ version: 'v1', auth: oauth2Client });
  const res = await searchconsole.sites.list();
  
  // Get all sites
  const allSites = res.data.siteEntry?.map(site => site.siteUrl).filter(Boolean) as string[] || [];
  
  // Filter sites - you can customize this logic
  const allowedDomains = ['evelotech.com']; // Add domains you want to include
  const filteredSites = allSites.filter(site => {
    return allowedDomains.some(domain => site.includes(domain));
  });
  
  return filteredSites.length > 0 ? filteredSites : allSites; // Fallback to all sites if no matches
}

export const initiateAuth = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    // Check if we already have a token
    if (await hasStoredToken()) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Already authenticated',
          hasToken: true
        })
      };
    }

    // Generate auth URL
    const oauth2Client = getOAuth2Client();
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: SCOPES,
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authUrl: authUrl,
        message: 'Visit this URL to authorize'
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Failed to initiate auth',
        details: error instanceof Error ? error.message : String(error)
      })
    };
  }
};

export const handleCallback = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const { code } = event.queryStringParameters || {};
    
    if (!code) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Authorization code is required' })
      };
    }

    // Exchange code for token
    const oauth2Client = getOAuth2Client();
    
    const { tokens } = await oauth2Client.getToken(code);
    await saveTokenToDynamoDB(tokens);
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Authentication successful',
        tokenSaved: true,
        userId: DEFAULT_USER_ID,
        provider: DEFAULT_PROVIDER
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Failed to complete authentication',
        details: error instanceof Error ? error.message : String(error)
      })
    };
  }
};

export const testConnection = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const sites = await testGoogleConnection();
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Connection successful',
        sites: sites
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Failed to test connection',
        details: error instanceof Error ? error.message : String(error)
      })
    };
  }
};

export const getSites = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const { domain } = event.queryStringParameters || {};
    
    const sites = await testGoogleConnection();
    
    let filteredSites = sites;
    if (domain) {
      filteredSites = sites.filter(site => site.includes(domain));
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Sites retrieved successfully',
        sites: filteredSites,
        totalSites: sites.length,
        filteredSites: filteredSites.length
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Failed to get sites',
        details: error instanceof Error ? error.message : String(error)
      })
    };
  }
};

export const getTokenEndpoint = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    // For MVP, use default user. In production, this would come from auth context
    const userId = event.queryStringParameters?.userId || DEFAULT_USER_ID;
    const provider = event.queryStringParameters?.provider || DEFAULT_PROVIDER;
    
    const tokenRecord = await getTokenFromDynamoDB(userId, provider);
    
    if (!tokenRecord) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          error: 'Token not found',
          message: 'No token available for the specified user and provider'
        })
      };
    }

    // Check if token is expired
    const now = Date.now();
    const isExpired = tokenRecord.expiry_date && tokenRecord.expiry_date < now;
    
    // Return token data without DynamoDB metadata
    const { userId: _, provider: __, createdAt, updatedAt, ttl, ...tokenData } = tokenRecord;
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Token retrieved successfully',
        token: tokenData,
        isExpired,
        expiresAt: tokenRecord.expiry_date ? new Date(tokenRecord.expiry_date).toISOString() : null,
        lastUpdated: new Date(updatedAt).toISOString()
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Failed to retrieve token',
        details: error instanceof Error ? error.message : String(error)
      })
    };
  }
};

export const refreshToken = async (): Promise<void> => {
  try {
    console.log('Starting token refresh process...');
    
    // Get current token from DynamoDB
    const tokenRecord = await getTokenFromDynamoDB(DEFAULT_USER_ID, DEFAULT_PROVIDER);
    
    if (!tokenRecord) {
      console.log('No token found to refresh');
      return;
    }

    // Check if token is expired or will expire soon (within 5 minutes)
    const now = Date.now();
    const fiveMinutesFromNow = now + (5 * 60 * 1000);
    const isExpired = tokenRecord.expiry_date && tokenRecord.expiry_date < now;
    const willExpireSoon = tokenRecord.expiry_date && tokenRecord.expiry_date < fiveMinutesFromNow;

    if (!isExpired && !willExpireSoon) {
      console.log('Token is still valid, no refresh needed');
      return;
    }

    console.log('Token needs refresh, attempting to refresh...');

    // Set up OAuth2 client with current credentials
    const oauth2Client = getOAuth2Client();
    
    // Set the current token (including refresh token)
    const { userId, provider, createdAt, updatedAt, ttl, ...tokenData } = tokenRecord;
    oauth2Client.setCredentials(tokenData);

    // Attempt to refresh the token
    const { credentials } = await oauth2Client.refreshAccessToken();
    
    if (credentials && credentials.access_token) {
      // Convert credentials to TokenResponse format
      const tokenResponse: TokenResponse = {
        access_token: credentials.access_token,
        refresh_token: credentials.refresh_token || tokenData.refresh_token,
        scope: credentials.scope || tokenData.scope,
        token_type: credentials.token_type || 'Bearer',
        expiry_date: credentials.expiry_date || undefined
      };
      
      // Save the refreshed token to DynamoDB
      await saveToken(DEFAULT_USER_ID, DEFAULT_PROVIDER, tokenResponse);
      
      console.log('Token refreshed successfully');
    } else {
      console.log('Failed to refresh token - no new credentials received');
    }
  } catch (error) {
    console.error('Error refreshing token:', error);
    // In a production environment, you might want to send alerts or notifications here
  }
};
