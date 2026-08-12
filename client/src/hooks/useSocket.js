import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export const useSocket = (projectId) => {
  const socketRef = useRef(null);
  const [activeUsers, setActiveUsers] = useState([]);
  const [isConnected, setIsConnected] = useState(true); // Default true to prevent initial flash

  useEffect(() => {
    // Only connect if we have a project ID
    if (!projectId) return;

    // Connect to Socket.io server
    // withCredentials is required to send the HTTP-only cookie for authentication
    socketRef.current = io('/', {
      withCredentials: true,
      transports: ['websocket', 'polling'], // Fallback if websocket fails
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Connected to real-time server');
      setIsConnected(true);
      // Join the specific project room
      socket.emit('joinProject', projectId);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from real-time server');
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setIsConnected(false);
    });

    // Handle presence events
    socket.on('user:joined', (data) => {
      setActiveUsers((prev) => {
        // Prevent duplicates
        if (prev.find(u => u.socketId === data.socketId)) return prev;
        return [...prev, data];
      });
    });

    socket.on('user:left', (data) => {
      setActiveUsers((prev) => prev.filter(u => u.socketId !== data.socketId));
    });

    // Cleanup on unmount
    return () => {
      if (socket.connected) {
        socket.emit('leaveProject', projectId);
        socket.disconnect();
      }
    };
  }, [projectId]);

  // Provide a method to attach custom listeners
  const subscribeToEvent = (eventName, callback) => {
    if (!socketRef.current) return;
    socketRef.current.on(eventName, callback);
    return () => socketRef.current.off(eventName, callback);
  };

  return { activeUsers, subscribeToEvent, isConnected };
};
