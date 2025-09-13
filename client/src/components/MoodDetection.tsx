import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Mic, MicOff, Type, Sparkles, Brain, Heart, Users, Music, VolumeX, Volume2, ExternalLink, Play, Pause } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface MoodAnalysis {
  id: string;
  emotion: string;
  intensity: number;
  confidence: number;
  keywords: string[];
  description: string;
  inputText?: string;
  inputType: 'text' | 'voice';
  transcription?: string;
  embedding?: number[];
  emotionCategory?: string;
  subEmotions?: string[];
}

interface SpotifyPlaylist {
  id: string;
  name: string;
  description: string;
  external_urls: { spotify: string };
  tracks: Array<{
    id: string;
    name: string;
    artists: string[];
    preview_url?: string;
    external_urls: { spotify: string };
  }>;
}

interface SpotifyTrack {
  id: string;
  name: string;
  artists: string[];
  preview_url?: string;
  external_urls: { spotify: string };
  album: {
    name: string;
    images: Array<{ url: string; height: number; width: number }>;
  };
}

interface MoodDetectionProps {
  userId: string;
  onMoodAnalyzed?: (mood: MoodAnalysis) => void;
}

export default function MoodDetection({ userId, onMoodAnalyzed }: MoodDetectionProps) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [currentMood, setCurrentMood] = useState<MoodAnalysis | null>(null);
  const [mode, setMode] = useState<'text' | 'voice'>('text');
  const [generatedPlaylist, setGeneratedPlaylist] = useState<SpotifyPlaylist | null>(null);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [recommendedSongs, setRecommendedSongs] = useState<SpotifyTrack[]>([]);
  const [currentlyPlayingSong, setCurrentlyPlayingSong] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const songPreviewRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();


  // Generate voice response for mood
  const generateVoiceResponseMutation = useMutation({
    mutationFn: async (mood: MoodAnalysis) => {
      const response = await fetch('/api/mood/voice-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood, voice: 'nova' })
      });
      if (!response.ok) throw new Error('Failed to generate voice response');
      return response.blob();
    },
    onSuccess: (audioBlob) => {
      const audioUrl = URL.createObjectURL(audioBlob);
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
        setIsPlayingVoice(true);
      }
    },
    onError: (error) => {
      console.error('Voice response error:', error);
    }
  });

  const generatePlaylistMutation = useMutation({
    mutationFn: async (mood: MoodAnalysis) => {
      const response = await apiRequest('POST', '/api/spotify/generate-playlist', {
        mood,
        playlistName: `${mood.emotion.charAt(0).toUpperCase() + mood.emotion.slice(1)} Vibes`
      });
      return response.json();
    },
    onSuccess: (playlist) => {
      // Store playlist for easy access
      localStorage.setItem('currentPlaylist', JSON.stringify(playlist));
      
      toast({
        title: "🎵 Playlist Created!",
        description: `"${playlist.name}" with ${playlist.tracks.length} songs based on your ${currentMood?.emotion} mood`,
      });
    },
    onError: (error) => {
      console.error('Playlist generation error:', error);
      toast({
        title: "Spotify Connection Needed",
        description: "To get personalized song recommendations, please connect your Spotify account using the setup guide.",
        variant: "default"
      });
    }
  });

  const getSongRecommendations = useMutation({
    mutationFn: async (mood: MoodAnalysis): Promise<{ tracks: SpotifyTrack[]; total: number; mood: string }> => {
      const response = await apiRequest('POST', '/api/spotify/recommendations', {
        mood,
        limit: 10
      });
      return response.json();
    },
    onSuccess: (data) => {
      setRecommendedSongs(data.tracks);
      toast({
        title: "🎵 Songs Found!",
        description: `Found ${data.total} perfect songs for your ${data.mood} mood`,
      });
    },
    onError: (error) => {
      console.error('Song recommendations error:', error);
      toast({
        title: "Spotify Connection Needed",
        description: "To get song recommendations, please connect your Spotify account using the setup guide.",
        variant: "default"
      });
    }
  });

  const analyzeMoodMutation = useMutation({
    mutationFn: async (data: { text?: string; audio?: Blob }): Promise<MoodAnalysis> => {
      if (data.text) {
        const response = await apiRequest('POST', '/api/mood/analyze-text', {
          text: data.text,
          userId
        });
        return response.json();
      } else if (data.audio) {
        const formData = new FormData();
        formData.append('audio', data.audio, 'recording.webm');
        formData.append('userId', userId);
        
        return fetch('/api/mood/analyze-voice', {
          method: 'POST',
          body: formData,
        }).then(res => res.json());
      }
      throw new Error('No input provided');
    },
    onSuccess: (mood: MoodAnalysis) => {
      setCurrentMood(mood);
      onMoodAnalyzed?.(mood);
      
      // Store current mood globally for AR and other features
      localStorage.setItem('currentMood', JSON.stringify(mood));
      
      // Store in mood history for tracking
      const storedMoods = JSON.parse(localStorage.getItem('user_moods') || '[]');
      storedMoods.push(mood);
      localStorage.setItem('user_moods', JSON.stringify(storedMoods));
      
      toast({
        title: "Mood Detected! ✨", 
        description: `You're feeling ${mood.emotion} with ${Math.round(mood.intensity * 100)}% intensity`,
      });
      
      // Auto-generate voice response
      generateVoiceResponseMutation.mutate(mood);
      
      // Auto-generate Spotify playlist
      generatePlaylistMutation.mutate(mood);
    },
    onError: (error) => {
      toast({
        title: "Analysis Failed",
        description: "Could not analyze your mood. Please try again.",
        variant: "destructive"
      });
      console.error('Mood analysis error:', error);
    }
  });

  const handleTextAnalysis = () => {
    if (!inputText.trim()) return;
    analyzeMoodMutation.mutate({ text: inputText });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        analyzeMoodMutation.mutate({ audio: audioBlob });
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorder.start();
      setIsRecording(true);
      
      toast({
        title: "Listening... 🎤",
        description: "Speak your thoughts and feelings for mood analysis",
      });
    } catch (error) {
      toast({
        title: "Microphone Error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive"
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleAudioEnd = () => {
    setIsPlayingVoice(false);
  };

  const handleSongPreviewPlay = (songId: string, previewUrl: string) => {
    if (currentlyPlayingSong === songId) {
      // Stop current song
      if (songPreviewRef.current) {
        songPreviewRef.current.pause();
        songPreviewRef.current.currentTime = 0;
      }
      setCurrentlyPlayingSong(null);
    } else {
      // Play new song
      if (songPreviewRef.current) {
        songPreviewRef.current.src = previewUrl;
        songPreviewRef.current.play();
        setCurrentlyPlayingSong(songId);
      }
    }
  };

  const handleSongPreviewEnd = () => {
    setCurrentlyPlayingSong(null);
  };

  const getEmotionColor = (emotion: string) => {
    const colors: Record<string, string> = {
      joy: 'from-yellow-400 to-orange-400',
      happiness: 'from-yellow-400 to-orange-400',
      sad: 'from-blue-400 to-indigo-500',
      excited: 'from-pink-400 to-red-500',
      calm: 'from-green-400 to-teal-500',
      anxious: 'from-purple-400 to-indigo-500',
      romantic: 'from-rose-400 to-pink-500',
      love: 'from-rose-400 to-pink-500',
      nostalgic: 'from-amber-400 to-orange-500',
      frustrated: 'from-red-400 to-orange-500',
      peaceful: 'from-cyan-400 to-blue-400',
      serenity: 'from-cyan-400 to-blue-400',
      hope: 'from-emerald-400 to-green-500',
      stress: 'from-red-400 to-orange-500',
      melancholy: 'from-indigo-400 to-purple-500',
      euphoria: 'from-pink-400 to-purple-500',
      bliss: 'from-cyan-300 to-blue-300',
      default: 'from-gray-400 to-gray-500'
    };
    return colors[emotion.toLowerCase()] || colors.default;
  };

  return (
    <div className="glass-strong p-8 rounded-3xl shadow-2xl space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-gradient-to-br from-purple via-sunset to-coral rounded-3xl flex items-center justify-center mx-auto animate-glow">
          <Brain className="w-8 h-8 text-white" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-gradient-magical mb-2">Mood Detection</h2>
          <p className="text-warm-gray/80 text-lg font-light">Share your thoughts and discover your emotional state</p>
        </div>
      </div>

      {/* Mode Selection */}
      <div className="flex space-x-4 p-2 glass rounded-2xl">
        <button
          onClick={() => setMode('text')}
          className={`flex-1 flex items-center justify-center space-x-3 px-6 py-4 rounded-xl transition-all duration-300 ${
            mode === 'text' 
              ? 'btn-magical text-white' 
              : 'text-warm-gray hover:bg-glass-border'
          }`}
          data-testid="button-text-mode"
        >
          <Type className="w-5 h-5" />
          <span className="font-medium">Text Input</span>
        </button>
        <button
          onClick={() => setMode('voice')}
          className={`flex-1 flex items-center justify-center space-x-3 px-6 py-4 rounded-xl transition-all duration-300 ${
            mode === 'voice' 
              ? 'btn-magical text-white' 
              : 'text-warm-gray hover:bg-glass-border'
          }`}
          data-testid="button-voice-mode"
        >
          <Mic className="w-5 h-5" />
          <span className="font-medium">Voice Input</span>
        </button>
      </div>

      {/* Input Section */}
      {mode === 'text' ? (
        <div className="space-y-4">
          <Textarea
            placeholder="How are you feeling right now? Share your thoughts, emotions, or what's on your mind..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="w-full px-6 py-4 glass border border-glass-border rounded-2xl text-white placeholder-warm-gray/60 focus:border-sunset focus:outline-none resize-none h-32 text-lg font-light transition-all duration-300"
            data-testid="input-mood-text"
          />
          <Button
            onClick={handleTextAnalysis}
            disabled={!inputText.trim() || analyzeMoodMutation.isPending}
            className="w-full btn-magical px-6 py-4 text-white font-medium text-lg hover-lift"
            data-testid="button-analyze-text"
          >
            {analyzeMoodMutation.isPending ? (
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Analyzing your emotions...</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5" />
                <span>Analyze Mood</span>
              </div>
            )}
          </Button>
        </div>
      ) : (
        <div className="space-y-6 text-center">
          <div className="w-32 h-32 mx-auto">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={analyzeMoodMutation.isPending}
              className={`w-full h-full rounded-full flex items-center justify-center transition-all duration-300 ${
                isRecording 
                  ? 'bg-gradient-to-br from-red-500 to-red-600 animate-pulse shadow-lg shadow-red-500/50' 
                  : 'btn-magical hover-lift animate-glow'
              }`}
              data-testid="button-voice-record"
            >
              {isRecording ? (
                <MicOff className="w-12 h-12 text-white" />
              ) : (
                <Mic className="w-12 h-12 text-white" />
              )}
            </button>
          </div>
          
          <div>
            <p className="text-warm-gray text-lg font-medium mb-2">
              {isRecording ? 'Listening... Tap to stop' : 'Tap to record your voice'}
            </p>
            <p className="text-warm-gray/60 text-sm">
              Speak naturally about your feelings and emotions
            </p>
          </div>
        </div>
      )}

      {/* Current Mood Display */}
      {currentMood && (
        <div className="memory-card p-6 space-y-6 animate-scale-in">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-white">Your Current Mood</h3>
            <Badge className={`bg-gradient-to-r ${getEmotionColor(currentMood.emotion)} text-white border-0 px-4 py-2 text-sm font-medium`}>
              {currentMood.emotion}
            </Badge>
          </div>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-warm-gray">Intensity</span>
                <span className="text-white font-medium">{Math.round(currentMood.intensity * 100)}%</span>
              </div>
              <Progress 
                value={currentMood.intensity * 100} 
                className="h-3 bg-glass-border"
              />
            </div>
            
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-warm-gray">Confidence</span>
                <span className="text-white font-medium">{Math.round(currentMood.confidence * 100)}%</span>
              </div>
              <Progress 
                value={currentMood.confidence * 100} 
                className="h-3 bg-glass-border"
              />
            </div>
          </div>
          
          {/* Song Recommendations Button */}
          <Button
            onClick={() => getSongRecommendations.mutate(currentMood)}
            disabled={getSongRecommendations.isPending}
            className="w-full btn-secondary px-6 py-3 text-white font-medium hover-lift"
            data-testid="button-get-songs"
          >
            {getSongRecommendations.isPending ? (
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Getting Song Recommendations...</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Music className="w-4 h-4" />
                <span>Get Top 10 Songs</span>
              </div>
            )}
          </Button>
          
          <div>
            <p className="text-warm-gray/80 italic text-lg leading-relaxed">
              "{currentMood.description}"
            </p>
          </div>
          
          {currentMood.keywords.length > 0 && (
            <div className="space-y-2">
              <p className="text-warm-gray text-sm">Key emotions detected:</p>
              <div className="flex flex-wrap gap-2">
                {currentMood.keywords.map((keyword, index) => (
                  <span 
                    key={index}
                    className="px-3 py-1 glass border border-glass-border rounded-full text-xs text-warm-gray"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {currentMood.transcription && (
            <div className="space-y-2">
              <p className="text-warm-gray text-sm">Voice transcription:</p>
              <p className="text-white/80 italic">"{currentMood.transcription}"</p>
            </div>
          )}
          
          {/* Voice Response and Playlist Actions */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={() => generateVoiceResponseMutation.mutate(currentMood)}
              disabled={generateVoiceResponseMutation.isPending}
              className="flex-1 btn-secondary text-white font-medium"
              data-testid="button-voice-response"
            >
              {generateVoiceResponseMutation.isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Generating...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  {isPlayingVoice ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  <span>Voice Response</span>
                </div>
              )}
            </Button>
            
            <Button
              onClick={() => generatePlaylistMutation.mutate(currentMood)}
              disabled={generatePlaylistMutation.isPending}
              className="flex-1 btn-magical text-white font-medium"
              data-testid="button-generate-playlist"
            >
              {generatePlaylistMutation.isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Music className="w-4 h-4" />
                  <span>Generate Playlist</span>
                </div>
              )}
            </Button>
          </div>
        </div>
      )}
      
      {/* Generated Playlist Display */}
      {generatedPlaylist && (
        <div className="memory-card p-6 space-y-4 animate-scale-in">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-white">Your Mood Playlist</h3>
            <Button
              onClick={() => window.open(generatedPlaylist.external_urls.spotify, '_blank')}
              className="btn-secondary text-white font-medium"
              size="sm"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Open in Spotify
            </Button>
          </div>
          
          <div className="space-y-2">
            <h4 className="text-lg font-semibold text-white">{generatedPlaylist.name}</h4>
            <p className="text-warm-gray/80 text-sm">{generatedPlaylist.description}</p>
          </div>
          
          <div className="space-y-2">
            <p className="text-warm-gray text-sm font-medium">
              {generatedPlaylist.tracks.length} tracks generated:
            </p>
            <div className="max-h-40 overflow-y-auto space-y-2 custom-scrollbar">
              {generatedPlaylist.tracks.slice(0, 5).map((track, index) => (
                <div 
                  key={track.id} 
                  className="flex items-center justify-between p-3 glass-weak rounded-xl"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{track.name}</p>
                    <p className="text-warm-gray/70 text-xs truncate">{track.artists.join(', ')}</p>
                  </div>
                  {track.preview_url && (
                    <Button
                      onClick={() => window.open(track.external_urls.spotify, '_blank')}
                      size="sm"
                      className="btn-ghost text-warm-gray hover:text-white p-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              ))}
              {generatedPlaylist.tracks.length > 5 && (
                <p className="text-warm-gray/60 text-xs text-center py-2">
                  +{generatedPlaylist.tracks.length - 5} more tracks in playlist
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Song Recommendations Display */}
      {recommendedSongs.length > 0 && (
        <div className="memory-card p-6 space-y-4 animate-scale-in">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-white">Top 10 Recommended Songs</h3>
            <Badge className={`bg-gradient-to-r ${getEmotionColor(currentMood?.emotion || '')} text-white border-0 px-3 py-1 text-xs font-medium`}>
              {currentMood?.emotion} vibes
            </Badge>
          </div>
          
          <p className="text-warm-gray/80 text-sm">
            Songs curated based on your current mood and emotional state
          </p>
          
          <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
            {recommendedSongs.map((song, index) => (
              <div 
                key={song.id} 
                className="flex items-center space-x-4 p-4 glass-weak rounded-xl hover:glass border border-glass-border/50 transition-all duration-300"
                data-testid={`song-recommendation-${song.id}`}
              >
                {/* Album Cover */}
                <div className="flex-shrink-0">
                  <img 
                    src={song.album.images[0]?.url || '/placeholder-album.png'}
                    alt={song.album.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                </div>
                
                {/* Song Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-warm-gray/60 text-xs font-medium">#{index + 1}</span>
                    <h4 className="text-white text-sm font-medium truncate">{song.name}</h4>
                  </div>
                  <p className="text-warm-gray/70 text-xs truncate">
                    {song.artists.join(', ')} • {song.album.name}
                  </p>
                </div>
                
                {/* Action Buttons */}
                <div className="flex items-center space-x-2">
                  {song.preview_url && (
                    <Button
                      onClick={() => handleSongPreviewPlay(song.id, song.preview_url!)}
                      size="sm"
                      className={`p-2 rounded-full ${
                        currentlyPlayingSong === song.id 
                          ? 'btn-magical text-white' 
                          : 'btn-ghost text-warm-gray hover:text-white'
                      }`}
                      data-testid={`button-play-${song.id}`}
                    >
                      {currentlyPlayingSong === song.id ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                  
                  <Button
                    onClick={() => window.open(song.external_urls.spotify, '_blank')}
                    size="sm"
                    className="p-2 btn-ghost text-warm-gray hover:text-white"
                    data-testid={`button-open-spotify-${song.id}`}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-center pt-2">
            <p className="text-warm-gray/60 text-xs">
              {currentlyPlayingSong ? 'Playing 30-second preview' : 'Click play to preview songs'}
            </p>
          </div>
        </div>
      )}
      
      {/* Hidden audio elements */}
      <audio 
        ref={audioRef} 
        onEnded={handleAudioEnd}
        className="hidden"
        preload="none"
      />
      
      <audio 
        ref={songPreviewRef} 
        onEnded={handleSongPreviewEnd}
        className="hidden"
        preload="none"
      />
    </div>
  );
}