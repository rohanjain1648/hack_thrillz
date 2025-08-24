import { useEffect, useState } from "react";

interface CinematicIntroProps {
  onComplete: () => void;
}

export default function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer1 = setTimeout(() => setStage(1), 800);
    const timer2 = setTimeout(() => setStage(2), 1800);
    const timer3 = setTimeout(() => setStage(3), 2800);
    const timer4 = setTimeout(() => setStage(4), 3600);
    const timer5 = setTimeout(() => onComplete(), 5000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-midnight via-charcoal to-midnight flex items-center justify-center overflow-hidden sparkle">
      <div className="text-center space-y-12 relative z-10">
        {/* Main title with enhanced effects */}
        <div className="relative">
          <h1 
            className={`font-display font-black text-7xl md:text-9xl lg:text-[10rem] text-gradient-magical transition-all duration-1500 ${
              stage >= 0 ? 'animate-float opacity-100 scale-100' : 'opacity-0 scale-75'
            }`}
            style={{
              filter: stage >= 1 ? 'drop-shadow(0 0 40px rgba(255, 87, 34, 0.6))' : 'none'
            }}
          >
            City Whispers
          </h1>
          
          {/* Magical glow effects */}
          <div 
            className={`absolute -inset-8 bg-gradient-to-r from-sunset/30 via-coral/30 to-purple/30 blur-3xl rounded-full transition-all duration-2000 ${
              stage >= 1 ? 'opacity-100 animate-glow scale-110' : 'opacity-0 scale-90'
            }`}
          />
          
          {/* Floating particles effect */}
          <div 
            className={`absolute -inset-12 transition-opacity duration-2000 ${
              stage >= 2 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="absolute w-3 h-3 bg-gradient-to-r from-sunset to-coral rounded-full animate-bounce-gentle"
                style={{
                  left: `${20 + i * 12}%`,
                  top: `${30 + (i % 2) * 40}%`,
                  animationDelay: `${i * 0.3}s`,
                  filter: 'blur(1px)'
                }}
              />
            ))}
          </div>
        </div>

        {/* Subtitle with enhanced typography */}
        <div 
          className={`space-y-6 transition-all duration-1500 ${
            stage >= 2 ? 'opacity-100 animate-fadeIn' : 'opacity-0'
          }`}
        >
          <p className="text-2xl md:text-3xl lg:text-4xl font-light text-warm-gray/90 max-w-4xl mx-auto leading-relaxed px-6">
            Where hearts meet through
            <span className="text-gradient-sunset font-medium"> whispered memories</span>
          </p>
          
          <p className="text-lg md:text-xl text-warm-gray/70 max-w-2xl mx-auto px-6 font-light">
            Anonymous. Ephemeral. Beautiful.
          </p>
        </div>

        {/* Enhanced separator with animation */}
        <div 
          className={`flex items-center justify-center space-x-4 transition-all duration-1500 ${
            stage >= 3 ? 'opacity-100 animate-fadeIn' : 'opacity-0'
          }`}
        >
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-sunset to-transparent animate-pulse-soft" />
          <div className="w-3 h-3 bg-gradient-to-r from-sunset to-coral rounded-full animate-glow" />
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-coral to-transparent animate-pulse-soft" />
        </div>

        {/* Loading indicator */}
        <div 
          className={`transition-all duration-1000 ${
            stage >= 4 ? 'opacity-100 animate-fadeIn' : 'opacity-0'
          }`}
        >
          <div className="flex items-center justify-center space-x-2">
            <div className="w-2 h-2 bg-sunset rounded-full animate-bounce-gentle" style={{ animationDelay: '0s' }} />
            <div className="w-2 h-2 bg-coral rounded-full animate-bounce-gentle" style={{ animationDelay: '0.2s' }} />
            <div className="w-2 h-2 bg-purple rounded-full animate-bounce-gentle" style={{ animationDelay: '0.4s' }} />
          </div>
          <p className="text-warm-gray/60 text-sm mt-4 font-light tracking-wide">
            Entering the city of whispers...
          </p>
        </div>
      </div>

      {/* Background gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-midnight via-transparent to-charcoal opacity-60" />
    </div>
  );
}
