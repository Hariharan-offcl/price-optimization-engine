import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5002';

export const useWebSocket = () => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const [events, setEvents] = useState({});

  useEffect(() => {
    // Initialize socket connection
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    });

    socket.on('connected', (data) => {
      console.log('Server:', data.message);
    });

    // Listen for various events
    socket.on('price:recommended', (data) => {
      console.log('Price recommendation received:', data);
      setLastMessage({ type: 'price:recommended', data });
      setEvents(prev => ({ ...prev, ['price:recommended']: data }));
    });

    socket.on('price:updated', (data) => {
      console.log('Price updated:', data);
      setLastMessage({ type: 'price:updated', data });
    });

    socket.on('competitor:price_changed', (data) => {
      console.log('Competitor price change:', data);
      setLastMessage({ type: 'competitor:price_changed', data });
    });

    socket.on('analytics:updated', (data) => {
      console.log('Analytics update:', data);
      setLastMessage({ type: 'analytics:updated', data });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const subscribe = useCallback((channel, id = null) => {
    const socket = socketRef.current;
    if (!socket) return;

    if (channel === 'product' && id) {
      socket.emit('subscribe:product', id);
    } else if (channel === 'analytics') {
      socket.emit('subscribe:analytics');
    } else if (channel === 'competitors') {
      socket.emit('subscribe:competitors');
    }
  }, []);

  const emit = useCallback((event, data) => {
    const socket = socketRef.current;
    if (socket) {
      socket.emit(event, data);
    }
  }, []);

  return {
    isConnected,
    lastMessage,
    events,
    subscribe,
    emit,
    socket: socketRef.current
  };
};

export default useWebSocket;
