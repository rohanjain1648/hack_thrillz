import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Sparkles, RefreshCw, Copy } from "lucide-react";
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

interface ConversationStartersProps {
  currentMood?: MoodAnalysis | null;
}

export default function ConversationStarters({ currentMood }: ConversationStartersProps) {
  const [conversationStarters, setConversationStarters] = useState<string[]>([]);
  const { toast } = useToast();

  const generateStartersMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/mood/conversation-starters', { mood: currentMood });
      return response as { conversationStarters: string[] };
    },
    onSuccess: (data: { conversationStarters: string[] }) => {
      setConversationStarters(data.conversationStarters);
      
      // Store in localStorage for hackathon demo
      localStorage.setItem('conversation_starters', JSON.stringify(data.conversationStarters));
      
      toast({
        title: "Starters Generated! 💬",
        description: `${data.conversationStarters.length} conversation ideas ready`,
      });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Could not generate conversation starters. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleGenerateStarters = () => {
    if (!currentMood) {
      toast({
        title: "Mood Required",
        description: "Please analyze your mood first to get personalized conversation starters.",
        variant: "destructive"
      });
      return;
    }
    generateStartersMutation.mutate();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied! 📋",
      description: "Conversation starter copied to clipboard",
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
    return colors[emotion?.toLowerCase()] || colors.default;
  };

  return (
    <div className="glass-strong p-8 rounded-3xl shadow-2xl space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-gradient-to-br from-cyan via-sunset to-purple rounded-3xl flex items-center justify-center mx-auto animate-glow">
          <MessageCircle className="w-8 h-8 text-white" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-gradient-magical mb-2">Conversation Starters</h2>
          <p className="text-warm-gray/80 text-lg font-light">AI-powered conversation ideas based on your mood</p>
        </div>
      </div>

      {/* Current Mood Display */}
      {currentMood && (
        <div className="memory-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">Based on your current mood:</h3>
            <Badge className={`bg-gradient-to-r ${getEmotionColor(currentMood.emotion)} text-white border-0 px-4 py-2`}>
              {currentMood.emotion}
            </Badge>
          </div>
          <p className="text-warm-gray/80 italic">"{currentMood.description}"</p>
        </div>
      )}

      {/* Generate Button */}
      <div className="text-center">
        <Button
          onClick={handleGenerateStarters}
          disabled={!currentMood || generateStartersMutation.isPending}
          className="btn-magical px-8 py-4 text-white font-medium text-lg hover-lift"
          data-testid="button-generate-starters"
        >
          {generateStartersMutation.isPending ? (
            <div className="flex items-center space-x-2">
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Generating ideas...</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5" />
              <span>{conversationStarters.length > 0 ? 'Generate New Ideas' : 'Generate Conversation Starters'}</span>
            </div>
          )}
        </Button>
        
        {!currentMood && (
          <p className="text-warm-gray/60 text-sm mt-3">
            Analyze your mood first to get personalized conversation starters
          </p>
        )}
      </div>

      {/* Conversation Starters List */}
      {conversationStarters.length > 0 && (
        <div className="space-y-6 animate-scale-in">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-white">Your Personalized Starters</h3>
            <Button
              onClick={handleGenerateStarters}
              variant="ghost"
              size="sm"
              className="btn-glass p-2 rounded-xl hover-lift group"
              disabled={generateStartersMutation.isPending}
              data-testid="button-refresh-starters"
            >
              <RefreshCw className="w-4 h-4 text-warm-gray group-hover:text-sunset transition-colors" />
            </Button>
          </div>
          
          <div className="grid gap-4">
            {conversationStarters.map((starter, index) => (
              <div 
                key={index}
                className="memory-card p-6 hover-lift group cursor-pointer transition-all duration-300"
                data-testid={`conversation-starter-${index}`}
              >
                <div className="flex items-start justify-between space-x-4">
                  <div className="flex-1">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-sunset to-coral rounded-xl flex items-center justify-center flex-shrink-0 mt-1">
                        <span className="text-white text-sm font-bold">{index + 1}</span>
                      </div>
                      <p className="text-white text-lg leading-relaxed">"{starter}"</p>
                    </div>
                  </div>
                  
                  <Button
                    onClick={() => copyToClipboard(starter)}
                    variant="ghost"
                    size="sm"
                    className="opacity-0 group-hover:opacity-100 btn-glass p-2 rounded-xl hover-lift transition-all duration-300"
                    data-testid={`button-copy-starter-${index}`}
                  >
                    <Copy className="w-4 h-4 text-warm-gray hover:text-sunset transition-colors" />
                  </Button>
                </div>
                
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="secondary" className="bg-glass-border text-warm-gray/70 text-xs px-2 py-1">
                    {currentMood?.emotion} mood
                  </Badge>
                  <Badge variant="secondary" className="bg-glass-border text-warm-gray/70 text-xs px-2 py-1">
                    AI-generated
                  </Badge>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-center space-y-3">
            <p className="text-warm-gray/60 text-sm">
              These conversation starters are tailored to your current emotional state
            </p>
            <div className="flex items-center justify-center space-x-2 text-xs text-warm-gray/50">
              <Sparkles className="w-3 h-3" />
              <span>Powered by AI emotional intelligence</span>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {conversationStarters.length === 0 && currentMood && !generateStartersMutation.isPending && (
        <div className="text-center py-12 space-y-4">
          <div className="w-16 h-16 bg-gradient-to-br from-gray-600/20 to-gray-700/20 rounded-3xl flex items-center justify-center mx-auto">
            <MessageCircle className="w-8 h-8 text-warm-gray/50" />
          </div>
          <div>
            <p className="text-warm-gray/70 text-lg">Ready to generate conversation starters</p>
            <p className="text-warm-gray/50 text-sm mt-2">Click the button above to get AI-powered conversation ideas</p>
          </div>
        </div>
      )}
    </div>
  );
}