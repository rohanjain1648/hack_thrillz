import { useState, useEffect } from "react";
import CinematicIntro from "@/components/CinematicIntro";
import InteractiveMap from "@/components/InteractiveMap";
import RippleCanvas from "@/components/RippleCanvas";
import MemoryThreadModal from "@/components/MemoryThreadModal";
import ThreadViewModal from "@/components/ThreadViewModal";
import { Heart, Menu, Plus } from "lucide-react";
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

export default function Home() {
  const [showIntro, setShowIntro] = useState(true);
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [showThreadModal, setShowThreadModal] = useState(false);
  const [selectedThread, setSelectedThread] = useState<any>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showSunriseNotification, setShowSunriseNotification] = useState(false);
  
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
    <div className="relative h-screen overflow-hidden bg-black">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-black/80 backdrop-blur-md border-b border-sunset/20">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-sunset to-coral rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-semibold">CW</span>
            </div>
            <h1 className="font-display text-xl text-white">City Whispers</h1>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              data-testid="button-heart"
              className="text-warm-gray hover:text-sunset transition-colors"
            >
              <Heart className="w-6 h-6" />
            </button>
            <button 
              data-testid="button-menu"
              className="text-warm-gray hover:text-sunset transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Map Container */}
      <div className="relative h-screen pt-16">
        <InteractiveMap
          threads={nearbyThreads || []}
          userLocation={location}
          onThreadClick={handleThreadClick}
          isLoading={loadingThreads}
        />
        
        <RippleCanvas lastMessage={lastMessage} />
      </div>

      {/* Floating Action Button */}
      <button
        data-testid="button-create-memory"
        onClick={handleCreateMemory}
        className="fixed bottom-6 right-6 z-30 w-16 h-16 bg-gradient-to-br from-sunset to-coral rounded-full shadow-lg shadow-sunset/25 flex items-center justify-center text-white hover:scale-110 transition-transform group"
      >
        <Plus className="w-8 h-8 group-hover:rotate-90 transition-transform" />
      </button>

      {/* Sunrise Notification */}
      {showSunriseNotification && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-40">
          <div className="bg-amber/90 backdrop-blur-md text-charcoal px-6 py-3 rounded-full shadow-lg animate-slideUp">
            <div className="flex items-center space-x-2">
              <span className="font-medium">Sunrise has arrived - yesterday's whispers fade into memory...</span>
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
