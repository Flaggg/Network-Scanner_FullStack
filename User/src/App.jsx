
import { useState, useEffect } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import "./App.css";

function App() {
  const [currentPage, setCurrentPage] = useState("device-info"); // "device-info" or "notifications"
  const [deviceInfo, setDeviceInfo] = useState(() => {
    const stored = localStorage.getItem('deviceInfo')
    return stored ? JSON.parse(stored) : null
  });
  const [notifications, setNotifications] = useState([]);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [socket, setSocket] = useState(null);
  const [error, setError] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('userLoggedIn') === 'true';
  });
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => {
    const stored = localStorage.getItem('currentUser')
    return stored ? JSON.parse(stored) : null
  });

  // Socket connection and device info fetch
  useEffect(() => {
    if (!isLoggedIn) return;

    // Initialize socket connection
    const newSocket = io('http://localhost:3002');
    setSocket(newSocket);

    // Fetch notifications
    const fetchNotifications = async () => {
      try {
        // Fetch notifications for this device (by MAC address if available)
        let url = 'http://localhost:3002/api/notifications';
        if (deviceInfo && deviceInfo.macAddress) {
          url += `?deviceMacAddress=${encodeURIComponent(deviceInfo.macAddress)}`;
        }
        
        const response = await axios.get(url);
        if (response.data.success) {
          const notifications = response.data.notifications.map(n => ({
            id: n._id || n.id,
            ...n,
            timestamp: n.createdAt || n.timestamp
          }));
          setNotifications(notifications);
        }
      } catch (err) {
        console.error('Notifications error:', err);
      }
    };

    fetchNotifications();

    // Socket event listeners
    newSocket.on('initial-notifications', (initialNotifications) => {
      setNotifications(initialNotifications);
    });

    newSocket.on('ip-conflict', (notification) => {
      setNotifications(prev => [notification, ...prev]);
    });

    // Register device with socket
    newSocket.on('connect', () => {
      newSocket.emit('register-device', {
        connectedAt: new Date().toISOString(),
        deviceMacAddress: deviceInfo?.macAddress || null,
        deviceIP: deviceInfo?.ipAddress || deviceInfo?.localIP || null,
      });
    });

    return () => {
      newSocket.close();
    };
  }, [isLoggedIn, deviceInfo]);

  const markNotificationAsRead = async (notificationId) => {
    try {
      await axios.put(`http://localhost:3002/api/notifications/${notificationId}/read`);
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
    } catch (err) {
      console.error('Mark as read error:', err);
    }
  };

  const clearAllNotifications = async () => {
    try {
      await axios.delete('http://localhost:3002/api/notifications');
      setNotifications([]);
    } catch (err) {
      console.error('Clear notifications error:', err);
    }
  };

  const openInstructionsModal = (notification) => {
    setSelectedNotification(notification);
    setShowInstructionsModal(true);
  };

  const closeInstructionsModal = () => {
    setShowInstructionsModal(false);
    setSelectedNotification(null);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getUnreadCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setLoginError(null);

    try {
      const response = await axios.post('http://localhost:3001/api/login', {
        username: loginUsername.trim(),
        password: loginPassword.trim(),
      });

      if (response.data.success) {
        setIsLoggedIn(true);
        setCurrentUser(response.data.user);
        setDeviceInfo(response.data.device || null);
        localStorage.setItem('userLoggedIn', 'true');
        localStorage.setItem('currentUser', JSON.stringify(response.data.user));
        localStorage.setItem('deviceInfo', JSON.stringify(response.data.device || null));
        setCurrentPage('device-info');
      }
    } catch (err) {
      const message = err.response?.data?.error || 'Invalid device name or MAC address';
      setLoginError(message);
      console.error('Login error:', err);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    setDeviceInfo(null);
    localStorage.removeItem('userLoggedIn');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('deviceInfo');
    setNotifications([]);
    if (socket) {
      socket.close();
      setSocket(null);
    }
    setCurrentPage('device-info');
  };

  if (!isLoggedIn) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1>Device Login</h1>
          <p>Enter your registered device name and MAC address to continue.</p>

          <form className="login-form" onSubmit={handleLoginSubmit}>
            <label htmlFor="loginUsername">Device Name</label>
            <input
              id="loginUsername"
              type="text"
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
              placeholder="Enter device name"
              required
            />

            <label htmlFor="loginPassword">MAC Address</label>
            <input
              id="loginPassword"
              type="text"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Enter MAC address"
              required
            />

            {loginError && <div className="login-error">{loginError}</div>}

            <button type="submit" className="login-submit-button">
              Log In
            </button>
          </form>
        </div>
      </div>
    );
  }

  const getPlatformInstructions = () => {
    if (!deviceInfo || !deviceInfo.platform) return '';
    
    const platform = deviceInfo.platform.toLowerCase();
    if (platform.includes('win')) {
      return 'windows';
    } else if (platform.includes('mac')) {
      return 'macos';
    } else if (platform.includes('linux')) {
      return 'linux';
    }
    return 'windows';
  };

  return (
    <div className="app-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <img
            src="/src/assets/NRZ IP Sentinel logo design.png"
            alt="NRZ IP Sentinel"
            className="navbar-logo"
          />
          <span className="navbar-title">IP Monitor User Portal</span>
        </div>
        <div className="navbar-nav">
          <button
            className={`nav-button ${currentPage === "device-info" ? "active" : ""}`}
            onClick={() => setCurrentPage("device-info")}
          >
            Device Info
          </button>
          <button
            className={`nav-button ${currentPage === "notifications" ? "active" : ""}`}
            onClick={() => setCurrentPage("notifications")}
          >
            Notifications
          </button>
        </div>
        <div className="navbar-actions">
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
        <div className="notification-bell">
          <span className="notification-icon">🔔</span>
          {getUnreadCount() > 0 && (
            <span className="notification-badge">{getUnreadCount()}</span>
          )}
        </div>
      </nav>

      {/* Device Info Page */}
      {currentPage === "device-info" && (
        <div className="device-info">
          <div className="device-info-header">
            <h1>Device Information</h1>
            <p>View your current device properties and network status</p>
          </div>

          {error && (
            <div className="notification-item" style={{ marginBottom: '20px' }}>
              <div className="notification-content">{error}</div>
            </div>
          )}

          {deviceInfo && (
            <div className="device-card">
              <div className="device-details">
                <div className="device-detail-item">
                  <h3>Device Name</h3>
                  <p>{deviceInfo.hostname || currentUser?.username || 'Unknown'}</p>
                </div>
                <div className="device-detail-item">
                  <h3>IP Address</h3>
                  <p className="ip-address">{deviceInfo.ipAddress || 'Unknown'}</p>
                </div>
                <div className="device-detail-item">
                  <h3>MAC Address</h3>
                  <p className="mac-address">{deviceInfo.macAddress || 'Unknown'}</p>
                </div>
                <div className="device-detail-item">
                  <h3>Device Type</h3>
                  <p>{deviceInfo.deviceType || 'Unknown'}</p>
                </div>
                <div className="device-detail-item">
                  <h3>Connection Status</h3>
                  <div className="device-status-indicator">
                    <span className={`status-dot ${deviceInfo.status === 'offline' ? 'offline' : ''}`}></span>
                    <span>{deviceInfo.status && deviceInfo.status.toLowerCase() === 'offline' ? 'Offline' : 'Connected'}</span>
                  </div>
                </div>
                <div className="device-detail-item">
                  <h3>Last Updated</h3>
                  <p>{deviceInfo.updatedAt ? formatDate(deviceInfo.updatedAt) : formatDate(new Date().toISOString())}</p>
                </div>
              </div>
            </div>
          )}

          {notifications.filter(n => !n.read).length > 0 && (
            <div className="device-card" style={{ borderLeft: '4px solid #e74c3c' }}>
              <h3 style={{ color: '#e74c3c', marginBottom: '15px' }}>
                ⚠️ You have {notifications.filter(n => !n.read).length} unread notification(s)
              </h3>
              <button
                className="view-instructions-button"
                onClick={() => setCurrentPage("notifications")}
              >
                View Notifications
              </button>
            </div>
          )}
        </div>
      )}

      {/* Notifications Page */}
      {currentPage === "notifications" && (
        <div className="notifications">
          <div className="notifications-header">
            <h1>IP Conflict Notifications</h1>
            <p>View alerts and instructions from your network administrator</p>
            {notifications.length > 0 && (
              <button
                className="mark-read-button"
                onClick={clearAllNotifications}
                style={{ marginTop: '20px', background: '#e74c3c' }}
              >
                🗑️ Clear All Notifications
              </button>
            )}
          </div>

          <div className="notifications-container">
            {notifications.length === 0 ? (
              <div className="empty-notifications">
                <h3>No Notifications</h3>
                <p>You have no IP conflict notifications at this time.</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${notification.read ? 'read' : ''}`}
                >
                  <div className="notification-header-info">
                    <div className="notification-title">
                      🚨 IP Conflict Detected
                    </div>
                    <div className="notification-time">
                      {formatDate(notification.timestamp)}
                    </div>
                  </div>
                  <div className="notification-content">
                    <p><strong>Current IP:</strong> {notification.targetIP}</p>
                    <p><strong>Conflict IP:</strong> {notification.conflictIP}</p>
                    <p><strong>Suggested New IP:</strong> {notification.suggestedIP}</p>
                    <p>{notification.message}</p>
                  </div>
                  <div className="notification-actions">
                    {!notification.read && (
                      <button
                        className="mark-read-button"
                        onClick={() => markNotificationAsRead(notification.id)}
                      >
                        Mark as Read
                      </button>
                    )}
                    <button
                      className="view-instructions-button"
                      onClick={() => openInstructionsModal(notification)}
                    >
                      View Instructions
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* IP Instructions Modal */}
      {showInstructionsModal && selectedNotification && (
        <div className="modal-overlay" onClick={closeInstructionsModal}>
          <div className="ip-instructions-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>IP Address Change Instructions</h3>
              <button className="modal-close" onClick={closeInstructionsModal}>
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="conflict-summary">
                <h4>⚠️ IP Conflict Summary</h4>
                <p><strong>Your Current IP:</strong> {selectedNotification.targetIP}</p>
                <p><strong>Conflicting Device:</strong> {selectedNotification.conflictIP}</p>
                <p><strong>Recommended New IP:</strong> {selectedNotification.suggestedIP}</p>
                <p>{selectedNotification.message}</p>
              </div>

              <div className="instructions-section">
                <h4>📋 Step-by-Step Instructions</h4>
                <ol>
                  <li>Open your network settings on your device</li>
                  <li>Locate your current network adapter (Ethernet/Wi-Fi)</li>
                  <li>Find the TCP/IPv4 or IP address settings</li>
                  <li>Change your IP address from <code>{selectedNotification.targetIP}</code> to <code>{selectedNotification.suggestedIP}</code></li>
                  <li>Keep the subnet mask and default gateway the same</li>
                  <li>Save the changes and restart your network connection</li>
                  <li>Verify you can access the network with the new IP</li>
                </ol>
              </div>

              <div className="platform-specific">
                <h5>💻 Platform-Specific Instructions</h5>
                {getPlatformInstructions() === 'windows' && (
                  <ul>
                    <li>Go to Control Panel → Network and Sharing Center</li>
                    <li>Click "Change adapter settings"</li>
                    <li>Right-click your network adapter → Properties</li>
                    <li>Select "Internet Protocol Version 4 (TCP/IPv4)"</li>
                    <li>Click "Properties" and select "Use the following IP address"</li>
                    <li>Enter the new IP address and click OK</li>
                  </ul>
                )}
                {getPlatformInstructions() === 'macos' && (
                  <ul>
                    <li>Go to System Preferences → Network</li>
                    <li>Select your network connection (Ethernet/Wi-Fi)</li>
                    <li>Click "Advanced..." → TCP/IP tab</li>
                    <li>Change "Configure IPv4" to "Manually"</li>
                    <li>Enter the new IP address and click OK</li>
                  </ul>
                )}
                {getPlatformInstructions() === 'linux' && (
                  <ul>
                    <li>Open terminal and edit network configuration file</li>
                    <li>For Ubuntu: <code>sudo nano /etc/netplan/*.yaml</code></li>
                    <li>For CentOS: <code>sudo nano /etc/sysconfig/network-scripts/ifcfg-*</code></li>
                    <li>Update the IP address in the configuration</li>
                    <li>Apply changes: <code>sudo netplan apply</code> or restart network service</li>
                  </ul>
                )}
              </div>

              <div className="instructions-section">
                <h4>⚠️ Important Notes</h4>
                <ul>
                  <li>Make sure no other device is using the new IP address</li>
                  <li>Keep your subnet mask and default gateway unchanged</li>
                  <li>If you're unsure, contact your IT department for assistance</li>
                  <li>After changing IP, you may need to reconnect to network drives</li>
                </ul>
              </div>
            </div>
            <div className="modal-footer">
              <button className="close-button" onClick={closeInstructionsModal}>
                Close Instructions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
