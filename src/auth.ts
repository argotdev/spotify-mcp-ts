import { SpotifyApi } from '@spotify/web-api-ts-sdk';
import { startOAuthCallbackServer } from './oauth-server.js';
import open from 'open';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export interface SpotifyConfig {
  clientId: string;
  redirectUri: string;
  scopes: string[];
  cacheDir?: string;
}

interface TokenCache {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
  expires_at: number;
}

export class SpotifyAuth {
  private spotifyApi: SpotifyApi | null = null;
  private config: SpotifyConfig;
  private tokenCachePath: string;

  constructor(config: SpotifyConfig) {
    this.config = config;
    const cacheDir = config.cacheDir || path.join(os.homedir(), '.spotify-mcp');
    this.tokenCachePath = path.join(cacheDir, 'token-cache.json');
  }

  private generateCodeVerifier(): string {
    return crypto.randomBytes(32).toString('base64url');
  }

  private async generateCodeChallenge(verifier: string): Promise<string> {
    const hash = crypto.createHash('sha256').update(verifier).digest();
    return hash.toString('base64url');
  }

  private async loadTokenCache(): Promise<TokenCache | null> {
    try {
      const data = await fs.readFile(this.tokenCachePath, 'utf-8');
      const cache: TokenCache = JSON.parse(data);

      // Check if token is still valid (with 5 minute buffer)
      if (cache.expires_at && cache.expires_at > Date.now() + 5 * 60 * 1000) {
        return cache;
      }

      // If we have a refresh token, return the cache so we can refresh
      if (cache.refresh_token) {
        return cache;
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  private async saveTokenCache(tokens: any): Promise<void> {
    try {
      const cacheDir = path.dirname(this.tokenCachePath);
      await fs.mkdir(cacheDir, { recursive: true });

      const cache: TokenCache = {
        access_token: tokens.access_token,
        token_type: tokens.token_type,
        expires_in: tokens.expires_in,
        refresh_token: tokens.refresh_token,
        scope: tokens.scope,
        expires_at: Date.now() + (tokens.expires_in * 1000),
      };

      await fs.writeFile(this.tokenCachePath, JSON.stringify(cache, null, 2));
    } catch (error) {
      console.error('Failed to save token cache:', error);
    }
  }

  private async refreshAccessToken(refreshToken: string): Promise<any> {
    const tokenUrl = 'https://accounts.spotify.com/api/token';

    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.config.clientId,
    });

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      throw new Error(`Failed to refresh token: ${response.statusText}`);
    }

    return await response.json();
  }

  async authenticate(): Promise<SpotifyApi> {
    if (this.spotifyApi) {
      return this.spotifyApi;
    }

    // Try to load cached tokens
    const cachedTokens = await this.loadTokenCache();

    if (cachedTokens) {
      // Check if token needs refresh
      if (cachedTokens.expires_at <= Date.now() + 5 * 60 * 1000) {
        console.error('Access token expired, refreshing...');
        try {
          const newTokens = await this.refreshAccessToken(cachedTokens.refresh_token);
          // Keep the refresh token if not provided in response
          if (!newTokens.refresh_token) {
            newTokens.refresh_token = cachedTokens.refresh_token;
          }
          await this.saveTokenCache(newTokens);

          this.spotifyApi = SpotifyApi.withAccessToken(this.config.clientId, newTokens);
          return this.spotifyApi;
        } catch (error) {
          console.error('Failed to refresh token, starting new auth flow:', error);
          // Continue to full auth flow below
        }
      } else {
        console.error('Using cached access token');
        this.spotifyApi = SpotifyApi.withAccessToken(this.config.clientId, cachedTokens);
        return this.spotifyApi;
      }
    }

    // Start full PKCE auth flow
    console.error('Starting Spotify authentication...');

    const codeVerifier = this.generateCodeVerifier();
    const codeChallenge = await this.generateCodeChallenge(codeVerifier);
    const state = crypto.randomBytes(16).toString('hex');

    const authUrl = new URL('https://accounts.spotify.com/authorize');
    authUrl.searchParams.append('client_id', this.config.clientId);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('redirect_uri', this.config.redirectUri);
    authUrl.searchParams.append('code_challenge_method', 'S256');
    authUrl.searchParams.append('code_challenge', codeChallenge);
    authUrl.searchParams.append('state', state);
    authUrl.searchParams.append('scope', this.config.scopes.join(' '));

    console.error('Opening browser for authentication...');
    console.error(`If the browser doesn't open, visit: ${authUrl.toString()}`);

    // Start callback server and open browser
    const callbackPromise = startOAuthCallbackServer(8888);
    await open(authUrl.toString());

    const { code, state: returnedState } = await callbackPromise;

    if (state !== returnedState) {
      throw new Error('State mismatch - possible CSRF attack');
    }

    // Exchange code for tokens
    const tokenUrl = 'https://accounts.spotify.com/api/token';
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.config.redirectUri,
      client_id: this.config.clientId,
      code_verifier: codeVerifier,
    });

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to exchange code for tokens: ${response.statusText} - ${errorText}`);
    }

    const tokens = await response.json();
    await this.saveTokenCache(tokens);

    console.error('Authentication successful!');
    this.spotifyApi = SpotifyApi.withAccessToken(this.config.clientId, tokens);
    return this.spotifyApi;
  }

  getApi(): SpotifyApi {
    if (!this.spotifyApi) {
      throw new Error('Not authenticated. Call authenticate() first.');
    }
    return this.spotifyApi;
  }
}
