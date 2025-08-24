import { useEffect, useRef } from "react";

interface Ripple {
  x: number;
  y: number;
  radius: number;
  opacity: number;
  createdAt: number;
}

interface RippleCanvasProps {
  lastMessage: MessageEvent | null;
}

export default function RippleCanvas({ lastMessage }: RippleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ripplesRef = useRef<Ripple[]>([]);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const now = Date.now();
      ripplesRef.current = ripplesRef.current.filter(ripple => {
        const age = now - ripple.createdAt;
        const maxAge = 2000; // 2 seconds
        
        if (age > maxAge) return false;
        
        const progress = age / maxAge;
        ripple.radius = progress * 150;
        ripple.opacity = 1 - progress;
        
        // Create gradient for warm ripple effect
        const gradient = ctx.createRadialGradient(
          ripple.x, ripple.y, 0,
          ripple.x, ripple.y, ripple.radius
        );
        gradient.addColorStop(0, `rgba(249, 115, 22, ${ripple.opacity * 0.3})`);
        gradient.addColorStop(0.7, `rgba(251, 191, 36, ${ripple.opacity * 0.2})`);
        gradient.addColorStop(1, `rgba(251, 113, 133, 0)`);
        
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, ripple.radius, 0, 2 * Math.PI);
        ctx.fillStyle = gradient;
        ctx.fill();
        
        return true;
      });
      
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    // Demo ripples every 3 seconds
    const demoInterval = setInterval(() => {
      createRipple(
        Math.random() * canvas.width,
        Math.random() * canvas.height
      );
    }, 3000);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      clearInterval(demoInterval);
    };
  }, []);

  const createRipple = (x: number, y: number) => {
    ripplesRef.current.push({
      x,
      y,
      radius: 0,
      opacity: 1,
      createdAt: Date.now(),
    });
  };

  // Handle WebSocket messages for heart echoes
  useEffect(() => {
    if (lastMessage) {
      try {
        const message = JSON.parse(lastMessage.data);
        
        if (message.type === 'heart_echo' && message.ripple) {
          // Convert lat/lng to screen coordinates (simplified)
          const canvas = canvasRef.current;
          if (canvas) {
            const x = Math.random() * canvas.width; // In a real app, convert lat/lng to screen coords
            const y = Math.random() * canvas.height;
            createRipple(x, y);
          }
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-20 pointer-events-none"
      data-testid="ripple-canvas"
    />
  );
}
