#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { SpotifyAuth } from './auth.js';

// Get credentials from environment variables
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;

if (!SPOTIFY_CLIENT_ID) {
  console.error('Error: SPOTIFY_CLIENT_ID environment variable is required');
  process.exit(1);
}

// Define scopes for user access
const SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-library-read',
  'user-library-modify',
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-public',
  'playlist-modify-private',
  'user-top-read',
  'user-read-recently-played',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
];

const spotifyAuth = new SpotifyAuth({
  clientId: SPOTIFY_CLIENT_ID,
  redirectUri: 'http://127.0.0.1:8888/callback',
  scopes: SCOPES,
});

const server = new Server(
  {
    name: 'spotify-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'search_tracks',
        description: 'Search for tracks on Spotify',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query for tracks',
            },
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 10)',
              default: 10,
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_track',
        description: 'Get detailed information about a specific track by ID',
        inputSchema: {
          type: 'object',
          properties: {
            track_id: {
              type: 'string',
              description: 'Spotify track ID',
            },
          },
          required: ['track_id'],
        },
      },
      {
        name: 'search_artists',
        description: 'Search for artists on Spotify',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query for artists',
            },
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 10)',
              default: 10,
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_artist',
        description: 'Get detailed information about a specific artist by ID',
        inputSchema: {
          type: 'object',
          properties: {
            artist_id: {
              type: 'string',
              description: 'Spotify artist ID',
            },
          },
          required: ['artist_id'],
        },
      },
      {
        name: 'get_artist_top_tracks',
        description: 'Get top tracks for a specific artist',
        inputSchema: {
          type: 'object',
          properties: {
            artist_id: {
              type: 'string',
              description: 'Spotify artist ID',
            },
            market: {
              type: 'string',
              description: 'ISO 3166-1 alpha-2 country code (default: US)',
              default: 'US',
            },
          },
          required: ['artist_id'],
        },
      },
      {
        name: 'search_albums',
        description: 'Search for albums on Spotify',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query for albums',
            },
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 10)',
              default: 10,
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_album',
        description: 'Get detailed information about a specific album by ID',
        inputSchema: {
          type: 'object',
          properties: {
            album_id: {
              type: 'string',
              description: 'Spotify album ID',
            },
          },
          required: ['album_id'],
        },
      },
      {
        name: 'search_playlists',
        description: 'Search for playlists on Spotify',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query for playlists',
            },
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 10)',
              default: 10,
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_playlist',
        description: 'Get detailed information about a specific playlist by ID',
        inputSchema: {
          type: 'object',
          properties: {
            playlist_id: {
              type: 'string',
              description: 'Spotify playlist ID',
            },
          },
          required: ['playlist_id'],
        },
      },
      {
        name: 'get_current_user',
        description: 'Get the current user\'s profile information',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'get_user_playlists',
        description: 'Get the current user\'s playlists',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 20)',
              default: 20,
            },
          },
        },
      },
      {
        name: 'get_user_top_tracks',
        description: 'Get the current user\'s top tracks',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 20)',
              default: 20,
            },
            time_range: {
              type: 'string',
              description: 'Time range: short_term (4 weeks), medium_term (6 months), long_term (several years)',
              enum: ['short_term', 'medium_term', 'long_term'],
              default: 'medium_term',
            },
          },
        },
      },
      {
        name: 'get_user_top_artists',
        description: 'Get the current user\'s top artists',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 20)',
              default: 20,
            },
            time_range: {
              type: 'string',
              description: 'Time range: short_term (4 weeks), medium_term (6 months), long_term (several years)',
              enum: ['short_term', 'medium_term', 'long_term'],
              default: 'medium_term',
            },
          },
        },
      },
      {
        name: 'get_recently_played',
        description: 'Get the current user\'s recently played tracks',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 20)',
              default: 20,
            },
          },
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const api = await spotifyAuth.authenticate();

    switch (name) {
      case 'search_tracks': {
        const { query, limit = 10 } = args as { query: string; limit?: number };
        const results = await api.search(query, ['track'], undefined, Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(results.tracks, null, 2),
            },
          ],
        };
      }

      case 'get_track': {
        const { track_id } = args as { track_id: string };
        const track = await api.tracks.get(track_id);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(track, null, 2),
            },
          ],
        };
      }

      case 'search_artists': {
        const { query, limit = 10 } = args as { query: string; limit?: number };
        const results = await api.search(query, ['artist'], undefined, Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(results.artists, null, 2),
            },
          ],
        };
      }

      case 'get_artist': {
        const { artist_id } = args as { artist_id: string };
        const artist = await api.artists.get(artist_id);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(artist, null, 2),
            },
          ],
        };
      }

      case 'get_artist_top_tracks': {
        const { artist_id, market = 'US' } = args as { artist_id: string; market?: string };
        const tracks = await api.artists.topTracks(artist_id, market as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(tracks, null, 2),
            },
          ],
        };
      }

      case 'search_albums': {
        const { query, limit = 10 } = args as { query: string; limit?: number };
        const results = await api.search(query, ['album'], undefined, Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(results.albums, null, 2),
            },
          ],
        };
      }

      case 'get_album': {
        const { album_id } = args as { album_id: string };
        const album = await api.albums.get(album_id);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(album, null, 2),
            },
          ],
        };
      }

      case 'search_playlists': {
        const { query, limit = 10 } = args as { query: string; limit?: number };
        const results = await api.search(query, ['playlist'], undefined, Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(results.playlists, null, 2),
            },
          ],
        };
      }

      case 'get_playlist': {
        const { playlist_id } = args as { playlist_id: string };
        const playlist = await api.playlists.getPlaylist(playlist_id);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(playlist, null, 2),
            },
          ],
        };
      }

      case 'get_current_user': {
        const user = await api.currentUser.profile();

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(user, null, 2),
            },
          ],
        };
      }

      case 'get_user_playlists': {
        const { limit = 20 } = args as { limit?: number };
        const playlists = await api.currentUser.playlists.playlists(Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(playlists, null, 2),
            },
          ],
        };
      }

      case 'get_user_top_tracks': {
        const { limit = 20, time_range = 'medium_term' } = args as {
          limit?: number;
          time_range?: 'short_term' | 'medium_term' | 'long_term';
        };
        const tracks = await api.currentUser.topItems('tracks', time_range, Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(tracks, null, 2),
            },
          ],
        };
      }

      case 'get_user_top_artists': {
        const { limit = 20, time_range = 'medium_term' } = args as {
          limit?: number;
          time_range?: 'short_term' | 'medium_term' | 'long_term';
        };
        const artists = await api.currentUser.topItems('artists', time_range, Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(artists, null, 2),
            },
          ],
        };
      }

      case 'get_recently_played': {
        const { limit = 20 } = args as { limit?: number };
        const tracks = await api.player.getRecentlyPlayedTracks(Math.min(limit, 50) as any);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(tracks, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Spotify MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});