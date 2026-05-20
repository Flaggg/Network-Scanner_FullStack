import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import os from 'os';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

const PORT = 3002;
const BACKEND_API_URL = 'http://localhost:3001/api';

app.use(cors());
app.use(express.json());

// Store connected users and their device info
const connectedUsers = new Map();

// Get local device information
function getDeviceInfo() {
  const interfaces = os.networkInterfaces();
  let localIP = null;
  let macAddress = null;
  
  for (let name of Object.keys(interfaces)) {
    for (let networkInterface of interfaces[name]) {
      if (networkInterface.family === 'IPv4' && !networkInterface.internal) {
        localIP = networkInterface.address;
        macAddress = networkInterface.mac;
        break;
      }
    }
    if (localIP) break;
  }
  
  return { localIP, macAddress };
}

// API endpoint to get device info
app.get('/api/device-info', (req, res) => {
  try {
    const deviceInfo = getDeviceInfo();
    res.json({
      success: true,
      ...deviceInfo,
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API endpoint to get notifications from backend database
app.get('/api/notifications', async (req, res) => {
  try {
    const { deviceMacAddress } = req.query;
    
    let url = `${BACKEND_API_URL}/notifications`;
    if (deviceMacAddress) {
      url += `?deviceMacAddress=${encodeURIComponent(deviceMacAddress)}`;
    }
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.success) {
      res.json({
        success: true,
        notifications: data.notifications
      });
    } else {
      res.status(500).json({
        success: false,
        error: data.error || 'Failed to fetch notifications'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API endpoint for admin to send notifications to a specific device
app.post('/api/send-notification', async (req, res) => {
  try {
    const { deviceMacAddress, targetIP, conflictIP, suggestedIP, message, notificationType, severity } = req.body;
    
    if (!deviceMacAddress || !message) {
      return res.status(400).json({ 
        success: false, 
        error: 'deviceMacAddress and message are required' 
      });
    }
    
    // Save notification to backend database
    const response = await fetch(`${BACKEND_API_URL}/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceMacAddress,
        targetIP,
        conflictIP,
        suggestedIP,
        message,
        notificationType: notificationType || 'general',
        severity: severity || 'medium'
      })
    });
    
    const data = await response.json();
    
    if (!data.success) {
      return res.status(400).json({ 
        success: false, 
        error: data.error || 'Failed to save notification' 
      });
    }
    
    const notification = data.notification;
    
    // Send real-time notification only to users with the matching device MAC address
    const normalizedMac = deviceMacAddress.trim().toLowerCase();
    for (const [socketId, userInfo] of connectedUsers.entries()) {
      if (userInfo?.deviceMacAddress && userInfo.deviceMacAddress.trim().toLowerCase() === normalizedMac) {
        io.to(socketId).emit('ip-conflict', {
          ...notification,
          id: notification._id,
          timestamp: notification.createdAt
        });
      }
    }
    
    res.json({
      success: true,
      message: 'Notification sent and stored successfully',
      notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API endpoint to mark notification as read
app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_API_URL}/notifications/${req.params.id}/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    
    if (data.success) {
      res.json({ success: true, notification: data.notification });
    } else {
      res.status(404).json({ success: false, error: data.error });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API endpoint to clear all notifications for a device or all
app.delete('/api/notifications', async (req, res) => {
  try {
    const { deviceMacAddress } = req.query;
    
    let url = `${BACKEND_API_URL}/notifications`;
    if (deviceMacAddress) {
      url += `?deviceMacAddress=${encodeURIComponent(deviceMacAddress)}`;
    }
    
    const response = await fetch(url, {
      method: 'DELETE'
    });
    
    const data = await response.json();
    
    if (data.success) {
      io.emit('notifications-cleared', { message: 'Notifications cleared' });
      res.json(data);
    } else {
      res.status(500).json({ success: false, error: data.error });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  const deviceInfo = getDeviceInfo();
  
  // Store user connection info
  connectedUsers.set(socket.id, {
    ...deviceInfo,
    deviceMacAddress: deviceInfo.macAddress,
    connectedAt: new Date().toISOString()
  });
  
  // Send current notifications from backend to newly connected user if MAC address is known
  (async () => {
    try {
      const userInfo = connectedUsers.get(socket.id);
      if (!userInfo?.deviceMacAddress) return;
      const response = await fetch(`${BACKEND_API_URL}/notifications?deviceMacAddress=${encodeURIComponent(userInfo.deviceMacAddress)}`);
      const data = await response.json();
      
      if (data.success && Array.isArray(data.notifications) && data.notifications.length > 0) {
        const notifications = data.notifications.map(n => ({
          id: n._id,
          ...n,
          timestamp: n.createdAt
        }));
        socket.emit('initial-notifications', notifications);
      }
    } catch (error) {
      console.error('Failed to fetch initial notifications:', error);
    }
  })();
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    connectedUsers.delete(socket.id);
  });
  
  socket.on('register-device', async (deviceData) => {
    const userInfo = connectedUsers.get(socket.id);
    if (userInfo) {
      const updatedInfo = {
        ...userInfo,
        ...deviceData
      };
      connectedUsers.set(socket.id, updatedInfo);
      
      if (deviceData.deviceMacAddress) {
        try {
          const response = await fetch(`${BACKEND_API_URL}/notifications?deviceMacAddress=${encodeURIComponent(deviceData.deviceMacAddress)}`);
          const data = await response.json();
          if (data.success && Array.isArray(data.notifications) && data.notifications.length > 0) {
            const notifications = data.notifications.map(n => ({
              id: n._id,
              ...n,
              timestamp: n.createdAt
            }));
            socket.emit('initial-notifications', notifications);
          }
        } catch (error) {
          console.error('Failed to fetch initial notifications for registered device:', error);
        }
      }
    }
  });
});

// API endpoint to get connected users (for admin)
app.get('/api/connected-users', (req, res) => {
  try {
    const users = Array.from(connectedUsers.values());
    res.json({
      success: true,
      users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

server.listen(PORT, () => {
  console.log(`User notification server running on http://localhost:${PORT}`);
  console.log('Ready to handle user connections and notifications');
});
