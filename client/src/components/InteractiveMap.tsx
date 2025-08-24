import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Heart, MessageCircle, MapPin } from "lucide-react";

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

interface Location {
  latitude: number;
  longitude: number;
}

interface InteractiveMapProps {
  threads: Thread[];
  userLocation: Location | null;
  onThreadClick: (thread: Thread) => void;
  isLoading: boolean;
}

export default function InteractiveMap({ 
  threads, 
  userLocation, 
  onThreadClick, 
  isLoading 
}: InteractiveMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const defaultCenter: [number, number] = userLocation 
      ? [userLocation.latitude, userLocation.longitude]
      : [37.7749, -122.4194]; // San Francisco default

    const map = L.map(mapRef.current, {
      center: defaultCenter,
      zoom: 13,
      zoomControl: false,
      attributionControl: false,
    });

    // Enhanced dark theme tiles with custom styling
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
      className: 'map-tiles'
    }).addTo(map);

    // Add custom map controls styling
    map.getContainer().style.filter = 'hue-rotate(10deg) saturate(0.8) brightness(0.9)';

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [userLocation]);

  // Update markers when threads change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      mapInstanceRef.current?.removeLayer(marker);
    });
    markersRef.current = [];

    // Add new markers
    threads.forEach(thread => {
      const customIcon = L.divIcon({
        className: 'custom-memory-marker',
        html: `
          <div data-testid="marker-thread-${thread.id}" class="relative cursor-pointer group">
            <!-- Main marker with enhanced styling -->
            <div class="w-16 h-16 bg-gradient-to-br from-sunset via-coral to-purple rounded-2xl shadow-2xl border-4 border-white/30 flex items-center justify-center transition-all duration-300 hover:scale-110 hover:rotate-3 relative overflow-hidden">
              <!-- Glowing effect -->
              <div class="absolute inset-0 bg-gradient-to-br from-sunset/20 to-purple/20 rounded-2xl animate-pulse"></div>
              <!-- Heart icon -->
              <svg class="w-8 h-8 text-white relative z-10 drop-shadow-lg" fill="currentColor" viewBox="0 0 24 24">
                <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
              </svg>
              <!-- Sparkle effects -->
              <div class="absolute top-1 right-1 w-2 h-2 bg-white rounded-full opacity-80 animate-ping"></div>
              <div class="absolute bottom-2 left-2 w-1 h-1 bg-amber rounded-full opacity-60 animate-pulse"></div>
            </div>
            <!-- Enhanced tooltip -->
            <div class="absolute -bottom-12 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
              <div class="bg-charcoal/90 backdrop-blur-md text-white text-sm px-4 py-2 rounded-xl shadow-xl border border-white/10 whitespace-nowrap">
                <div class="font-medium">${thread.responseCount} memories • ${thread.heartEchoCount} hearts</div>
                <div class="text-xs text-warm-gray/70 mt-1">Click to explore</div>
              </div>
            </div>
            <!-- Pulse ring -->
            <div class="absolute inset-0 w-16 h-16 border-2 border-sunset/30 rounded-2xl animate-ping"></div>
          </div>
        `,
        iconSize: [64, 64],
        iconAnchor: [32, 32],
      });

      const marker = L.marker([thread.latitude, thread.longitude], { 
        icon: customIcon 
      }).addTo(mapInstanceRef.current!);

      marker.on('click', () => {
        onThreadClick(thread);
      });

      markersRef.current.push(marker);
    });
  }, [threads, onThreadClick]);

  // Add user location marker
  useEffect(() => {
    if (!mapInstanceRef.current || !userLocation) return;

    const userIcon = L.divIcon({
      className: 'user-location-marker',
      html: `
        <div class="relative">
          <!-- Outer pulse ring -->
          <div class="absolute inset-0 w-6 h-6 bg-blue-400/30 rounded-full animate-ping"></div>
          <!-- Middle ring -->
          <div class="absolute inset-1 w-4 h-4 bg-blue-500/50 rounded-full animate-pulse"></div>
          <!-- Inner dot -->
          <div class="relative w-6 h-6 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full border-2 border-white shadow-xl flex items-center justify-center">
            <div class="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          </div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const userMarker = L.marker([userLocation.latitude, userLocation.longitude], {
      icon: userIcon
    }).addTo(mapInstanceRef.current);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(userMarker);
      }
    };
  }, [userLocation]);

  return (
    <div className="absolute inset-0 z-10">
      <div 
        ref={mapRef} 
        className="w-full h-full"
        data-testid="interactive-map"
      />
      
      {isLoading && (
        <div className="absolute top-6 left-6 glass-strong px-6 py-4 rounded-2xl shadow-xl animate-fadeIn">
          <div className="flex items-center space-x-3">
            <div className="w-5 h-5 border-3 border-sunset/30 border-t-sunset rounded-full animate-spin" />
            <span className="text-warm-gray font-medium">Discovering whispers...</span>
          </div>
        </div>
      )}
    </div>
  );
}
