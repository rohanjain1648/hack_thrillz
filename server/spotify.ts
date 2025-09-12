import { SpotifyApi } from "@spotify/web-api-ts-sdk";

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=spotify',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);
   const refreshToken =
    connectionSettings?.settings?.oauth?.credentials?.refresh_token;
  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;
const clientId = connectionSettings?.settings?.oauth?.credentials?.client_id;
  const expiresIn = connectionSettings.settings?.oauth?.credentials?.expires_in;
  if (!connectionSettings || (!accessToken || !clientId || !refreshToken)) {
    throw new Error('Spotify not connected');
  }
  return {accessToken, clientId, refreshToken, expiresIn};
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
// Always call this function again to get a fresh client.
export async function getUncachableSpotifyClient() {
  const {accessToken, clientId, refreshToken, expiresIn} = await getAccessToken();

  const spotify = SpotifyApi.withAccessToken(clientId, {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: expiresIn || 3600,
    refresh_token: refreshToken,
  });

  return spotify;
}

// Mood to music genre mapping
const moodGenreMapping: Record<string, string[]> = {
  // Positive emotions
  'joy': ['pop', 'dance', 'funk', 'happy', 'party'],
  'happiness': ['pop', 'dance', 'funk', 'happy', 'party'],
  'excited': ['electronic', 'dance', 'pop-punk', 'rock'],
  'euphoria': ['trance', 'house', 'electronic', 'dance'],
  'bliss': ['chill', 'ambient', 'new-age', 'classical'],
  'contentment': ['folk', 'indie', 'acoustic', 'singer-songwriter'],
  'gratitude': ['gospel', 'soul', 'r-n-b', 'acoustic'],
  'love': ['r-n-b', 'soul', 'romantic', 'pop'],
  'passion': ['latin', 'jazz', 'blues', 'rock'],
  'tenderness': ['indie', 'folk', 'acoustic', 'singer-songwriter'],
  'serenity': ['ambient', 'new-age', 'classical', 'chill'],
  'hope': ['indie', 'folk', 'gospel', 'alternative'],
  'wonder': ['classical', 'ambient', 'world-music', 'experimental'],
  
  // Complex/nostalgic emotions
  'nostalgia': ['indie', 'alternative', 'classic-rock', 'oldies'],
  'melancholy': ['indie', 'alternative', 'folk', 'sad'],
  'wistfulness': ['indie-folk', 'alternative', 'singer-songwriter'],
  'longing': ['blues', 'folk', 'indie', 'alternative'],
  'bittersweet': ['indie', 'alternative', 'folk', 'singer-songwriter'],
  
  // Negative emotions
  'sadness': ['blues', 'sad', 'indie', 'alternative'],
  'stress': ['ambient', 'chill', 'lo-fi', 'classical'],
  'anxiety': ['ambient', 'chill', 'lo-fi', 'new-age'],
  'frustration': ['rock', 'punk', 'metal', 'grunge'],
  'anger': ['metal', 'punk', 'rock', 'hardcore'],
  
  // Neutral/calm
  'neutral': ['pop', 'indie', 'alternative', 'chill'],
  'calm': ['ambient', 'chill', 'lo-fi', 'classical'],
  'peaceful': ['new-age', 'ambient', 'classical', 'nature'],
  'anticipation': ['electronic', 'synthwave', 'pop', 'indie']
};

// Energy level mapping based on mood intensity
function getEnergyLevel(emotion: string, intensity: number): { min: number, max: number } {
  const highEnergyEmotions = ['joy', 'excited', 'euphoria', 'passion', 'anger', 'frustration'];
  const lowEnergyEmotions = ['sadness', 'melancholy', 'serenity', 'calm', 'peaceful', 'stress', 'anxiety'];
  
  if (highEnergyEmotions.includes(emotion.toLowerCase())) {
    return { min: 0.6 + (intensity * 0.4), max: 1.0 };
  } else if (lowEnergyEmotions.includes(emotion.toLowerCase())) {
    return { min: 0.0, max: 0.4 + (intensity * 0.3) };
  } else {
    // Medium energy emotions
    return { min: 0.3, max: 0.7 + (intensity * 0.3) };
  }
}

// Valence (positivity) mapping
function getValenceLevel(emotion: string, emotionCategory: string): { min: number, max: number } {
  switch (emotionCategory) {
    case 'positive':
      return { min: 0.6, max: 1.0 };
    case 'negative':
      return { min: 0.0, max: 0.4 };
    case 'complex':
      return { min: 0.2, max: 0.8 }; // Wide range for complex emotions
    default:
      return { min: 0.4, max: 0.7 };
  }
}

export async function generateMoodPlaylist(mood: any, playlistName?: string): Promise<any> {
  try {
    const spotify = await getUncachableSpotifyClient();
    
    // Get user profile
    const user = await spotify.currentUser.profile();
    
    // Map mood to genres
    const genres = moodGenreMapping[mood.emotion.toLowerCase()] || moodGenreMapping['neutral'];
    const energy = getEnergyLevel(mood.emotion, mood.intensity);
    const valence = getValenceLevel(mood.emotion, mood.emotionCategory || 'neutral');
    
    // Get recommendations based on mood
    const recommendations = await spotify.recommendations.get({
      seed_genres: genres.slice(0, 3), // Spotify allows max 5 seeds, using 3 for genres
      target_energy: (energy.min + energy.max) / 2,
      min_energy: energy.min,
      max_energy: energy.max,
      target_valence: (valence.min + valence.max) / 2,
      min_valence: valence.min,
      max_valence: valence.max,
      limit: 30
    });

    if (recommendations.tracks.length === 0) {
      throw new Error('No tracks found for this mood');
    }

    // Create playlist
    const playlistTitle = playlistName || `${mood.emotion.charAt(0).toUpperCase() + mood.emotion.slice(1)} Vibes - ${new Date().toLocaleDateString()}`;
    const playlistDescription = `A playlist generated based on your ${mood.emotion} mood (${Math.round(mood.intensity * 100)}% intensity). ${mood.description}`;
    
    const playlist = await spotify.playlists.createPlaylist(user.id, {
      name: playlistTitle,
      description: playlistDescription,
      public: false
    });

    // Add tracks to playlist
    const trackUris = recommendations.tracks.map(track => track.uri);
    await spotify.playlists.addItemsToPlaylist(playlist.id, trackUris);

    return {
      id: playlist.id,
      name: playlist.name,
      description: playlist.description,
      external_urls: playlist.external_urls,
      tracks: recommendations.tracks.map(track => ({
        id: track.id,
        name: track.name,
        artists: track.artists.map(artist => artist.name),
        preview_url: track.preview_url,
        external_urls: track.external_urls
      })),
      mood: mood,
      createdAt: new Date().toISOString()
    };
  } catch (error: any) {
    console.error('Spotify playlist generation error:', error);
    throw new Error(`Failed to generate playlist: ${error?.message || 'Unknown error'}`);
  }
}

export async function blendCouplePlaylist(mood1: any, mood2: any, playlistName?: string): Promise<any> {
  try {
    const spotify = await getUncachableSpotifyClient();
    const user = await spotify.currentUser.profile();

    // Combine genres from both moods
    const genres1 = moodGenreMapping[mood1.emotion.toLowerCase()] || moodGenreMapping['neutral'];
    const genres2 = moodGenreMapping[mood2.emotion.toLowerCase()] || moodGenreMapping['neutral'];
    const combinedGenres = Array.from(new Set([...genres1, ...genres2])).slice(0, 3);

    // Average energy and valence levels
    const energy1 = getEnergyLevel(mood1.emotion, mood1.intensity);
    const energy2 = getEnergyLevel(mood2.emotion, mood2.intensity);
    const valence1 = getValenceLevel(mood1.emotion, mood1.emotionCategory || 'neutral');
    const valence2 = getValenceLevel(mood2.emotion, mood2.emotionCategory || 'neutral');

    const avgEnergy = {
      min: (energy1.min + energy2.min) / 2,
      max: (energy1.max + energy2.max) / 2
    };
    const avgValence = {
      min: (valence1.min + valence2.min) / 2,
      max: (valence1.max + valence2.max) / 2
    };

    // Get blended recommendations
    const recommendations = await spotify.recommendations.get({
      seed_genres: combinedGenres,
      target_energy: (avgEnergy.min + avgEnergy.max) / 2,
      min_energy: avgEnergy.min,
      max_energy: avgEnergy.max,
      target_valence: (avgValence.min + avgValence.max) / 2,
      min_valence: avgValence.min,
      max_valence: avgValence.max,
      limit: 30
    });

    if (recommendations.tracks.length === 0) {
      throw new Error('No tracks found for couple mood blend');
    }

    // Create couple playlist
    const playlistTitle = playlistName || `Couple Vibes: ${mood1.emotion} + ${mood2.emotion} - ${new Date().toLocaleDateString()}`;
    const playlistDescription = `A blended playlist for two hearts feeling ${mood1.emotion} and ${mood2.emotion}. Created with love.`;
    
    const playlist = await spotify.playlists.createPlaylist(user.id, {
      name: playlistTitle,
      description: playlistDescription,
      public: false
    });

    // Add tracks to playlist
    const trackUris = recommendations.tracks.map(track => track.uri);
    await spotify.playlists.addItemsToPlaylist(playlist.id, trackUris);

    return {
      id: playlist.id,
      name: playlist.name,
      description: playlist.description,
      external_urls: playlist.external_urls,
      tracks: recommendations.tracks.map(track => ({
        id: track.id,
        name: track.name,
        artists: track.artists.map(artist => artist.name),
        preview_url: track.preview_url,
        external_urls: track.external_urls
      })),
      moods: { mood1, mood2 },
      createdAt: new Date().toISOString()
    };
  } catch (error: any) {
    console.error('Couple playlist generation error:', error);
    throw new Error(`Failed to generate couple playlist: ${error?.message || 'Unknown error'}`);
  }
}

export async function searchTracks(query: string, limit: number = 20): Promise<any> {
  try {
    const spotify = await getUncachableSpotifyClient();
    
    const results = await spotify.search(query, ['track'], 'US', Math.min(limit, 50) as 50);
    
    return results.tracks.items.map(track => ({
      id: track.id,
      name: track.name,
      artists: track.artists.map(artist => artist.name),
      album: track.album.name,
      preview_url: track.preview_url,
      external_urls: track.external_urls,
      duration_ms: track.duration_ms
    }));
  } catch (error: any) {
    console.error('Spotify search error:', error);
    throw new Error(`Failed to search tracks: ${error?.message || 'Unknown error'}`);
  }
}