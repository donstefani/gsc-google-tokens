import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { TokenResponse } from '../types';

// Initialize DynamoDB client
const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-2' });
const docClient = DynamoDBDocumentClient.from(client);

// Table name from serverless.yml
const OAUTH_TOKENS_TABLE = process.env.OAUTH_TOKENS_TABLE || 'google-oauth-service-oauth-tokens-dev';

export interface DynamoDBTokenRecord extends TokenResponse {
  userId: string;
  provider: string;
  createdAt: number;
  updatedAt: number;
  ttl?: number; // For automatic expiration
}

/**
 * Save or update OAuth tokens for a user
 */
export async function saveToken(
  userId: string,
  provider: string,
  tokenData: TokenResponse
): Promise<void> {
  const now = Date.now();
  const ttl = Math.floor(now / 1000) + (24 * 60 * 60); // 24 hours from now

  const tokenRecord: DynamoDBTokenRecord = {
    userId,
    provider,
    ...tokenData,
    createdAt: now,
    updatedAt: now,
    ttl
  };

  try {
    await docClient.send(new PutCommand({
      TableName: OAUTH_TOKENS_TABLE,
      Item: tokenRecord
    }));
  } catch (error) {
    console.error('Error saving token to DynamoDB:', error);
    throw new Error(`Failed to save token: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Retrieve OAuth tokens for a user and provider
 */
export async function getToken(
  userId: string,
  provider: string
): Promise<DynamoDBTokenRecord | null> {
  try {
    const result = await docClient.send(new GetCommand({
      TableName: OAUTH_TOKENS_TABLE,
      Key: {
        userId,
        provider
      }
    }));

    return result.Item as DynamoDBTokenRecord || null;
  } catch (error) {
    console.error('Error retrieving token from DynamoDB:', error);
    throw new Error(`Failed to retrieve token: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Update existing token with new token data
 */
export async function updateToken(
  userId: string,
  provider: string,
  tokenData: Partial<TokenResponse>
): Promise<void> {
  const now = Date.now();
  const ttl = Math.floor(now / 1000) + (24 * 60 * 60); // 24 hours from now

  let updateExpression = 'SET updatedAt = :updatedAt, ttl = :ttl';
  const expressionAttributeValues: Record<string, any> = {
    ':updatedAt': now,
    ':ttl': ttl
  };

  // Dynamically add token fields to update
  Object.entries(tokenData).forEach(([key, value]) => {
    if (value !== undefined) {
      expressionAttributeValues[`:${key}`] = value;
      updateExpression += `, ${key} = :${key}`;
    }
  });

  try {
    await docClient.send(new UpdateCommand({
      TableName: OAUTH_TOKENS_TABLE,
      Key: {
        userId,
        provider
      },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues
    }));
  } catch (error) {
    console.error('Error updating token in DynamoDB:', error);
    throw new Error(`Failed to update token: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Check if a token exists for a user and provider
 */
export async function hasToken(
  userId: string,
  provider: string
): Promise<boolean> {
  const token = await getToken(userId, provider);
  return token !== null;
}

/**
 * Delete token for a user and provider
 */
export async function deleteToken(
  userId: string,
  provider: string
): Promise<void> {
  try {
    await docClient.send(new PutCommand({
      TableName: OAUTH_TOKENS_TABLE,
      Item: {
        userId,
        provider,
        // Setting a very short TTL to effectively delete the item
        ttl: Math.floor(Date.now() / 1000) + 60 // 1 minute from now
      }
    }));
  } catch (error) {
    console.error('Error deleting token from DynamoDB:', error);
    throw new Error(`Failed to delete token: ${error instanceof Error ? error.message : String(error)}`);
  }
} 