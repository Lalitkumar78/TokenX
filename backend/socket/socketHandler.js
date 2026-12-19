const { Server } = require('socket.io');

let io;

// Initializes Socket.IO on the given HTTP server. Rooms used:
//   `counter:<counterId>` - live queue viewers / display screens for one counter
//   `branch:<branchId>`   - branch-wide dashboards (admin analytics, multi-counter display)
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || '*',
      methods: ['GET', 'POST', 'PUT'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join:counter', (counterId) => {
      socket.join(`counter:${counterId}`);
    });

    socket.on('leave:counter', (counterId) => {
      socket.leave(`counter:${counterId}`);
    });

    socket.on('join:branch', (branchId) => {
      socket.join(`branch:${branchId}`);
    });

    socket.on('join:user', (userId) => {
      socket.join(`user:${userId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized. Call initSocket(server) first.');
  }
  return io;
};

module.exports = { initSocket, getIO };
