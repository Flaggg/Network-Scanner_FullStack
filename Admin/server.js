import express from 'express';
import cors from 'cors';
import { exec } from 'child_process';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3003;

app.use(cors());
app.use(express.json());

// Get local IP address and network range
function getNetworkInfo() {
  const interfaces = os.networkInterfaces();
  let localIP = null;
  
  for (let name of Object.keys(interfaces)) {
    for (let networkInterface of interfaces[name]) {
      if (networkInterface.family === 'IPv4' && !networkInterface.internal) {
        localIP = networkInterface.address;
        break;
      }
    }
    if (localIP) break;
  }
  
  if (!localIP) {
    throw new Error('Could not find local IP address');
  }
  
  const ipParts = localIP.split('.');
  const networkRange = `${ipParts[0]}.${ipParts[1]}.${ipParts[2]}`;
  
  return { localIP, networkRange };
}

// Scan network using ping command (Windows compatible)
function scanNetwork(networkRange) {
  return new Promise((resolve) => {
    const devices = [];
    const promises = [];
    
    // Scan IPs 1-254 in the network
    for (let i = 1; i <= 254; i++) {
      const ip = `${networkRange}.${i}`;
      
      const promise = new Promise((ipResolve) => {
        // Windows ping command
        const pingCommand = `ping -n 1 -w 100 ${ip}`;
        
        exec(pingCommand, (error, stdout) => {
          if (!error && (stdout.includes('TTL=') || stdout.includes('bytes='))) {
            // Device is responsive, try to get MAC address
            getMacAddress(ip).then(mac => {
              devices.push({
                ip: ip,
                mac: mac || 'Unknown',
                status: 'online',
                lastSeen: new Date().toISOString()
              });
              ipResolve();
            }).catch(() => {
              devices.push({
                ip: ip,
                mac: 'Unknown',
                status: 'online',
                lastSeen: new Date().toISOString()
              });
              ipResolve();
            });
          } else {
            ipResolve();
          }
        });
      });
      
      promises.push(promise);
    }
    
    Promise.all(promises).then(() => {
      resolve(devices);
    });
  });
}

// Get MAC address for an IP using ARP table
function getMacAddress(ip) {
  return new Promise((resolve, reject) => {
    // Windows ARP command
    exec(`arp -a ${ip}`, (error, stdout) => {
      if (!error && stdout) {
        // Parse ARP output for MAC address
        const lines = stdout.split('\n');
        for (let line of lines) {
          const match = line.match(/([0-9a-fA-F]{2}[:-]){5}([0-9a-fA-F]{2})/);
          if (match) {
            resolve(match[0]);
            return;
          }
        }
      }
      reject(new Error('MAC address not found'));
    });
  });
}

// API endpoint to scan network
app.post('/api/scan', async (req, res) => {
  try {
    const { networkRange } = getNetworkInfo();
    console.log(`Scanning network: ${networkRange}.x`);
    
    const devices = await scanNetwork(networkRange);
    
    // Add current device info
    devices.push({
      ip: getNetworkInfo().localIP,
      mac: 'This Device',
      status: 'online',
      lastSeen: new Date().toISOString(),
      isCurrentDevice: true
    });
    
    res.json({
      success: true,
      networkName: 'SV P240',
      networkRange: `${networkRange}.x`,
      devices: devices.sort((a, b) => a.ip.localeCompare(b.ip)),
      scanTime: new Date().toISOString(),
      totalDevices: devices.length
    });
    
  } catch (error) {
    console.error('Scan error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API endpoint to get network info
app.get('/api/network-info', (req, res) => {
  try {
    const networkInfo = getNetworkInfo();
    res.json({
      success: true,
      ...networkInfo,
      networkName: 'SV P240' // Default network name
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});


// Function to detect IP conflicts and auto-reassign for registered devices
function detectAndResolveConflicts(devices, registeredDevices, networkRange) {
  const conflicts = [];
  const usedIPs = devices.map(d => d.ip);
  const availableIPs = [];
  
  // Find available IPs
  for (let i = 1; i <= 254; i++) {
    const ip = `${networkRange.split('.').slice(0, 3).join('.')}.${i}`;
    if (!usedIPs.includes(ip)) {
      availableIPs.push(ip);
    }
  }
  
  // Detect IP conflicts (multiple devices with same IP)
  const ipGroups = {};
  devices.forEach(device => {
    if (!ipGroups[device.ip]) {
      ipGroups[device.ip] = [];
    }
    ipGroups[device.ip].push(device);
  });
  
  // Process conflicts
  Object.keys(ipGroups).forEach(ip => {
    if (ipGroups[ip].length > 1) {
      // Conflict detected
      const conflictingDevices = ipGroups[ip];
      
      // Find registered devices in conflict
      const registeredInConflict = conflictingDevices.filter(device => 
        registeredDevices.some(reg => reg.mac === device.mac)
      );
      
      // Only reassign one registered device (the first one found)
      if (registeredInConflict.length > 0 && availableIPs.length > 0) {
        const deviceToReassign = registeredInConflict[0];
        const newIP = availableIPs.shift();
        
        conflicts.push({
          device: deviceToReassign,
          oldIP: deviceToReassign.ip,
          newIP,
          conflictType: 'ip_conflict',
          autoReassigned: true
        });
        
        // Update the device's IP in the devices array (only the reassigned device)
        deviceToReassign.ip = newIP;
        deviceToReassign.lastSeen = new Date().toISOString();
      }
    }
  });
  
  return conflicts;
}

// API endpoint to detect and auto-resolve IP conflicts
app.post('/api/auto-resolve-conflicts', async (req, res) => {
  try {
    const { devices, registeredDevices } = req.body;
    const networkRange = '192.168.1'; // Default network range
    
    const conflicts = detectAndResolveConflicts(devices, registeredDevices, networkRange);
    
    // Send notifications for auto-reassigned devices
    for (const conflict of conflicts) {
      if (conflict.autoReassigned) {
        try {
          await fetch('http://localhost:3002/api/send-notification', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              targetIP: conflict.oldIP,
              conflictIP: conflict.oldIP,
              suggestedIP: conflict.newIP,
              message: `Your device IP address ${conflict.oldIP} conflicted with another device. We have automatically reassigned your IP to ${conflict.newIP}. No action needed.`
            })
          });
        } catch (notificationError) {
          console.error('Failed to send auto-reassignment notification:', notificationError);
        }
      }
    }
    
    res.json({
      success: true,
      conflicts,
      message: `Auto-resolved ${conflicts.length} IP conflicts for registered devices`
    });
  } catch (error) {
    console.error('Auto-resolve conflicts error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API endpoint to send IP conflict notification to user
app.post('/api/send-ip-conflict-notification', async (req, res) => {
  try {
    const { targetIP, conflictIP, suggestedIP, message } = req.body;
    
    // Send notification to user server
    const notificationResponse = await fetch('http://localhost:3002/api/send-notification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetIP,
        conflictIP,
        suggestedIP,
        message: message || `Your device IP address ${targetIP} conflicts with another device on the network. Please change it to ${suggestedIP}.`
      })
    });
    
    if (notificationResponse.ok) {
      res.json({
        success: true,
        message: 'IP conflict notification sent successfully'
      });
    } else {
      throw new Error('Failed to send notification to user server');
    }
  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API server only - frontend runs separately on Vite dev server

app.listen(PORT, () => {
  console.log(`Network scanner server running on http://localhost:${PORT}`);
  console.log('Ready to scan SV P240 network for connected devices');
});
