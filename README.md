# Google API Connector

A serverless application for connecting to Google APIs using OAuth2 authentication.

## Features

- Google OAuth2 authentication flow
- Search Console API integration
- Token refresh functionality
- Serverless architecture with AWS Lambda
- TypeScript implementation

## Setup

### 1. Environment Variables

Create a `.env` file or set these environment variables:

```bash
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URL=your_redirect_url
LOG_LEVEL=info
```

### 2. Google OAuth Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Search Console API
4. Create OAuth 2.0 credentials
5. Add your redirect URL to the authorized redirect URIs
6. Copy the Client ID and Client Secret to your environment variables

### 3. Install Dependencies

```bash
npm install
```

### 4. Build the Project

```bash
npm run build
```

### 5. Run Locally

```bash
npm run start:dev
```

## API Endpoints

### Initiate OAuth Flow

```
GET /auth/initiate
```

Returns an authorization URL and state parameter for the OAuth flow.

### OAuth Callback

```
GET /auth/callback?code={authorization_code}&state={state}
```

Exchanges the authorization code for access tokens.

### Refresh Token

```
POST /auth/refresh
Content-Type: application/json

{
  "refresh_token": "your_refresh_token"
}
```

Refreshes an expired access token.

## Usage Examples

### Basic Authentication Flow

```typescript
import { googleAuthService } from './src/auth/google-auth';
import { googleApiService } from './src/services/google-api';

// 1. Create authorization URL
const { url, state } = googleAuthService.createAuthUrl();
console.log('Auth URL:', url);

// 2. After user authorizes, exchange code for tokens
const tokens = await googleAuthService.getTokensFromCode(authorizationCode);

// 3. Set credentials for API calls
googleApiService.setCredentials(tokens);

// 4. Make API calls
const sites = await googleApiService.getSearchConsoleSites();
```

### Search Console API Usage

```typescript
import { googleApiService } from './src/services/google-api';

// Get Search Console sites
const sites = await googleApiService.getSearchConsoleSites();

// Get search analytics data
const analytics = await googleApiService.getSearchAnalytics(
  'https://example.com',
  '2024-01-01',
  '2024-01-31'
);

// Submit URL for indexing
await googleApiService.submitUrlForIndexing(
  'https://example.com',
  'https://example.com/new-page'
);
```

## Project Structure

```
src/
├── auth/
│   └── google-auth.ts          # Google OAuth2 service
├── handlers/
│   └── auth-handler.ts         # Lambda handlers for auth endpoints
├── services/
│   └── google-api.ts           # Google API service
├── types/
│   └── index.ts                # TypeScript type definitions
└── utils/
    ├── config.ts               # Configuration utilities
    ├── logger.ts               # Logging utilities
    └── response.ts             # API response utilities
```

## Security Considerations

1. **State Parameter**: Always verify the state parameter to prevent CSRF attacks
2. **Token Storage**: Store tokens securely (database, encrypted storage, etc.)
3. **HTTPS**: Always use HTTPS in production
4. **Environment Variables**: Never commit sensitive credentials to version control

## Error Handling

The application includes comprehensive error handling and logging:

```typescript
import { logger } from './src/utils/logger';

try {
  // Your code here
} catch (error) {
  logger.error('Operation failed:', { error: error.message });
}
```

## Testing

Run tests with:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Deployment

This is a serverless application using the Serverless Framework. Deploy with:

```bash
serverless deploy
```

## License

ISC 