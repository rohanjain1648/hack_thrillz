import { useEffect, useRef, useState } from "react";

interface UseWebSocketReturn {
  sendMessage: (message: any) => void;
  lastMessage: MessageEvent | null;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
}

export function useWebSocket(userId?: string): UseWebSocketReturn {
  const [lastMessage, setLastMessage] = useState<MessageEvent | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      // Fix for Replit environment - ensure proper host is used
      const host = window.location.host || `${window.location.hostname}:5000`;
      const wsUrl = `${protocol}//${host}/ws`;
      
      console.log('Connecting to WebSocket at:', wsUrl);
      setConnectionStatus('connecting');
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        setConnectionStatus('connected');
        
        // Authenticate with user ID
        if (userId) {
          wsRef.current?.send(JSON.stringify({
            type: 'authenticate',
            userId
          }));
        }
      };

      wsRef.current.onmessage = (event) => {
        setLastMessage(event);
      };

      wsRef.current.onclose = () => {
        setConnectionStatus('disconnected');
        
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 3000);
      };

      wsRef.current.onerror = () => {
        setConnectionStatus('error');
      };
    } catch (error) {
      setConnectionStatus('error');
      console.error('WebSocket connection error:', error);
    }
  };

  const sendMessage = (message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  };

  useEffect(() => {
    if (userId) {
      connect();
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [userId]);

  return {
    sendMessage,
    lastMessage,
    connectionStatus
  };
}
