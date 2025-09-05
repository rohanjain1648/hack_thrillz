import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Mic, MicOff, Type, Sparkles, Brain, Heart, Users } from "lucide-react";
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
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();

  const analyzeMoodMutation = useMutation({
    mutationFn: async (data: { text?: string; audio?: Blob }) => {
      if (data.text) {
        return apiRequest('POST', '/api/mood/analyze-text', {
          text: data.text,
          userId
        });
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
      
      // Store in localStorage for hackathon demo
      const storedMoods = JSON.parse(localStorage.getItem('user_moods') || '[]');
      storedMoods.push(mood);
      localStorage.setItem('user_moods', JSON.stringify(storedMoods));
      
      toast({
        title: "Mood Detected! ✨",
        description: `You're feeling ${mood.emotion} with ${Math.round(mood.intensity * 100)}% intensity`,
      });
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
        </div>
      )}
    </div>
  );
}