import { useState, useEffect } from "react";
import CinematicIntro from "@/components/CinematicIntro";
import InteractiveMap from "@/components/InteractiveMap";
import RippleCanvas from "@/components/RippleCanvas";
import MemoryThreadModal from "@/components/MemoryThreadModal";
import ThreadViewModal from "@/components/ThreadViewModal";
import MoodDetection from "@/components/MoodDetection";
import CoupleMode from "@/components/CoupleMode";
import ConversationStarters from "@/components/ConversationStarters";
import ARMoodVisualization from "@/components/ARMoodVisualization";
import { Heart, Menu, Plus, Brain, Users, Sparkles, MessageSquare, MapPin, Eye } from "lucide-react";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useLocation } from "@/hooks/useLocation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: string;
  sessionId: string;
  createdAt: string;
}

interface Thread {
  id: string;
  prompt: string;
  latitude: number;
  longitude: number;
  locationName?: string;
  responseCount: number;
  heartEchoCount: number;
  createdAt: string;
}

interface MoodAnalysis {
  id: string;
  emotion: string;
  intensity: number;
  confidence: number;
  keywords: string[];
  description: string;
  inputType: 'text' | 'voice';
}

export default function Home() {
  const [showIntro, setShowIntro] = useState(true);
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [showThreadModal, setShowThreadModal] = useState(false);
  const [selectedThread, setSelectedThread] = useState<any>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showSunriseNotification, setShowSunriseNotification] = useState(false);
  const [activeTab, setActiveTab] = useState<'map' | 'mood' | 'couple' | 'conversation' | 'ar'>('map');
  const [currentMood, setCurrentMood] = useState<MoodAnalysis | null>(null);
  
  // Load stored mood on component mount
  useEffect(() => {
    const storedMood = localStorage.getItem('currentMood');
    if (storedMood) {
      try {
        const parsedMood = JSON.parse(storedMood) as MoodAnalysis;
        setCurrentMood(parsedMood);
      } catch (error) {
        console.error('Error parsing stored mood:', error);
      }
    }
  }, []);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { location, error: locationError } = useLocation();
  
  // Initialize user session
  useEffect(() => {
    const initializeSession = async () => {
      const storedSessionId = localStorage.getItem('whisper_session_id');
      
      if (storedSessionId) {
        try {
          const response = await apiRequest('GET', `/api/auth/session/${storedSessionId}`);
          const data = await response.json();
          setUser(data.user);
        } catch (error) {
          // Session invalid, create new one
          createNewSession();
        }
      } else {
        createNewSession();
      }
    };

    const createNewSession = async () => {
      try {
        const response = await apiRequest('POST', '/api/auth/session');
        const data = await response.json();
        setUser(data.user);
        localStorage.setItem('whisper_session_id', data.sessionId);
      } catch (error) {
        toast({
          title: "Connection Error",
          description: "Failed to initialize session. Please refresh the page.",
          variant: "destructive"
        });
      }
    };

    initializeSession();
  }, [toast]);

  // WebSocket connection
  const { sendMessage, lastMessage } = useWebSocket(user?.id);

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      const message = JSON.parse(lastMessage.data);
      
      switch (message.type) {
        case 'heart_echo':
          // Trigger ripple effect
          if (message.ripple) {
            // This will be handled by RippleCanvas component
          }
          break;
        case 'sunrise_clearing':
          setShowSunriseNotification(true);
          setTimeout(() => setShowSunriseNotification(false), 5000);
          // Refresh nearby threads
          if (location) {
            queryClient.invalidateQueries({ 
              queryKey: [`/api/threads/nearby?lat=${location.latitude}&lng=${location.longitude}`] 
            });
          }
          break;
        case 'new_thread':
        case 'new_response':
          // Refresh relevant queries
          if (location) {
            queryClient.invalidateQueries({ 
              queryKey: [`/api/threads/nearby?lat=${location.latitude}&lng=${location.longitude}`] 
            });
          }
          if (selectedThread) {
            queryClient.invalidateQueries({ 
              queryKey: [`/api/threads/${selectedThread.id}/responses`] 
            });
          }
          break;
      }
    }
  }, [lastMessage, queryClient, selectedThread]);

  // Fetch nearby threads
  const { data: nearbyThreads, isLoading: loadingThreads } = useQuery<Thread[]>({
    queryKey: [`/api/threads/nearby?lat=${location?.latitude}&lng=${location?.longitude}`],
    enabled: !!location && !!user,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const handleIntroComplete = () => {
    setShowIntro(false);
  };

  const handleCreateMemory = () => {
    if (!location) {
      toast({
        title: "Location Required",
        description: "Please enable location access to create memory threads.",
        variant: "destructive"
      });
      return;
    }
    setShowMemoryModal(true);
  };

  const handleThreadClick = (thread: any) => {
    setSelectedThread(thread);
    setShowThreadModal(true);
  };

  if (showIntro) {
    return <CinematicIntro onComplete={handleIntroComplete} />;
  }

  return (
    <div className="relative h-screen overflow-hidden bg-gradient-to-br from-midnight via-charcoal to-midnight">
      {/* Enhanced Header */}
      <header className="fixed top-0 left-0 right-0 z-40 glass-strong border-b border-glass-border">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-gradient-to-br from-sunset via-coral to-purple rounded-2xl flex items-center justify-center shadow-lg animate-glow">
              <span className="text-white text-sm font-bold tracking-wider">CW</span>
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-gradient-magical">City Whispers</h1>
              <p className="text-xs text-warm-gray/60 font-light tracking-wide">Where hearts connect</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {/* Tab Navigation */}
            <div className="flex space-x-2 p-1 glass rounded-xl">
              <button
                onClick={() => setActiveTab('map')}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  activeTab === 'map' 
                    ? 'btn-magical text-white' 
                    : 'text-warm-gray hover:text-sunset'
                }`}
                data-testid="tab-map"
              >
                <Heart className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveTab('mood')}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  activeTab === 'mood' 
                    ? 'btn-magical text-white' 
                    : 'text-warm-gray hover:text-sunset'
                }`}
                data-testid="tab-mood"
              >
                <Brain className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveTab('couple')}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  activeTab === 'couple' 
                    ? 'btn-magical text-white' 
                    : 'text-warm-gray hover:text-sunset'
                }`}
                data-testid="tab-couple"
              >
                <Users className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveTab('ar')}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  activeTab === 'ar' 
                    ? 'btn-magical text-white' 
                    : 'text-warm-gray hover:text-sunset'
                }`}
                data-testid="tab-ar"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveTab('conversation')}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  activeTab === 'conversation' 
                    ? 'btn-magical text-white' 
                    : 'text-warm-gray hover:text-sunset'
                }`}
                data-testid="tab-conversation"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
            
            <button 
              data-testid="button-menu"
              className="btn-glass p-3 rounded-xl hover-lift group"
            >
              <Menu className="w-5 h-5 text-warm-gray group-hover:text-sunset transition-colors" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative h-screen pt-20">
        <div className="absolute inset-4 top-24 rounded-3xl overflow-hidden">
          {activeTab === 'map' && (
            <>
              <div className="w-full h-full border border-glass-border shadow-2xl rounded-3xl overflow-hidden">
                <InteractiveMap
                  threads={nearbyThreads || []}
                  userLocation={location}
                  onThreadClick={handleThreadClick}
                  isLoading={loadingThreads}
                />
              </div>
              <RippleCanvas lastMessage={lastMessage} />
            </>
          )}
          
          {activeTab === 'mood' && (
            <div className="w-full h-full overflow-y-auto custom-scrollbar p-4">
              <MoodDetection 
                userId={user?.id || ''} 
                onMoodAnalyzed={setCurrentMood}
              />
            </div>
          )}
          
          {activeTab === 'ar' && (
            <div className="w-full h-full overflow-y-auto custom-scrollbar p-4">
              <ARMoodVisualization 
                currentMood={currentMood}
                coupleMode={false}
                partnerMood={null}
              />
            </div>
          )}
          
          {activeTab === 'couple' && (
            <div className="w-full h-full overflow-y-auto custom-scrollbar p-4">
              <CoupleMode 
                userId={user?.id || ''} 
                currentMood={currentMood}
              />
            </div>
          )}
          
          {activeTab === 'conversation' && (
            <div className="w-full h-full overflow-y-auto custom-scrollbar p-4">
              <ConversationStarters currentMood={currentMood} />
            </div>
          )}
        </div>
      </div>

      {/* Enhanced Floating Action Button - Only show on map tab */}
      {activeTab === 'map' && (
        <div className="fixed bottom-8 right-8 z-30">
          <button
            data-testid="button-create-memory"
            onClick={handleCreateMemory}
            className="relative w-20 h-20 btn-magical rounded-3xl flex items-center justify-center text-white group hover-lift animate-glow"
          >
            <Plus className="w-9 h-9 group-hover:rotate-90 transition-all duration-300" />
            
            {/* Floating ring effect */}
            <div className="absolute inset-0 rounded-3xl border-2 border-sunset/30 animate-pulse-soft" />
            <div className="absolute -inset-2 rounded-3xl border border-coral/20 animate-glow" />
            
            {/* Tooltip */}
            <div className="absolute bottom-full right-0 mb-4 opacity-0 group-hover:opacity-100 transition-all duration-300">
              <div className="glass-strong px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap">
                Create Memory Thread
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Enhanced Sunrise Notification */}
      {showSunriseNotification && (
        <div className="fixed top-28 left-1/2 transform -translate-x-1/2 z-40 animate-slideUp">
          <div className="glass-strong border border-amber/30 px-8 py-4 rounded-2xl shadow-2xl">
            <div className="flex items-center space-x-4">
              <div className="w-3 h-3 bg-gradient-to-r from-amber to-sunset rounded-full animate-glow" />
              <span className="font-medium text-warm-gray text-lg">
                Sunrise has arrived - yesterday's whispers fade into memory...
              </span>
              <div className="w-3 h-3 bg-gradient-to-r from-sunset to-coral rounded-full animate-glow" />
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <MemoryThreadModal
        isOpen={showMemoryModal}
        onClose={() => setShowMemoryModal(false)}
        userLocation={location}
        userId={user?.id}
      />

      <ThreadViewModal
        isOpen={showThreadModal}
        onClose={() => setShowThreadModal(false)}
        thread={selectedThread}
        userId={user?.id}
      />
    </div>
  );
}
