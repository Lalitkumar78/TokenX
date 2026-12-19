import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io(SOCKET_URL, { autoConnect: true });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (user && socketRef.current) {
      socketRef.current.emit('join:user', user._id);
    }
  }, [user]);

  const joinCounter = (counterId) => socketRef.current?.emit('join:counter', counterId);
  const leaveCounter = (counterId) => socketRef.current?.emit('leave:counter', counterId);
  const joinBranch = (branchId) => socketRef.current?.emit('join:branch', branchId);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, joinCounter, leaveCounter, joinBranch }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
