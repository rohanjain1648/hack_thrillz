import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Heart, MessageCircle } from "lucide-react";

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

    // Dark theme tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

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
          <div data-testid="marker-thread-${thread.id}" class="w-12 h-12 bg-gradient-to-br from-sunset to-coral rounded-full shadow-lg border-4 border-white/20 flex items-center justify-center relative group cursor-pointer hover:scale-110 transition-transform">
            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
            </svg>
            <div class="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-charcoal text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              ${thread.responseCount} responses • ${thread.heartEchoCount} hearts
            </div>
          </div>
        `,
        iconSize: [48, 48],
        iconAnchor: [24, 24],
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
        <div class="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-lg animate-pulse">
        </div>
      `,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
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
        <div className="absolute top-4 left-4 bg-charcoal/80 backdrop-blur-md text-white px-3 py-2 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-sunset border-t-transparent rounded-full animate-spin" />
            <span className="text-sm">Loading whispers...</span>
          </div>
        </div>
      )}
    </div>
  );
}
