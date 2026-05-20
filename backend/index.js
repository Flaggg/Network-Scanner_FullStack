const express = require("express")
const mongoose = require('mongoose')
const cors = require('cors')
const { exec } = require('child_process')
const os = require('os')

// Import models
const User = require('./models/User')
const Network = require('./models/Network')
const Device = require('./models/Device')
const Scan = require('./models/Scan')
const ScanResult = require('./models/ScanResult')
const Alert = require('./models/Alert')
const Notification = require('./models/Notification')

function getNetworkInfo() {
  const interfaces = os.networkInterfaces()
  let localIP = null

  for (const name of Object.keys(interfaces)) {
    for (const networkInterface of interfaces[name]) {
      if (networkInterface.family === 'IPv4' && !networkInterface.internal) {
        localIP = networkInterface.address
        break
      }
    }
    if (localIP) break
  }

  if (!localIP) {
    throw new Error('Could not find local IP address')
  }

  const ipParts = localIP.split('.')
  const networkRange = `${ipParts[0]}.${ipParts[1]}.${ipParts[2]}`

  return { localIP, networkRange }
}

function getMacAddress(ip) {
  return new Promise((resolve, reject) => {
    exec(`arp -a ${ip}`, (error, stdout) => {
      if (!error && stdout) {
        const match = stdout.match(/([0-9a-fA-F]{2}[:-]){5}([0-9a-fA-F]{2})/)
        if (match) {
          resolve(match[0])
          return
        }
      }
      reject(new Error('MAC address not found'))
    })
  })
}

function scanNetwork(networkRange) {
  return new Promise((resolve) => {
    const devices = []
    const promises = []

    for (let i = 1; i <= 254; i++) {
      const ip = `${networkRange}.${i}`
      const promise = new Promise((ipResolve) => {
        const pingCommand = `ping -n 1 -w 100 ${ip}`
        exec(pingCommand, (error, stdout) => {
          if (!error && (stdout.includes('TTL=') || stdout.includes('bytes='))) {
            getMacAddress(ip)
              .then((mac) => {
                devices.push({
                  ip,
                  mac: mac || 'Unknown',
                  status: 'online',
                  lastSeen: new Date().toISOString(),
                })
                ipResolve()
              })
              .catch(() => {
                devices.push({
                  ip,
                  mac: 'Unknown',
                  status: 'online',
                  lastSeen: new Date().toISOString(),
                })
                ipResolve()
              })
          } else {
            ipResolve()
          }
        })
      })
      promises.push(promise)
    }

    Promise.all(promises).then(() => resolve(devices))
  })
}

const app = express()
app.use(express.json())
app.use(cors())

// MongoDB Connection
const mongoURI = "mongodb+srv://scanner:007007007@cluster0.9gnnbzr.mongodb.net/NetworkScanner?retryWrites=true&w=majority"

mongoose.connect(mongoURI)
  .then(async () => {
    console.log("MongoDB connected successfully")

    try {
      await Device.collection.dropIndex('ipAddress_1')
      console.log('Dropped old ipAddress index')
    } catch (dropErr) {
      if (dropErr.codeName !== 'IndexNotFound') {
        console.warn('Could not drop old ipAddress index:', dropErr.message)
      }
    }

    try {
      await Device.collection.createIndex({ ipAddress: 1 }, { unique: true, sparse: true, name: 'ipAddress_1' })
      console.log('Created sparse unique ipAddress index')
    } catch (indexErr) {
      console.error('Could not create ipAddress index:', indexErr.message)
    }
  })
  .catch(err => console.log("MongoDB connection error:", err))

// ============= USER ROUTES =============
app.post('/api/users', async (req, res) => {
  try {
    const { username, password, email, role } = req.body
    const user = new User({ username, password, email, role })
    await user.save()
    res.status(201).json({ success: true, user })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
})

app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find()
    res.json({ success: true, users })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username and password are required' })
    }

    const user = await User.findOne({ username: new RegExp(`^${username.trim()}$`, 'i') })
    const normalizedPassword = password.trim().toLowerCase()
    if (!user || user.password.trim().toLowerCase() !== normalizedPassword) {
      return res.status(401).json({ success: false, error: 'Invalid device name or MAC address' })
    }

    const device = await Device.findOne({
      $or: [
        { hostname: new RegExp(`^${user.username}$`, 'i') },
        { macAddress: new RegExp(`^${user.password.trim()}$`, 'i') }
      ]
    })

    res.json({
      success: true,
      user: {
        username: user.username,
        role: user.role,
        email: user.email,
      },
      device: device ? {
        hostname: device.hostname,
        macAddress: device.macAddress,
        ipAddress: device.ipAddress || 'Unknown',
        deviceType: device.deviceType || 'Unknown',
        status: device.status || 'unknown',
        os: device.os || 'Unknown',
        manufacturer: device.manufacturer || 'Unknown',
        metadata: device.metadata || {},
        createdAt: device.createdAt,
        updatedAt: device.updatedAt,
      } : null
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ============= NETWORK ROUTES =============
app.post('/api/networks', async (req, res) => {
  try {
    const { name, networkRange, subnetMask, description, createdBy } = req.body
    const network = new Network({ name, networkRange, subnetMask, description, createdBy })
    await network.save()
    res.status(201).json({ success: true, network })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
})

app.get('/api/networks', async (req, res) => {
  try {
    const networks = await Network.find().populate('createdBy', 'username')
    res.json({ success: true, networks })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.get('/api/network-info', async (req, res) => {
  try {
    const networkInfo = getNetworkInfo()
    res.json({
      success: true,
      ...networkInfo,
      networkName: 'Local Network',
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.post('/api/scan', async (req, res) => {
  try {
    const { networkRange, localIP } = getNetworkInfo()
    const devices = await scanNetwork(networkRange)

    devices.push({
      ip: localIP,
      mac: 'This Device',
      status: 'online',
      lastSeen: new Date().toISOString(),
      isCurrentDevice: true,
    })

    res.json({
      success: true,
      networkName: 'Local Network',
      networkRange: `${networkRange}.x`,
      devices: devices.sort((a, b) => a.ip.localeCompare(b.ip)),
      scanTime: new Date().toISOString(),
      totalDevices: devices.length,
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ============= DEVICE ROUTES =============
app.post('/api/devices', async (req, res) => {
  try {
    const { ipAddress, macAddress, hostname, deviceType, status, os, manufacturer, metadata, network } = req.body
    
    // Validate MAC address is provided
    if (!macAddress) {
      return res.status(400).json({ success: false, error: "MAC Address is required" })
    }
    
    const device = new Device({ 
      ipAddress: ipAddress || undefined, 
      macAddress, 
      hostname, 
      deviceType, 
      status: status || "unknown", 
      os, 
      manufacturer,
      metadata,
      network 
    })
    
    await device.save()
    res.status(201).json({ success: true, device })
  } catch (err) {
    console.error("Device creation error:", err.message)
    res.status(400).json({ success: false, error: err.message })
  }
})

app.get('/api/devices', async (req, res) => {
  try {
    const devices = await Device.find().populate('network', 'name networkRange')
    res.json({ success: true, devices })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.delete('/api/devices/:mac', async (req, res) => {
  try {
    const macAddress = req.params.mac;
    const deletedDevice = await Device.findOneAndDelete({ macAddress: new RegExp(`^${macAddress}$`, 'i') })
    if (!deletedDevice) {
      return res.status(404).json({ success: false, error: 'Device not found' })
    }
    res.json({ success: true, device: deletedDevice })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ============= SCAN ROUTES =============
app.post('/api/scans', async (req, res) => {
  try {
    const { name, network, scanType, status, createdBy, schedule } = req.body
    const scan = new Scan({ name, network, scanType, status, createdBy, schedule })
    await scan.save()
    res.status(201).json({ success: true, scan })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
})

app.get('/api/scans', async (req, res) => {
  try {
    const scans = await Scan.find().populate('network', 'name').populate('createdBy', 'username')
    res.json({ success: true, scans })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ============= SCAN RESULT ROUTES =============
app.post('/api/scan-results', async (req, res) => {
  try {
    const { scan, device, openPorts, services, vulnerabilities, findings, severity } = req.body
    const result = new ScanResult({ scan, device, openPorts, services, vulnerabilities, findings, severity })
    await result.save()
    res.status(201).json({ success: true, result })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
})

app.get('/api/scan-results', async (req, res) => {
  try {
    const results = await ScanResult.find().populate('scan', 'name').populate('device', 'ipAddress hostname')
    res.json({ success: true, results })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ============= ALERT ROUTES =============
app.post('/api/alerts', async (req, res) => {
  try {
    const { title, message, device, scan, severity, status } = req.body
    const alert = new Alert({ title, message, device, scan, severity, status })
    await alert.save()
    res.status(201).json({ success: true, alert })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
})

// ============= NOTIFICATION ROUTES =============
app.post('/api/notifications', async (req, res) => {
  try {
    const { deviceMacAddress, deviceIP, targetIP, conflictIP, suggestedIP, message, notificationType, severity } = req.body
    
    if (!deviceMacAddress || !message) {
      return res.status(400).json({ success: false, error: 'deviceMacAddress and message are required' })
    }
    
    const notification = new Notification({
      deviceMacAddress,
      deviceIP,
      targetIP,
      conflictIP,
      suggestedIP,
      message,
      notificationType: notificationType || 'general',
      severity: severity || 'medium',
    })
    
    await notification.save()
    res.status(201).json({ success: true, notification })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
})

app.get('/api/notifications', async (req, res) => {
  try {
    const { deviceMacAddress } = req.query
    
    let query = {}
    if (deviceMacAddress) {
      query.deviceMacAddress = new RegExp(`^${deviceMacAddress.trim()}$`, 'i')
    }
    
    const notifications = await Notification.find(query).sort({ createdAt: -1 })
    res.json({ success: true, notifications })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.get('/api/notifications/:id', async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
    if (!notification) {
      return res.status(404).json({ success: false, error: 'Notification not found' })
    }
    res.json({ success: true, notification })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { read: true, updatedAt: new Date() },
      { new: true }
    )
    if (!notification) {
      return res.status(404).json({ success: false, error: 'Notification not found' })
    }
    res.json({ success: true, notification })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.delete('/api/notifications/:id', async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id)
    if (!notification) {
      return res.status(404).json({ success: false, error: 'Notification not found' })
    }
    res.json({ success: true, message: 'Notification deleted' })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.delete('/api/notifications', async (req, res) => {
  try {
    const { deviceMacAddress } = req.query
    
    let query = {}
    if (deviceMacAddress) {
      query.deviceMacAddress = new RegExp(`^${deviceMacAddress.trim()}$`, 'i')
    }
    
    const result = await Notification.deleteMany(query)
    res.json({ success: true, deletedCount: result.deletedCount })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: "Server is running" })
})

// Fallback JSON 404 for missing API routes
app.use((req, res) => {
  res.status(404).json({ success: false, error: `API route not found: ${req.method} ${req.originalUrl}` })
})

// Error handler
app.use((err, req, res, next) => {
  console.error('Unexpected server error:', err)
  res.status(500).json({ success: false, error: err.message || 'Internal server error' })
})

app.listen(3001, ()=>{
    console.log("Server running on http://localhost:3001")
})