export interface User {
  id: string;
  sessionId: string;
  createdAt: string;
}

export interface MemoryThread {
  id: string;
  prompt: string;
  latitude: number;
  longitude: number;
  locationName?: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  responseCount?: number;
  heartEchoCount?: number;
}

export interface MemoryResponse {
  id: string;
  threadId: string;
  response: string;
  userId: string;
  createdAt: string;
  heartEchoCount?: number;
}

export interface HeartEcho {
  id: string;
  threadId?: string;
  responseId?: string;
  userId: string;
  latitude: number;
  longitude: number;
  createdAt: string;
}

export interface Location {
  latitude: number;
  longitude: number;
}

export interface WebSocketMessage {
  type: 'new_thread' | 'new_response' | 'heart_echo' | 'sunrise_clearing' | 'authenticate';
  [key: string]: any;
}
