import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, Eye, EyeOff, Sparkles, Heart, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MoodAnalysis {
  emotion: string;
  intensity: number;
  confidence: number;
  keywords: string[];
  description: string;
  emotionCategory?: 'positive' | 'negative' | 'neutral' | 'complex';
}

interface ARMoodVisualizationProps {
  currentMood?: MoodAnalysis | null;
  coupleMode?: boolean;
  partnerMood?: MoodAnalysis | null;
}

interface AuraConfig {
  color: string;
  opacity: number;
  size: number;
  pulseSpeed: number;
  particles: number;
}

export default function ARMoodVisualization({ currentMood, coupleMode, partnerMood }: ARMoodVisualizationProps) {
  const [isARActive, setIsARActive] = useState(false);
  const [hasCamera, setHasCamera] = useState(false);
  const [streamActive, setStreamActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const { toast } = useToast();

  // Check camera availability on mount
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(() => setHasCamera(true))
      .catch(() => setHasCamera(false));
  }, []);

  const getMoodAuraConfig = (mood: MoodAnalysis): AuraConfig => {
    const baseConfig: AuraConfig = {
      color: '#ffffff',
      opacity: 0.3,
      size: 100,
      pulseSpeed: 2,
      particles: 20
    };

    switch (mood.emotion.toLowerCase()) {
      case 'joy':
      case 'happiness':
        return { ...baseConfig, color: '#FFD700', opacity: 0.6, pulseSpeed: 3, particles: 30 };
      case 'love':
      case 'romantic':
        return { ...baseConfig, color: '#FF69B4', opacity: 0.7, size: 120, particles: 25 };
      case 'serenity':
      case 'calm':
      case 'peaceful':
        return { ...baseConfig, color: '#87CEEB', opacity: 0.4, pulseSpeed: 1.5, particles: 15 };
      case 'excitement':
      case 'euphoria':
        return { ...baseConfig, color: '#FF4500', opacity: 0.8, pulseSpeed: 4, particles: 40 };
      case 'nostalgia':
      case 'melancholy':
        return { ...baseConfig, color: '#DDA0DD', opacity: 0.5, pulseSpeed: 1, particles: 10 };
      case 'hope':
        return { ...baseConfig, color: '#90EE90', opacity: 0.6, pulseSpeed: 2.5, particles: 20 };
      case 'stress':
      case 'anxiety':
        return { ...baseConfig, color: '#FF6347', opacity: 0.4, pulseSpeed: 3.5, particles: 35 };
      case 'bliss':
        return { ...baseConfig, color: '#E6E6FA', opacity: 0.8, size: 150, pulseSpeed: 1.5, particles: 12 };
      default:
        return baseConfig;
    }
  };

  const startARVisualization = async () => {
    if (!hasCamera) {
      toast({
        title: "Camera Not Available",
        description: "AR visualization requires camera access",
        variant: "destructive"
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' },
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreamActive(true);
        setIsARActive(true);
        
        toast({
          title: "AR Mode Activated ✨",
          description: "Your mood aura is now visible in augmented reality"
        });
      }
    } catch (error) {
      toast({
        title: "Camera Access Failed",
        description: "Please allow camera access for AR visualization",
        variant: "destructive"
      });
    }
  };

  const stopARVisualization = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    
    setStreamActive(false);
    setIsARActive(false);
  };

  // AR rendering loop
  useEffect(() => {
    if (!isARActive || !canvasRef.current || !videoRef.current || !currentMood) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const auraConfig = getMoodAuraConfig(currentMood);
    let time = 0;

    const renderFrame = () => {
      const video = videoRef.current;
      if (!video || video.readyState !== 4) {
        animationRef.current = requestAnimationFrame(renderFrame);
        return;
      }

      // Clear and resize canvas to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Draw video frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Calculate aura properties with animation
      const centerX = canvas.width / 2;
      const centerY = canvas.height * 0.3; // Position aura above head area
      const baseSize = auraConfig.size * (canvas.width / 640); // Scale with video size
      const animatedSize = baseSize + Math.sin(time * auraConfig.pulseSpeed) * 20;
      const animatedOpacity = auraConfig.opacity + Math.sin(time * 0.5) * 0.1;

      // Draw main aura
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, animatedSize);
      gradient.addColorStop(0, `${auraConfig.color}${Math.round(animatedOpacity * 255).toString(16).padStart(2, '0')}`);
      gradient.addColorStop(0.7, `${auraConfig.color}40`);
      gradient.addColorStop(1, 'transparent');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, animatedSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw mood particles
      for (let i = 0; i < auraConfig.particles; i++) {
        const angle = (i / auraConfig.particles) * Math.PI * 2 + time * 0.5;
        const distance = animatedSize * 0.7 + Math.sin(time + i) * 20;
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;
        const particleOpacity = Math.max(0, animatedOpacity - 0.2 + Math.sin(time * 2 + i) * 0.1);
        
        ctx.save();
        ctx.globalAlpha = particleOpacity;
        ctx.fillStyle = auraConfig.color;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw couple mode connection
      if (coupleMode && partnerMood) {
        const partnerConfig = getMoodAuraConfig(partnerMood);
        const partnerCenterX = canvas.width * 0.75;
        const partnerCenterY = canvas.height * 0.3;
        
        // Connection line between auras
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${animatedOpacity * 0.5})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 10]);
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(partnerCenterX, partnerCenterY);
        ctx.stroke();
        ctx.restore();
        
        // Partner aura (smaller)
        const partnerGradient = ctx.createRadialGradient(partnerCenterX, partnerCenterY, 0, partnerCenterX, partnerCenterY, animatedSize * 0.7);
        partnerGradient.addColorStop(0, `${partnerConfig.color}60`);
        partnerGradient.addColorStop(1, 'transparent');
        
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = partnerGradient;
        ctx.beginPath();
        ctx.arc(partnerCenterX, partnerCenterY, animatedSize * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      time += 0.016; // ~60fps
      animationRef.current = requestAnimationFrame(renderFrame);
    };

    renderFrame();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isARActive, currentMood, coupleMode, partnerMood]);

  return (
    <div className="glass-strong p-8 rounded-3xl shadow-2xl space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-gradient-to-br from-purple via-sunset to-coral rounded-3xl flex items-center justify-center mx-auto animate-glow">
          <Eye className="w-8 h-8 text-white" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-gradient-magical mb-2">AR Mood Visualization</h2>
          <p className="text-warm-gray/80 text-lg font-light">
            {coupleMode ? "See your shared emotional aura in augmented reality" : "Visualize your emotional aura in augmented reality"}
          </p>
        </div>
      </div>

      {/* Current Mood Display */}
      {currentMood && (
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-4">
            <Badge className={`bg-gradient-to-r from-${currentMood.emotion}-400 to-${currentMood.emotion}-500 text-white border-0 px-4 py-2`}>
              {currentMood.emotion}
            </Badge>
            <span className="text-warm-gray text-sm">
              {Math.round(currentMood.intensity * 100)}% intensity
            </span>
          </div>
          <p className="text-warm-gray/80 italic">"{currentMood.description}"</p>
        </div>
      )}

      {/* AR Controls */}
      <div className="space-y-6">
        {!hasCamera ? (
          <div className="text-center space-y-4">
            <Camera className="w-16 h-16 text-warm-gray/40 mx-auto" />
            <p className="text-warm-gray/60">Camera not available for AR visualization</p>
          </div>
        ) : (
          <div className="text-center">
            <Button
              onClick={isARActive ? stopARVisualization : startARVisualization}
              disabled={!currentMood}
              className={`w-full px-8 py-4 text-white font-medium text-lg ${
                isARActive ? 'btn-secondary hover-lift' : 'btn-magical hover-lift'
              }`}
              data-testid={isARActive ? "button-stop-ar" : "button-start-ar"}
            >
              {isARActive ? (
                <div className="flex items-center space-x-2">
                  <EyeOff className="w-5 h-5" />
                  <span>Stop AR Visualization</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Eye className="w-5 h-5" />
                  <span>Start AR Visualization</span>
                </div>
              )}
            </Button>
            {!currentMood && (
              <p className="text-warm-gray/60 text-sm mt-2">
                Analyze your mood first to enable AR visualization
              </p>
            )}
          </div>
        )}
      </div>

      {/* AR Display */}
      {isARActive && (
        <div className="memory-card p-6 space-y-4 animate-scale-in">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-white">Live AR View</h3>
            <Button
              onClick={stopARVisualization}
              size="sm"
              className="btn-ghost text-warm-gray hover:text-white"
            >
              <EyeOff className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="relative bg-black rounded-2xl overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-64 object-cover opacity-0"
              onLoadedMetadata={() => {
                if (videoRef.current) {
                  videoRef.current.play();
                }
              }}
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover"
            />
            
            {/* AR Overlay Info */}
            <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center">
              <div className="glass px-3 py-2 rounded-lg">
                <p className="text-white text-sm font-medium">
                  {currentMood?.emotion} Aura
                </p>
              </div>
              {coupleMode && partnerMood && (
                <div className="glass px-3 py-2 rounded-lg">
                  <p className="text-white text-sm font-medium">
                    Connected: {partnerMood.emotion}
                  </p>
                </div>
              )}
            </div>
          </div>
          
          <div className="text-center space-y-2">
            <p className="text-warm-gray/80 text-sm">
              Your emotional aura reflects your current {currentMood?.emotion} state
            </p>
            <div className="flex items-center justify-center space-x-2 text-xs text-warm-gray/60">
              <Sparkles className="w-3 h-3" />
              <span>Real-time mood visualization</span>
              {coupleMode && <Heart className="w-3 h-3" />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}