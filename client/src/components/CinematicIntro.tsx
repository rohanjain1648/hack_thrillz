import { useEffect, useState } from "react";

interface CinematicIntroProps {
  onComplete: () => void;
}

export default function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer1 = setTimeout(() => setStage(1), 1000);
    const timer2 = setTimeout(() => setStage(2), 2000);
    const timer3 = setTimeout(() => setStage(3), 3000);
    const timer4 = setTimeout(() => onComplete(), 4500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      <div className="text-center space-y-8">
        <div className="relative">
          <h1 
            className={`font-display text-6xl md:text-8xl text-transparent bg-gradient-to-r from-sunset to-coral bg-clip-text transition-all duration-1000 ${
              stage >= 0 ? 'animate-float opacity-100' : 'opacity-0'
            }`}
          >
            City Whispers
          </h1>
          <div 
            className={`absolute -inset-4 bg-sunset/20 blur-xl rounded-full transition-opacity duration-3000 ${
              stage >= 1 ? 'opacity-100 animate-pulse' : 'opacity-0'
            }`}
          />
        </div>
        <p 
          className={`text-xl md:text-2xl text-warm-gray/80 max-w-2xl mx-auto leading-relaxed px-4 transition-all duration-1000 ${
            stage >= 2 ? 'opacity-100 animate-fadeIn' : 'opacity-0'
          }`}
        >
          The city is whispering secrets of the heart...
        </p>
        <div 
          className={`w-24 h-0.5 bg-gradient-to-r from-transparent via-sunset to-transparent mx-auto transition-all duration-1000 ${
            stage >= 3 ? 'opacity-100 animate-fadeIn' : 'opacity-0'
          }`}
        />
      </div>
    </div>
  );
}
