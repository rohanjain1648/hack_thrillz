import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Heart, Users, Link2, Copy, Sparkles, MessageCircle } from "lucide-react";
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
  inputType: 'text' | 'voice';
}

interface CoupleBlend {
  id: string;
  blendedMood: string;
  explanation: string;
  conversationStarters: string[];
  activities: string[];
}

interface CoupleConnection {
  id: string;
  connectionCode: string;
  userId: string;
  partnerId?: string;
  isActive: boolean;
}

interface CoupleModeProps {
  userId: string;
  currentMood?: MoodAnalysis | null;
}

export default function CoupleMode({ userId, currentMood }: CoupleModeProps) {
  const [connectionCode, setConnectionCode] = useState("");
  const [partnerCode, setPartnerCode] = useState("");
  const [connection, setConnection] = useState<CoupleConnection | null>(null);
  const [partnerMood, setPartnerMood] = useState<MoodAnalysis | null>(null);
  const [moodBlend, setMoodBlend] = useState<CoupleBlend | null>(null);
  const [mode, setMode] = useState<'connect' | 'join'>('connect');
  const { toast } = useToast();

  // Load stored connection on mount
  useEffect(() => {
    const storedConnection = localStorage.getItem('couple_connection');
    if (storedConnection) {
      setConnection(JSON.parse(storedConnection));
    }
  }, []);

  const createConnectionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/couple/connect', { userId });
      return response as CoupleConnection;
    },
    onSuccess: (data: CoupleConnection) => {
      setConnection(data);
      setConnectionCode(data.connectionCode);
      localStorage.setItem('couple_connection', JSON.stringify(data));
      
      toast({
        title: "Connection Created! 💕",
        description: `Share code ${data.connectionCode} with your partner`,
      });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Could not create couple connection. Please try again.",
        variant: "destructive"
      });
    }
  });

  const joinConnectionMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await apiRequest('POST', '/api/couple/join', { 
        connectionCode: code, 
        userId 
      });
      return response as CoupleConnection;
    },
    onSuccess: (data: CoupleConnection) => {
      setConnection(data);
      localStorage.setItem('couple_connection', JSON.stringify(data));
      
      // Simulate partner mood for demo
      const mockPartnerMood: MoodAnalysis = {
        id: 'mock-partner-mood',
        emotion: ['happy', 'calm', 'excited', 'romantic', 'nostalgic'][Math.floor(Math.random() * 5)],
        intensity: Math.random() * 0.5 + 0.5,
        confidence: Math.random() * 0.3 + 0.7,
        keywords: ['content', 'peaceful', 'grateful'],
        description: 'Feeling positive and content with life',
        inputType: 'text'
      };
      setPartnerMood(mockPartnerMood);
      
      toast({
        title: "Connected Successfully! 🎉",
        description: "You're now connected with your partner",
      });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Could not join with that code. Please check and try again.",
        variant: "destructive"
      });
    }
  });

  const blendMoodsMutation = useMutation({
    mutationFn: async (data: { mood1: MoodAnalysis, mood2: MoodAnalysis }) => {
      const response = await apiRequest('POST', '/api/mood/blend-couple', data);
      return response as CoupleBlend;
    },
    onSuccess: (blend: CoupleBlend) => {
      setMoodBlend(blend);
      localStorage.setItem('couple_mood_blend', JSON.stringify(blend));
      
      toast({
        title: "Moods Blended! ✨",
        description: `Your combined mood: ${blend.blendedMood}`,
      });
    },
    onError: () => {
      toast({
        title: "Blending Failed",
        description: "Could not blend your moods. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleCreateConnection = () => {
    createConnectionMutation.mutate();
  };

  const handleJoinConnection = () => {
    if (!partnerCode.trim()) return;
    joinConnectionMutation.mutate(partnerCode.toUpperCase());
  };

  const handleBlendMoods = () => {
    if (!currentMood || !partnerMood) return;
    blendMoodsMutation.mutate({ mood1: currentMood, mood2: partnerMood });
  };

  const copyConnectionCode = () => {
    navigator.clipboard.writeText(connectionCode);
    toast({
      title: "Code Copied! 📋",
      description: "Share this code with your partner",
    });
  };

  const getEmotionColor = (emotion: string) => {
    const colors: Record<string, string> = {
      happy: 'from-yellow-400 to-orange-400',
      sad: 'from-blue-400 to-indigo-500',
      excited: 'from-pink-400 to-red-500',
      calm: 'from-green-400 to-teal-500',
      anxious: 'from-purple-400 to-indigo-500',
      romantic: 'from-rose-400 to-pink-500',
      nostalgic: 'from-amber-400 to-orange-500',
      frustrated: 'from-red-400 to-orange-500',
      peaceful: 'from-cyan-400 to-blue-400',
      default: 'from-gray-400 to-gray-500'
    };
    return colors[emotion.toLowerCase()] || colors.default;
  };

  if (!connection) {
    return (
      <div className="glass-strong p-8 rounded-3xl shadow-2xl space-y-8 animate-fadeIn">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-gradient-to-br from-rose via-sunset to-coral rounded-3xl flex items-center justify-center mx-auto animate-glow">
            <Users className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="font-display text-3xl font-bold text-gradient-magical mb-2">Couple Mode</h2>
            <p className="text-warm-gray/80 text-lg font-light">Connect with your partner to blend your moods</p>
          </div>
        </div>

        {/* Mode Selection */}
        <div className="flex space-x-4 p-2 glass rounded-2xl">
          <button
            onClick={() => setMode('connect')}
            className={`flex-1 flex items-center justify-center space-x-3 px-6 py-4 rounded-xl transition-all duration-300 ${
              mode === 'connect' 
                ? 'btn-magical text-white' 
                : 'text-warm-gray hover:bg-glass-border'
            }`}
            data-testid="button-create-connection"
          >
            <Link2 className="w-5 h-5" />
            <span className="font-medium">Create Connection</span>
          </button>
          <button
            onClick={() => setMode('join')}
            className={`flex-1 flex items-center justify-center space-x-3 px-6 py-4 rounded-xl transition-all duration-300 ${
              mode === 'join' 
                ? 'btn-magical text-white' 
                : 'text-warm-gray hover:bg-glass-border'
            }`}
            data-testid="button-join-connection"
          >
            <Heart className="w-5 h-5" />
            <span className="font-medium">Join Partner</span>
          </button>
        </div>

        {/* Content */}
        {mode === 'connect' ? (
          <div className="space-y-6 text-center">
            <div>
              <p className="text-warm-gray/80 text-lg mb-6">Create a connection code for your partner to join</p>
              <Button
                onClick={handleCreateConnection}
                disabled={createConnectionMutation.isPending}
                className="btn-magical px-8 py-4 text-white font-medium text-lg hover-lift"
                data-testid="button-generate-code"
              >
                {createConnectionMutation.isPending ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Creating...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-5 h-5" />
                    <span>Generate Connection Code</span>
                  </div>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <label className="block text-lg font-medium text-warm-gray mb-3">Partner's Connection Code</label>
              <Input
                placeholder="Enter 6-character code"
                value={partnerCode}
                onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                className="w-full px-6 py-4 glass border border-glass-border rounded-2xl text-white placeholder-warm-gray/60 focus:border-sunset focus:outline-none text-lg font-mono text-center tracking-widest"
                maxLength={6}
                data-testid="input-connection-code"
              />
            </div>
            
            <Button
              onClick={handleJoinConnection}
              disabled={!partnerCode.trim() || partnerCode.length !== 6 || joinConnectionMutation.isPending}
              className="w-full btn-magical px-6 py-4 text-white font-medium text-lg hover-lift"
              data-testid="button-connect-partner"
            >
              {joinConnectionMutation.isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Connecting...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Heart className="w-5 h-5" />
                  <span>Connect with Partner</span>
                </div>
              )}
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Connection Status */}
      <div className="glass-strong p-6 rounded-3xl shadow-2xl animate-fadeIn">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-rose to-pink-500 rounded-2xl flex items-center justify-center animate-glow">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">Connected</h3>
              <p className="text-warm-gray/70">Ready to blend moods</p>
            </div>
          </div>
          
          {connectionCode && (
            <div className="flex items-center space-x-2">
              <span className="text-warm-gray text-sm">Code:</span>
              <Badge className="bg-sunset text-white px-3 py-1 font-mono text-lg">
                {connectionCode}
              </Badge>
              <Button
                onClick={copyConnectionCode}
                variant="ghost"
                size="sm"
                className="btn-glass p-2 rounded-xl hover-lift"
                data-testid="button-copy-code"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mood Comparison */}
      {currentMood && partnerMood && (
        <div className="glass-strong p-8 rounded-3xl shadow-2xl space-y-6 animate-fadeIn">
          <h3 className="font-display text-2xl font-bold text-gradient-magical text-center">Mood Comparison</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Your Mood */}
            <div className="memory-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-white">Your Mood</h4>
                <Badge className={`bg-gradient-to-r ${getEmotionColor(currentMood.emotion)} text-white border-0 px-3 py-1`}>
                  {currentMood.emotion}
                </Badge>
              </div>
              <p className="text-warm-gray/80 italic">"{currentMood.description}"</p>
              <div className="text-sm text-warm-gray/60">
                Intensity: {Math.round(currentMood.intensity * 100)}%
              </div>
            </div>

            {/* Partner's Mood */}
            <div className="memory-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-white">Partner's Mood</h4>
                <Badge className={`bg-gradient-to-r ${getEmotionColor(partnerMood.emotion)} text-white border-0 px-3 py-1`}>
                  {partnerMood.emotion}
                </Badge>
              </div>
              <p className="text-warm-gray/80 italic">"{partnerMood.description}"</p>
              <div className="text-sm text-warm-gray/60">
                Intensity: {Math.round(partnerMood.intensity * 100)}%
              </div>
            </div>
          </div>

          <div className="text-center">
            <Button
              onClick={handleBlendMoods}
              disabled={blendMoodsMutation.isPending}
              className="btn-magical px-8 py-4 text-white font-medium text-lg hover-lift"
              data-testid="button-blend-moods"
            >
              {blendMoodsMutation.isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Blending...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5" />
                  <span>Blend Our Moods</span>
                </div>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Mood Blend Results */}
      {moodBlend && (
        <div className="glass-strong p-8 rounded-3xl shadow-2xl space-y-6 animate-scale-in">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple via-sunset to-coral rounded-3xl flex items-center justify-center mx-auto animate-glow">
              <Heart className="w-8 h-8 text-white" />
            </div>
            <h3 className="font-display text-2xl font-bold text-gradient-magical">Your Blended Mood</h3>
            <Badge className="bg-gradient-to-r from-sunset to-coral text-white border-0 px-6 py-2 text-lg font-medium">
              {moodBlend.blendedMood}
            </Badge>
          </div>
          
          <div className="memory-card p-6">
            <p className="text-white text-lg italic leading-relaxed text-center">
              "{moodBlend.explanation}"
            </p>
          </div>

          {/* Conversation Starters */}
          <div className="space-y-4">
            <h4 className="font-display text-xl font-semibold text-white flex items-center space-x-2">
              <MessageCircle className="w-5 h-5 text-sunset" />
              <span>Conversation Starters</span>
            </h4>
            <div className="grid gap-3">
              {moodBlend.conversationStarters.map((starter, index) => (
                <div 
                  key={index} 
                  className="memory-card p-4 hover-lift cursor-pointer"
                  data-testid={`conversation-starter-${index}`}
                >
                  <p className="text-warm-gray">"{starter}"</p>
                </div>
              ))}
            </div>
          </div>

          {/* Activities */}
          <div className="space-y-4">
            <h4 className="font-display text-xl font-semibold text-white flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-sunset" />
              <span>Suggested Activities</span>
            </h4>
            <div className="grid gap-3">
              {moodBlend.activities.map((activity, index) => (
                <div 
                  key={index} 
                  className="memory-card p-4 hover-lift cursor-pointer"
                  data-testid={`activity-${index}`}
                >
                  <p className="text-warm-gray">{activity}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}