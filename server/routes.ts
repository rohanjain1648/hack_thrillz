import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertMemoryThreadSchema, insertMemoryResponseSchema, insertHeartEchoSchema } from "@shared/schema";
import { randomUUID } from "crypto";
import cron from "node-cron";
import { analyzeMoodFromText, transcribeAudio, blendCoupleMoods, generateConversationStarters, generateSpeech, generateMoodVoiceResponse, generateMoodEmbedding, type MoodAnalysis } from "./ai";
import { generateMoodPlaylist, blendCouplePlaylist, searchTracks, getUncachableSpotifyClient } from "./spotify";
import multer from "multer";

interface WebSocketClient extends WebSocket {
  isAlive?: boolean;
  userId?: string;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Setup multer for file uploads
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
  });
  
  // WebSocket server for real-time features
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws' 
  });

  const clients = new Set<WebSocketClient>();

  // WebSocket connection handling
  wss.on('connection', (ws: WebSocketClient) => {
    ws.isAlive = true;
    clients.add(ws);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'authenticate') {
          ws.userId = message.userId;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  // Heartbeat to keep connections alive
  setInterval(() => {
    clients.forEach((ws) => {
      if (!ws.isAlive) {
        clients.delete(ws);
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  // Broadcast to all connected clients
  function broadcast(message: any) {
    const messageStr = JSON.stringify(message);
    clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  // User session management
  app.post('/api/auth/session', async (req, res) => {
    try {
      const sessionId = randomUUID();
      const user = await storage.createUser({ sessionId });
      res.json({ user, sessionId });
    } catch (error) {
      console.error('Session creation error:', error);
      res.status(500).json({ error: 'Failed to create session' });
    }
  });

  app.get('/api/auth/session/:sessionId', async (req, res) => {
    try {
      const { sessionId } = req.params;
      const user = await storage.getUserBySessionId(sessionId);
      
      if (!user) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      res.json({ user });
    } catch (error) {
      console.error('Session retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve session' });
    }
  });

  // Memory threads
  app.get('/api/threads/nearby', async (req, res) => {
    try {
      const { lat, lng, radius = 5 } = req.query;
      
      if (!lat || !lng) {
        return res.status(400).json({ error: 'Latitude and longitude are required' });
      }

      const threads = await storage.getMemoryThreadsNearLocation(
        parseFloat(lat as string),
        parseFloat(lng as string),
        parseFloat(radius as string)
      );
      
      res.json(threads);
    } catch (error) {
      console.error('Nearby threads error:', error);
      res.status(500).json({ error: 'Failed to fetch nearby threads' });
    }
  });

  app.post('/api/threads', async (req, res) => {
    try {
      const threadData = insertMemoryThreadSchema.parse(req.body);
      const thread = await storage.createMemoryThread(threadData);
      
      // Broadcast new thread to all clients
      broadcast({
        type: 'new_thread',
        thread
      });
      
      res.json(thread);
    } catch (error) {
      console.error('Thread creation error:', error);
      res.status(500).json({ error: 'Failed to create memory thread' });
    }
  });

  app.get('/api/threads/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const thread = await storage.getMemoryThread(id);
      
      if (!thread) {
        return res.status(404).json({ error: 'Thread not found' });
      }
      
      res.json(thread);
    } catch (error) {
      console.error('Thread retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve thread' });
    }
  });

  // Memory responses
  app.get('/api/threads/:threadId/responses', async (req, res) => {
    try {
      const { threadId } = req.params;
      const responses = await storage.getResponsesForThread(threadId);
      res.json(responses);
    } catch (error) {
      console.error('Responses retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve responses' });
    }
  });

  app.post('/api/threads/:threadId/responses', async (req, res) => {
    try {
      const { threadId } = req.params;
      const responseData = insertMemoryResponseSchema.parse({
        ...req.body,
        threadId
      });
      
      const response = await storage.createMemoryResponse(responseData);
      
      // Broadcast new response to all clients
      broadcast({
        type: 'new_response',
        threadId,
        response
      });
      
      res.json(response);
    } catch (error) {
      console.error('Response creation error:', error);
      res.status(500).json({ error: 'Failed to create response' });
    }
  });

  // Heart echoes
  app.post('/api/heart-echoes', async (req, res) => {
    try {
      const heartEchoData = insertHeartEchoSchema.parse(req.body);
      const heartEcho = await storage.createHeartEcho(heartEchoData);
      
      // Broadcast heart echo with ripple effect
      broadcast({
        type: 'heart_echo',
        heartEcho,
        ripple: {
          x: heartEcho.latitude,
          y: heartEcho.longitude,
          timestamp: Date.now()
        }
      });
      
      res.json(heartEcho);
    } catch (error) {
      console.error('Heart echo creation error:', error);
      res.status(500).json({ error: 'Failed to create heart echo' });
    }
  });

  app.get('/api/threads/:threadId/heart-echoes', async (req, res) => {
    try {
      const { threadId } = req.params;
      const heartEchoes = await storage.getHeartEchosForThread(threadId);
      res.json(heartEchoes);
    } catch (error) {
      console.error('Heart echoes retrieval error:', error);
      res.status(500).json({ error: 'Failed to retrieve heart echoes' });
    }
  });

  // AI-powered mood detection endpoints
  app.post('/api/mood/analyze-text', async (req, res) => {
    try {
      const { text, userId } = req.body;
      
      if (!text || !userId) {
        return res.status(400).json({ error: 'Text and userId are required' });
      }

      const moodAnalysis = await analyzeMoodFromText(text);
      
      // Generate mood embedding for advanced tracking
      const embedding = await generateMoodEmbedding(moodAnalysis);
      
      // Store mood analysis (simplified for hackathon - using localStorage on frontend)
      res.json({
        id: randomUUID(),
        userId,
        ...moodAnalysis,
        embedding,
        inputText: text,
        inputType: 'text',
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Mood analysis error:', error);
      res.status(500).json({ error: 'Failed to analyze mood' });
    }
  });

  app.post('/api/mood/analyze-voice', upload.single('audio'), async (req, res) => {
    try {
      const { userId } = req.body;
      
      if (!req.file || !userId) {
        return res.status(400).json({ error: 'Audio file and userId are required' });
      }

      // Transcribe audio first
      const transcription = await transcribeAudio(req.file.buffer);
      
      // Then analyze mood from transcription
      const moodAnalysis = await analyzeMoodFromText(transcription);
      
      // Generate mood embedding for advanced tracking
      const embedding = await generateMoodEmbedding(moodAnalysis);
      
      const result = {
        id: randomUUID(),
        userId,
        transcription,
        ...moodAnalysis,
        embedding,
        inputText: transcription,
        inputType: 'voice',
        createdAt: new Date().toISOString()
      };
      
      res.json(result);
    } catch (error) {
      console.error('Voice mood analysis error:', error);
      res.status(500).json({ error: 'Failed to analyze voice mood' });
    }
  });

  app.post('/api/mood/blend-couple', async (req, res) => {
    try {
      const { mood1, mood2 } = req.body;
      
      if (!mood1 || !mood2) {
        return res.status(400).json({ error: 'Two mood analyses are required' });
      }

      const blendResult = await blendCoupleMoods(mood1, mood2);
      
      res.json({
        id: randomUUID(),
        ...blendResult,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Couple mood blend error:', error);
      res.status(500).json({ error: 'Failed to blend couple moods' });
    }
  });

  app.post('/api/mood/conversation-starters', async (req, res) => {
    try {
      const { mood } = req.body;
      
      if (!mood) {
        return res.status(400).json({ error: 'Mood analysis is required' });
      }

      const starters = await generateConversationStarters(mood);
      
      res.json({ 
        conversationStarters: starters,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Conversation starters error:', error);
      res.status(500).json({ error: 'Failed to generate conversation starters' });
    }
  });

  // Couple connection management
  app.post('/api/couple/connect', async (req, res) => {
    try {
      const { userId } = req.body;
      const connectionCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      // For hackathon demo - store in memory/localStorage
      res.json({
        id: randomUUID(),
        connectionCode,
        userId,
        isActive: true,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Couple connection error:', error);
      res.status(500).json({ error: 'Failed to create couple connection' });
    }
  });

  app.post('/api/couple/join', async (req, res) => {
    try {
      const { connectionCode, userId } = req.body;
      
      if (!connectionCode || !userId) {
        return res.status(400).json({ error: 'Connection code and userId are required' });
      }

      // For hackathon demo - simulate successful connection
      res.json({
        id: randomUUID(),
        connectionCode,
        userId,
        partnerId: randomUUID(), // Mock partner ID
        isActive: true,
        connectedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Couple join error:', error);
      res.status(500).json({ error: 'Failed to join couple connection' });
    }
  });

  // Voice feedback and TTS endpoints
  app.post('/api/mood/voice-response', async (req, res) => {
    try {
      const { mood, voice = 'nova' } = req.body;
      
      if (!mood) {
        return res.status(400).json({ error: 'Mood data is required' });
      }

      // Generate empathetic text response
      const responseText = await generateMoodVoiceResponse(mood);
      
      // Convert to speech
      const audioBuffer = await generateSpeech(responseText, voice);
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
        'Content-Disposition': 'inline; filename="mood-response.mp3"'
      });
      
      res.send(Buffer.from(audioBuffer));
    } catch (error) {
      console.error('Voice response error:', error);
      res.status(500).json({ error: 'Failed to generate voice response' });
    }
  });

  // Generate TTS for love notes
  app.post('/api/tts/generate', async (req, res) => {
    try {
      const { text, voice = 'nova' } = req.body;
      
      if (!text) {
        return res.status(400).json({ error: 'Text is required' });
      }

      const audioBuffer = await generateSpeech(text, voice);
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
        'Content-Disposition': 'inline; filename="love-note.mp3"'
      });
      
      res.send(Buffer.from(audioBuffer));
    } catch (error) {
      console.error('TTS generation error:', error);
      res.status(500).json({ error: 'Failed to generate speech' });
    }
  });

  // Spotify playlist generation based on mood
  app.post('/api/spotify/generate-playlist', async (req, res) => {
    try {
      const { mood, playlistName } = req.body;
      
      if (!mood) {
        return res.status(400).json({ error: 'Mood analysis is required' });
      }

      const playlist = await generateMoodPlaylist(mood, playlistName);
      
      res.json(playlist);
    } catch (error) {
      console.error('Playlist generation error:', error);
      res.status(500).json({ error: 'Failed to generate playlist' });
    }
  });

  // Get top 10 song recommendations based on mood
  app.post('/api/spotify/recommendations', async (req, res) => {
    try {
      const { mood } = req.body;
      
      if (!mood) {
        return res.status(400).json({ error: 'Mood analysis is required' });
      }

      const spotify = await getUncachableSpotifyClient();
      
      // Map mood to genres for recommendations
      const moodGenreMapping: Record<string, string[]> = {
        'joy': ['pop', 'dance', 'funk', 'happy'],
        'love': ['r-n-b', 'soul', 'romantic', 'pop'],
        'sad': ['blues', 'sad', 'indie', 'alternative'],
        'excited': ['electronic', 'dance', 'pop-punk', 'rock'],
        'calm': ['ambient', 'chill', 'lo-fi', 'classical'],
        'angry': ['metal', 'punk', 'rock', 'hardcore'],
        'nostalgic': ['indie', 'alternative', 'classic-rock', 'oldies']
      };
      
      const genres = moodGenreMapping[mood.emotion.toLowerCase()] || ['pop', 'indie'];
      
      // Get recommendations
      const recommendations = await spotify.recommendations.get({
        seed_genres: genres.slice(0, 3),
        limit: 10,
        target_energy: mood.intensity || 0.5,
        target_valence: mood.intensity || 0.5
      });

      const tracks = recommendations.tracks.map((track: any) => ({
        id: track.id,
        name: track.name,
        artists: track.artists.map((artist: any) => artist.name),
        preview_url: track.preview_url,
        external_urls: track.external_urls,
        album: {
          name: track.album.name,
          images: track.album.images
        },
        duration_ms: track.duration_ms
      }));

      res.json({
        tracks,
        mood: mood.emotion,
        total: tracks.length
      });
    } catch (error) {
      console.error('Spotify recommendations error:', error);
      res.status(500).json({ error: 'Failed to get song recommendations' });
    }
  });

  // Generate couple playlist based on blended moods
  app.post('/api/spotify/couple-playlist', async (req, res) => {
    try {
      const { mood1, mood2, playlistName } = req.body;
      
      if (!mood1 || !mood2) {
        return res.status(400).json({ error: 'Two mood analyses are required' });
      }

      const playlist = await blendCouplePlaylist(mood1, mood2, playlistName);
      
      res.json(playlist);
    } catch (error) {
      console.error('Couple playlist generation error:', error);
      res.status(500).json({ error: 'Failed to generate couple playlist' });
    }
  });

  // Search Spotify tracks
  app.get('/api/spotify/search', async (req, res) => {
    try {
      const { q, limit = 20 } = req.query;
      
      if (!q) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const tracks = await searchTracks(q as string, parseInt(limit as string));
      
      res.json({ tracks });
    } catch (error) {
      console.error('Spotify search error:', error);
      res.status(500).json({ error: 'Failed to search tracks' });
    }
  });

  // Scheduled task for sunrise content clearing
  cron.schedule('0 6 * * *', async () => {
    try {
      await storage.deleteExpiredThreads();
      console.log('Expired threads cleaned up at sunrise');
      
      // Broadcast sunrise notification
      broadcast({
        type: 'sunrise_clearing',
        message: 'Sunrise has arrived - yesterday\'s whispers fade into memory...'
      });
    } catch (error) {
      console.error('Sunrise cleanup error:', error);
    }
  });

  return httpServer;
}
