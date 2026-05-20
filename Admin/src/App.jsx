import { useState, useEffect } from "react";
import "./App.css";
import { createDevice, createUser, deleteDevice, getDevices } from "./services/api";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("isLoggedIn") === "true";
  });
  const [currentPage, setCurrentPage] = useState("scanner"); // "scanner", "register", or "ip-usage"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [devices, setDevices] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [networkInfo, setNetworkInfo] = useState(null);
  const [scanResults, setScanResults] = useState(null);
  const [error, setError] = useState(null);

  // Device registration state
  const [deviceName, setDeviceName] = useState("");
  const [deviceMac, setDeviceMac] = useState("");
  const [deviceDepartment, setDeviceDepartment] = useState("");
  const [deviceOffice, setDeviceOffice] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState("");
  const [registrationError, setRegistrationError] = useState("");
  const [hideRecentRegisteredDevices, setHideRecentRegisteredDevices] = useState(false);
  const [removedRecentDeviceMacs, setRemovedRecentDeviceMacs] = useState([]);
  const [registeredDevices, setRegisteredDevices] = useState([]);

  // IP usage state
  const [ipUsageData, setIpUsageData] = useState([]);
  const [isScanningIps, setIsScanningIps] = useState(false);
  const [ipUsageError, setIpUsageError] = useState("");
  const [ipConflicts, setIpConflicts] = useState([]);
  
  // IP reassignment state
  const [showIpReassignModal, setShowIpReassignModal] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [newIpAddress, setNewIpAddress] = useState("");
  const [ipReassignError, setIpReassignError] = useState("");
  const [ipReassignSuccess, setIpReassignSuccess] = useState("");

  // IP conflict notification state
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [notificationTargetIP, setNotificationTargetIP] = useState("");
  const [notificationConflictIP, setNotificationConflictIP] = useState("");
  const [notificationSuggestedIP, setNotificationSuggestedIP] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [notificationError, setNotificationError] = useState("");
  const [notificationSuccess, setNotificationSuccess] = useState("");

  const fetchNetworkInfo = async () => {
    try {
      const response = await fetch("http://localhost:3001/api/network-info");
      const data = await response.json();
      if (data.success) {
        setNetworkInfo(data);
      }
    } catch {
      setError(
        "Failed to connect to scanner server. Make sure the server is running.",
      );
    }
  };

  useEffect(() => {
    // Fetch network info if already logged in
    if (isLoggedIn) {
      const fetchInitialNetworkInfo = async () => {
        try {
          const response = await fetch(
            "http://localhost:3001/api/network-info",
          );
          const data = await response.json();
          if (data.success) {
            setNetworkInfo(data);
          }
        } catch {
          setError(
            "Failed to connect to scanner server. Make sure the server is running.",
          );
        }
      };
      fetchInitialNetworkInfo();
      fetchRegisteredDevices();
    }
  }, [isLoggedIn]);

  const fetchRegisteredDevices = async () => {
    try {
      const devices = await getDevices();
      setRegisteredDevices(devices);
    } catch (err) {
      console.error('Failed to load registered devices:', err.message);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError("");

    if (username === "admin" && password === "admin123") {
      setIsLoggedIn(true);
      localStorage.setItem("isLoggedIn", "true");
      fetchNetworkInfo();
    } else {
      setLoginError("Invalid username or password");
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem("isLoggedIn");
    setUsername("");
    setPassword("");
    setLoginError("");
    setNetworkInfo(null);
    setDevices([]);
    setScanResults(null);
    setDeviceName("");
    setDeviceMac("");
    setDeviceDepartment("");
    setDeviceOffice("");
    setRegistrationSuccess("");
    setRegistrationError("");
    setIpUsageData([]);
    setIsScanningIps(false);
    setIpUsageError("");
    setShowIpReassignModal(false);
    setSelectedDevice(null);
    setNewIpAddress("");
    setIpReassignError("");
    setIpReassignSuccess("");
    setShowNotificationModal(false);
    setNotificationTargetIP("");
    setNotificationConflictIP("");
    setNotificationSuggestedIP("");
    setNotificationMessage("");
    setNotificationError("");
    setNotificationSuccess("");
  };

  const handleDeviceRegistration = async (e) => {
    e.preventDefault();
    setRegistrationError("");
    setRegistrationSuccess("");

    // Validate form fields
    if (
      !deviceName.trim() ||
      !deviceMac.trim() ||
      !deviceDepartment.trim() ||
      !deviceOffice.trim()
    ) {
      setRegistrationError("All fields are required");
      return;
    }

    // Validate MAC address format (basic validation)
    const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
    if (!macRegex.test(deviceMac.trim())) {
      setRegistrationError(
        "Invalid MAC address format. Use format: XX:XX:XX:XX:XX:XX",
      );
      return;
    }

    // Store the device registration (in a real app, this would go to a database)
    const registeredDevice = {
      name: deviceName.trim(),
      mac: deviceMac.trim(),
      department: deviceDepartment.trim(),
      office: deviceOffice.trim(),
      registeredAt: new Date().toISOString(),
    };

    // Get existing registered devices from localStorage
    const existingDevices = JSON.parse(
      localStorage.getItem("registeredDevices") || "[]",
    );
    existingDevices.push(registeredDevice);
    localStorage.setItem("registeredDevices", JSON.stringify(existingDevices));

    // Save to MongoDB database
    try {
      const devicePayload = {
        macAddress: deviceMac.trim(),
        hostname: deviceName.trim(),
        deviceType: determinDeviceType(deviceMac.trim()),
        status: "unknown",
        os: "",
        manufacturer: determinManufacturer(deviceMac.trim()),
        metadata: {
          department: deviceDepartment.trim(),
          office: deviceOffice.trim(),
          registeredAt: new Date().toISOString(),
        }
      };

      const savedDevice = await createDevice(devicePayload);
      setRegisteredDevices((prev) => [...prev, savedDevice]);
      console.log("✅ Device saved to MongoDB:", savedDevice);

      try {
        await createUser({
          username: deviceName.trim(),
          password: deviceMac.trim(),
          email: `${deviceName.trim().toLowerCase().replace(/\s+/g, '_')}@device.local`,
          role: 'user',
        });
        console.log('✅ Device user created in database');
      } catch (userErr) {
        if (!userErr.message.includes('duplicate key')) {
          console.error('❌ Error creating device user:', userErr.message);
          setRegistrationError(`Device registered, but user creation failed: ${userErr.message}`);
          return;
        }
      }

      setRegistrationSuccess(
        `Device "${deviceName}" successfully registered and saved to database!`
      );
    } catch (err) {
      console.error("❌ Error saving device to database:", err.message);
      setRegistrationError(
        `Device registered locally but database error: ${err.message}`
      );
      return;
    }

    // Clear form and show success message
    setDeviceName("");
    setDeviceMac("");
    setDeviceDepartment("");
    setDeviceOffice("");
    setRegistrationSuccess(
      `Device "${deviceName}" has been successfully registered!`,
    );

    // Clear success message after 3 seconds
    setTimeout(() => {
      setRegistrationSuccess("");
    }, 3000);
  };

  const handleRemoveRecentDevice = (deviceMac) => {
    setRemovedRecentDeviceMacs((prev) => [
      ...prev,
      deviceMac.trim().toLowerCase(),
    ]);
  };

  const scanIpUsage = async () => {
    if (!networkInfo) {
      setIpUsageError(
        "Network information not available. Please scan the network first.",
      );
      return;
    }

    setIsScanningIps(true);
    setIpUsageError("");
    setIpUsageData([]);

    try {
      const response = await fetch("http://localhost:3001/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success) {
        const registeredList = await getDevices();
        setRegisteredDevices(registeredList);

        // Deduplicate devices by MAC address
        const uniqueDevices = data.devices.reduce((acc, device) => {
          const existingDevice = acc.find(d => d.mac.toLowerCase() === device.mac.toLowerCase());
          if (!existingDevice) {
            acc.push(device);
          }
          return acc;
        }, []);

        // Generate IP usage data for the entire network range
        const networkRange = networkInfo.networkRange;
        const usedIps = uniqueDevices.map(device => device.ip);
        const ipUsageList = [];

        // Create array for all IPs in the range (1-254)
        for (let i = 1; i <= 254; i++) {
          const ip = `${networkRange}.${i}`;
          const device = uniqueDevices.find(d => d.ip === ip);
          const registered = device ? registeredList.find(
            (reg) => reg.macAddress?.toLowerCase() === device.mac.toLowerCase(),
          ) : null;
          
          ipUsageList.push({
            ip: ip,
            status: device ? 'used' : 'available',
            device: device || null,
            mac: device ? device.mac : null,
            deviceType: device ? getDeviceType(device.mac) : null,
            isRegistered: Boolean(registered),
            registeredInfo: registered || null,
          });
        }

        setIpUsageData(ipUsageList);
      } else {
        setIpUsageError(data.error || "Failed to scan IP usage");
      }
    } catch {
      setIpUsageError(
        "Failed to scan IP usage. Make sure the server is running on port 3001.",
      );
    } finally {
      setIsScanningIps(false);
    }
  };

  const scanNetwork = async () => {
    setIsScanning(true);
    setError(null);
    setDevices([]);

    try {
      const response = await fetch("http://localhost:3001/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success) {
        const registeredList = await getDevices();
        setRegisteredDevices(registeredList);

        // Deduplicate devices by MAC address
        const uniqueDevices = data.devices.reduce((acc, device) => {
          const existingDevice = acc.find(
            (d) => d.mac.toLowerCase() === device.mac.toLowerCase(),
          );
          if (!existingDevice) {
            const registered = registeredList.find(
              (reg) => reg.macAddress?.toLowerCase() === device.mac.toLowerCase(),
            );
            acc.push({
              ...device,
              isRegistered: Boolean(registered),
              registeredInfo: registered || null,
            });
          }
          return acc;
        }, []);

        const ipGroups = data.devices.reduce((acc, device) => {
          const ip = device.ip || "Unknown";
          acc[ip] = acc[ip] || [];
          acc[ip].push(device);
          return acc;
        }, {});

        const conflicts = Object.entries(ipGroups)
          .filter(([, devicesWithSameIp]) => devicesWithSameIp.length > 1)
          .map(([ip, devicesWithSameIp]) => ({
            ip,
            devices: devicesWithSameIp.map((device) => {
              const registered = registeredList.find(
                (reg) => reg.macAddress?.toLowerCase() === device.mac.toLowerCase(),
              );
              return {
                ...device,
                isRegistered: Boolean(registered),
                registeredInfo: registered || null,
              };
            }),
          }));

        setIpConflicts(conflicts);
        setDevices(uniqueDevices);
        setScanResults(data);
      } else {
        setError(data.error || "Scan failed");
      }
    } catch {
      setError(
        "Failed to scan network. Make sure the server is running on port 3001.",
      );
    } finally {
      setIsScanning(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getDeviceType = (mac) => {
    if (mac === "This Device" || mac === "Unknown") return "unknown";

    const prefixes = {
      "00:1B:44": "apple",
      "28:CF:E9": "apple",
      "A4:C1:38": "apple",
      "40:A6:D9": "apple",
      "98:01:A7": "apple",
      "64:20:9F": "apple",
      "F0:18:98": "apple",
      "E8:50:8B": "apple",
      "00:17:F2": "apple",
      "00:16:CB": "apple",
      "00:14:51": "apple",
      "00:11:24": "apple",
      "00:0D:93": "apple",
      "00:0A:95": "apple",
      "00:05:02": "apple",
      "00:03:93": "apple",
      "00:00:00": "unknown",
    };

    for (let [prefix, manufacturer] of Object.entries(prefixes)) {
      if (mac.toUpperCase().startsWith(prefix.toUpperCase())) {
        return manufacturer.toLowerCase();
      }
    }

    return "unknown";
  };

  const determinDeviceType = (mac) => {
    return getDeviceType(mac);
  };

  const determinManufacturer = (mac) => {
    const deviceType = getDeviceType(mac);
    const manufacturerMap = {
      apple: "Apple",
      samsung: "Samsung",
      dell: "Dell",
      hp: "HP",
      asus: "ASUS",
      cisco: "Cisco",
      microsoft: "Microsoft",
      "raspberry pi": "Raspberry Pi",
      unknown: "Unknown",
    };
    return manufacturerMap[deviceType] || "Unknown";
  };

  const getRegisteredDevice = (mac) => {
    const dbDevice = registeredDevices.find(
      (device) => device.macAddress?.toLowerCase() === mac.toLowerCase(),
    );
    if (dbDevice) return dbDevice;

    const localRegisteredDevices = JSON.parse(
      localStorage.getItem("registeredDevices") || "[]",
    );
    return localRegisteredDevices.find(
      (device) => device.mac.toLowerCase() === mac.toLowerCase(),
    );
  };

  const getRegisteredDeviceName = (mac) => {
    const device = getRegisteredDevice(mac);
    if (!device) return null;
    return device.name || device.hostname || device.deviceName || null;
  };

  const validateIpAddress = (ip) => {
    if (!networkInfo) return false;
    
    const ipPattern = new RegExp(`^${networkInfo.networkRange}\\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$`);
    if (!ipPattern.test(ip)) {
      return false;
    }
    
    // Check if IP is not 0 or 255
    const lastOctet = parseInt(ip.split('.')[3]);
    return lastOctet > 0 && lastOctet < 255;
  };

  const openIpReassignModal = (device) => {
    setSelectedDevice(device);
    setNewIpAddress("");
    setIpReassignError("");
    setIpReassignSuccess("");
    setShowIpReassignModal(true);
  };

  const closeIpReassignModal = () => {
    setShowIpReassignModal(false);
    setSelectedDevice(null);
    setNewIpAddress("");
    setIpReassignError("");
    setIpReassignSuccess("");
  };

  const handleIpReassignment = () => {
    setIpReassignError("");
    setIpReassignSuccess("");

    // Validate new IP address
    if (!newIpAddress.trim()) {
      setIpReassignError("IP address is required");
      return;
    }

    if (!validateIpAddress(newIpAddress.trim())) {
      setIpReassignError(`Invalid IP address. Must be in range ${networkInfo.networkRange}.1 to ${networkInfo.networkRange}.254`);
      return;
    }

    // Check if IP is already in use
    const deviceWithNewIp = devices.find(device => 
      device.ip === newIpAddress.trim() && device.mac !== selectedDevice.mac
    );

    if (deviceWithNewIp) {
      setIpReassignError("This IP address is already assigned to another device");
      return;
    }

    // Update the device's IP address in the UI only
    const updatedDevices = devices.map(device => {
      if (device.mac === selectedDevice.mac) {
        return {
          ...device,
          ip: newIpAddress.trim(),
          lastSeen: new Date().toISOString()
        };
      }
      return device;
    });

    setDevices(updatedDevices);
    
    // Update IP usage data if available
    if (ipUsageData.length > 0) {
      const updatedIpUsage = ipUsageData.map(ipData => {
        if (ipData.ip === selectedDevice.ip) {
          return {
            ...ipData,
            status: 'available',
            device: null,
            mac: null,
            deviceType: null,
            isRegistered: null
          };
        }
        if (ipData.ip === newIpAddress.trim()) {
          return {
            ...ipData,
            status: 'used',
            device: selectedDevice,
            mac: selectedDevice.mac,
            deviceType: getDeviceType(selectedDevice.mac),
            isRegistered: getRegisteredDevice(selectedDevice.mac)
          };
        }
        return ipData;
      });
      setIpUsageData(updatedIpUsage);
    }

    setIpReassignSuccess(`IP address reassigned to ${newIpAddress.trim()}`);
    
    // Close modal after success
    setTimeout(() => {
      closeIpReassignModal();
    }, 2000);
  };

  const openNotificationModal = (device) => {
    setNotificationTargetIP(device.ip);
    setNotificationConflictIP(device.ip);
    setNotificationSuggestedIP("");
    setNotificationMessage("");
    setNotificationError("");
    setNotificationSuccess("");
    setShowNotificationModal(true);
  };

  const closeNotificationModal = () => {
    setShowNotificationModal(false);
    setNotificationTargetIP("");
    setNotificationConflictIP("");
    setNotificationSuggestedIP("");
    setNotificationMessage("");
    setNotificationError("");
    setNotificationSuccess("");
  };

  const handleSendNotification = async () => {
    setNotificationError("");
    setNotificationSuccess("");

    // Validate form fields
    if (!notificationTargetIP.trim() || !notificationSuggestedIP.trim()) {
      setNotificationError("Target IP and Suggested IP are required");
      return;
    }

    if (!validateIpAddress(notificationTargetIP.trim())) {
      setNotificationError(`Invalid target IP address. Must be in range ${networkInfo.networkRange}.1 to ${networkInfo.networkRange}.254`);
      return;
    }

    if (!validateIpAddress(notificationSuggestedIP.trim())) {
      setNotificationError(`Invalid suggested IP address. Must be in range ${networkInfo.networkRange}.1 to ${networkInfo.networkRange}.254`);
      return;
    }

    try {
      // Find the device MAC by IP from the discovered devices list
      const targetDevice = devices.find(d => d.ip === notificationTargetIP.trim());
      if (!targetDevice || !targetDevice.mac) {
        setNotificationError("Cannot find a registered device with that IP. Please scan the network and select a valid device.");
        return;
      }
      const deviceMacAddress = targetDevice.mac;
      
      // Send notification to backend (which will store it in the database)
      const response = await fetch("http://localhost:3002/api/send-notification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          deviceMacAddress,
          targetIP: notificationTargetIP.trim(),
          conflictIP: notificationConflictIP.trim(),
          suggestedIP: notificationSuggestedIP.trim(),
          message: notificationMessage.trim(),
          notificationType: 'ip-conflict',
          severity: 'high'
        }),
      });

      const data = await response.json();

      if (data.success) {
        setNotificationSuccess("IP conflict notification sent successfully!");
        
        // Close modal after success
        setTimeout(() => {
          closeNotificationModal();
        }, 2000);
      } else {
        setNotificationError(data.error || "Failed to send notification");
      }
    } catch {
      setNotificationError("Failed to send notification. Make sure the user server is running on port 3002.");
    }
  };

  const handleAutoResolveConflicts = async () => {
    try {
      const response = await fetch("http://localhost:3003/api/auto-resolve-conflicts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          devices: devices,
          registeredDevices: devices
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (data.conflicts.length > 0) {
          // Update only the reassigned devices in the devices array
          setDevices(prevDevices => 
            prevDevices.map(device => {
              const reassignedConflict = data.conflicts.find(conflict => conflict.device.mac === device.mac);
              if (reassignedConflict) {
                return {
                  ...device,
                  ip: reassignedConflict.newIP,
                  lastSeen: reassignedConflict.device.lastSeen
                };
              }
              return device;
            })
          );
          
          // Show success message
          alert(data.message);
          
          // Refresh IP usage data if available
          if (ipUsageData.length > 0) {
            await handleIpUsageScan();
          }
        } else {
          alert("No IP conflicts found or no registered devices in conflicts.");
        }
      } else {
        alert(data.error || "Failed to auto-resolve conflicts");
      }
    } catch {
      alert("Failed to auto-resolve conflicts. Make sure the user server is running on port 3002.");
    }
  };

  // Show login form if not authenticated
  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo">
              <img
                src="/src/assets/NRZ IP Sentinel logo design.png"
                alt="NRZ IP Sentinel"
              />
            </div>
            <h1>Automated IP Address and Network Monitoring System</h1>
            <p>Please login to access the system</p>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </div>

            {loginError && <div className="login-error">{loginError}</div>}

            <button type="submit" className="login-button">
              Login
            </button>
          </form>
        </div>
      </div>
    );
  }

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
          <span className="navbar-title">IP Monitoring System</span>
        </div>
        <div className="navbar-nav">
          <button
            className={`nav-button ${currentPage === "scanner" ? "active" : ""}`}
            onClick={() => setCurrentPage("scanner")}
          >
            Network Scanner
          </button>
          <button
            className={`nav-button ${currentPage === "register" ? "active" : ""}`}
            onClick={() => setCurrentPage("register")}
          >
            Device Registration
          </button>
          <button
            className={`nav-button ${currentPage === "ip-usage" ? "active" : ""}`}
            onClick={() => setCurrentPage("ip-usage")}
          >
            IP Usage
          </button>
          <button
            className={`nav-button ${currentPage === "conflict-report" ? "active" : ""}`}
            onClick={() => setCurrentPage("conflict-report")}
          >
            IP Conflict Report
            {ipConflicts.length > 0 && (
              <span className="nav-badge">!</span>
            )}
          </button>
          <button
            className={`nav-button ${currentPage === "devices" ? "active" : ""}`}
            onClick={() => setCurrentPage("devices")}
          >
            Registered Devices
          </button>
        </div>
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </nav>

      {/* Content based on current page */}
      {currentPage === "scanner" && (
        <div className="network-scanner">
          <div className="scanner-header">
            <div className="scanner-title">
              <h1>Automated IP Address and Network Monitoring System</h1>
              <p className="network-name">Network Scan</p>
              {networkInfo && (
                <p className="network-info">
                  Network Range: {networkInfo.networkRange}.x | Your IP:{" "}
                  {networkInfo.localIP}
                </p>
              )}
            </div>
          </div>

          <div className="scanner-controls">
            <button
              className={`scan-button ${isScanning ? "scanning" : ""}`}
              onClick={scanNetwork}
              disabled={isScanning}
            >
              {isScanning ? (
                <>
                  <span className="spinner"></span>
                  Scanning Network...
                </>
              ) : (
                "Start Network Scan"
              )}
            </button>
          </div>

          {error && (
            <div className="error-message">
              <strong>Error:</strong> {error}
            </div>
          )}

          {scanResults && (
            <div className="scan-summary">
              <div className="summary-stats">
                <div className="stat">
                  <span className="stat-number">
                    {scanResults.totalDevices}
                  </span>
                  <span className="stat-label">Devices Found</span>
                </div>
                <div className="stat">
                  <span className="stat-number">
                    {scanResults.networkRange}
                  </span>
                  <span className="stat-label">Network Range</span>
                </div>
                <div className="stat">
                  <span className="stat-number">
                    {formatDate(scanResults.scanTime)}
                  </span>
                  <span className="stat-label">Last Scan</span>
                </div>
              </div>
            </div>
          )}

          {devices.length > 0 && (
            <div className="devices-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 className="section-title">Discovered Devices ({devices.length})</h3>
                <button
                  className="scan-button"
                  style={{ 
                    background: 'linear-gradient(135deg, #27ae60, #229954)',
                    fontSize: '0.9rem',
                    padding: '10px 20px',
                    cursor: 'default',
                    opacity: 0.85,
                  }}
                >
                  🤖 Auto-Resolve Conflicts
                </button>
              </div>
              <div className="devices-grid">
                {devices.map((device, index) => (
                  <div key={index} className="device-card">
                    <div className="device-header">
                      <div className="device-icon">
                        {getDeviceType(device.mac) === "apple" && "🍎"}
                        {getDeviceType(device.mac) === "samsung" && "📱"}
                        {getDeviceType(device.mac) === "dell" && "💻"}
                        {getDeviceType(device.mac) === "hp" && "🖥️"}
                        {getDeviceType(device.mac) === "asus" && "🎮"}
                        {getDeviceType(device.mac) === "cisco" && "🌐"}
                        {getDeviceType(device.mac) === "microsoft" && "🪟"}
                        {getDeviceType(device.mac) === "raspberry pi" && "🍓"}
                        {getDeviceType(device.mac) === "unknown" && "📡"}
                      </div>
                      <div className="device-status online"></div>
                    </div>
                    <div className="device-info">
                      <div className="device-name">
                        {getRegisteredDeviceName(device.mac) || getDeviceType(device.mac)}
                      </div>
                      {getRegisteredDeviceName(device.mac) && (
                        <div className="device-registered-label">
                          Registered device
                        </div>
                      )}
                      <div className="device-details">
                        <div className="device-ip">{device.ip}</div>
                        <div className="device-mac">{device.mac}</div>
                        <div className="device-time">
                          Last seen: {formatDate(device.lastSeen)}
                        </div>
                      </div>
                      <div className="device-actions">
                        <button 
                          onClick={() => openNotificationModal(device)}
                          className="ip-reassign-button"
                          title="Send IP Conflict Notification"
                          style={{ background: 'linear-gradient(135deg, #e74c3c, #c0392b)' }}
                        >
                          📧 Send Notification
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Device Registration Section */}
      {currentPage === "conflict-report" && (
        <div className="device-registration">
          <div className="section-header">
            <h2>IP Conflict Report</h2>
            <p>Review current IP conflict alerts and devices that require attention.</p>
          </div>

          <div className="registered-devices">
            <div className="registered-devices-header">
              <h3>Conflict Report</h3>
            </div>
            {ipConflicts.length === 0 ? (
              <div className="devices-view-cleared">
                <p>
                  There are currently no IP conflicts detected. Run the network scan
                  and return here to view conflicts if any are found.
                </p>
              </div>
            ) : (
              <div className="devices-list">
                {ipConflicts.map((conflict) => (
                  <div key={conflict.ip} className="registered-device-card">
                    <div className="device-info">
                      <h4>Conflict: {conflict.ip}</h4>
                      <p>
                        {conflict.devices.length} devices are using this same IP.
                      </p>
                      {conflict.devices.map((device, index) => (
                        <div key={`${conflict.ip}-${device.mac}-${index}`}>
                          <p>
                            <strong>Name:</strong> {device.hostname || device.name || 'Unknown'}
                          </p>
                          <p>
                            <strong>MAC:</strong> {device.mac}
                          </p>
                          <p>
                            <strong>Registered:</strong> {device.isRegistered ? 'Yes' : 'No'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {currentPage === "device-registration" && (
        <div className="device-registration">
          <div className="section-header">
            <h2>Device Registration</h2>
            <p>Register devices for better network management and automatic IP conflict resolution</p>
          </div>

          <div className="registration-form">
            <h3>Register New Device</h3>
            <form onSubmit={handleDeviceRegistration}>
              <div className="form-group">
                <label htmlFor="deviceName">Device Name</label>
                <input
                  type="text"
                  id="deviceName"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="e.g., John's Laptop"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="deviceMac">MAC Address</label>
                <input
                  type="text"
                  id="deviceMac"
                  value={deviceMac}
                  onChange={(e) => setDeviceMac(e.target.value)}
                  placeholder="e.g., 00:1B:44:11:3A:B7"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="deviceDepartment">Department</label>
                <select
                  id="deviceDepartment"
                  value={deviceDepartment}
                  onChange={(e) => setDeviceDepartment(e.target.value)}
                  required
                >
                  <option value="">Select Department</option>
                  <option value="IT">IT</option>
                  <option value="HR">HR</option>
                  <option value="Finance">Finance</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Operations">Operations</option>
                  <option value="Sales">Sales</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="deviceOffice">Office Location</label>
                <select
                  id="deviceOffice"
                  value={deviceOffice}
                  onChange={(e) => setDeviceOffice(e.target.value)}
                  required
                >
                  <option value="">Select Office</option>
                  <option value="Main Office">Main Office</option>
                  <option value="Branch Office A">Branch Office A</option>
                  <option value="Branch Office B">Branch Office B</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>

              <button type="submit" className="register-button">
                Register Device
              </button>
            </form>

            {registrationError && (
              <div className="registration-error">
                {registrationError}
              </div>
            )}

            {registrationSuccess && (
              <div className="registration-success">
                {registrationSuccess}
              </div>
            )}
          </div>

          {devices.length > 0 && (
            <div className="registered-devices">
              <h3>Registered Devices</h3>
              <div className="devices-grid">
                {devices.filter(device => devices.some(reg => reg.mac === device.mac)).map((device, index) => (
                  <div key={index} className="device-card">
                    <div className="device-header">
                      <div className="device-icon">
                        {getDeviceType(device.mac) === "apple" && "🍎"}
                        {getDeviceType(device.mac) === "samsung" && "📱"}
                        {getDeviceType(device.mac) === "dell" && "💻"}
                        {getDeviceType(device.mac) === "hp" && "🖥️"}
                        {getDeviceType(device.mac) === "asus" && "🎮"}
                        {getDeviceType(device.mac) === "cisco" && "🌐"}
                        {getDeviceType(device.mac) === "microsoft" && "🪟"}
                        {getDeviceType(device.mac) === "raspberry pi" && "🍓"}
                        {getDeviceType(device.mac) === "unknown" && "📡"}
                      </div>
                      <div className="device-status online"></div>
                    </div>

                    <div className="device-info">
                      <div className="device-ip">{device.ip}</div>
                      <div className="device-mac">{device.mac}</div>
                      <div className="device-type">
                        {(() => {
                          const registeredDevice = getRegisteredDevice(
                            device.mac,
                          );
                          if (registeredDevice) {
                            return `${registeredDevice.name} (Registered)`;
                          }
                          return getDeviceType(device.mac);
                        })()}
                      </div>
                      {device.isCurrentDevice && (
                        <div className="device-badge">This Device</div>
                      )}
                      {getRegisteredDevice(device.mac) && (
                        <div className="device-badge registered-badge">
                          Registered
                        </div>
                      )}
                    </div>

                    <div className="device-footer">
                      <div className="last-seen">
                        Last seen: {formatDate(device.lastSeen)}
                      </div>
                      <div className="device-actions">
                        <button 
                          onClick={() => openIpReassignModal(device)}
                          className="ip-reassign-button"
                          title="Reassign IP Address"
                        >
                          🔄 Reassign IP
                        </button>
                        <button 
                          onClick={() => openNotificationModal(device)}
                          className="ip-reassign-button"
                          title="Send IP Conflict Notification"
                          style={{ marginLeft: '10px', background: 'linear-gradient(135deg, #e74c3c, #c0392b)' }}
                        >
                          📧 Send Notification
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="instructions">
            <h3>How to Use:</h3>
            <ul>
              <li>
                Click "Start Network Scan" to discover all devices on your
                network
              </li>
              <li>
                The scan will check all IP addresses in your network range
              </li>
              <li>
                Device information includes IP address, MAC address, and device
                type
              </li>
              <li>Scanning may take a few minutes depending on network size</li>
            </ul>
          </div>
        </div>
      )}

      {currentPage === "register" && (
        // Device Registration Page
        <div className="device-registration">
          <div className="registration-header">
            <h1>Device Registration</h1>
            <p>Register a new device to the network monitoring system</p>
          </div>

          <div className="registration-form-container">
            <form
              onSubmit={handleDeviceRegistration}
              className="registration-form"
            >
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="deviceName">Device Name</label>
                  <input
                    type="text"
                    id="deviceName"
                    value={deviceName}
                    onChange={(e) => setDeviceName(e.target.value)}
                    placeholder="Enter device name (e.g., Laptop-001)"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="deviceMac">MAC Address</label>
                  <input
                    type="text"
                    id="deviceMac"
                    value={deviceMac}
                    onChange={(e) => setDeviceMac(e.target.value)}
                    placeholder="XX:XX:XX:XX:XX:XX"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="deviceDepartment">Department</label>
                  <select
                    id="deviceDepartment"
                    value={deviceDepartment}
                    onChange={(e) => setDeviceDepartment(e.target.value)}
                    required
                  >
                    <option value="">Select Department</option>
                    <option value="IT">IT (Information Technology)</option>
                    <option value="HR">HR (Human Resources)</option>
                    <option value="Finance">Finance</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Sales">Sales</option>
                    <option value="Operations">Operations</option>
                    <option value="Customer Service">Customer Service</option>
                    <option value="Research & Development">
                      Research & Development
                    </option>
                    <option value="Legal">Legal</option>
                    <option value="Administration">Administration</option>
                    <option value="Accounting">Accounting</option>
                    <option value="Procurement">Procurement</option>
                    <option value="Quality Assurance">Quality Assurance</option>
                    <option value="Logistics">Logistics</option>
                    <option value="Security">Security</option>
                    <option value="Training">Training</option>
                    <option value="Facilities">Facilities</option>
                    <option value="Compliance">Compliance</option>
                    <option value="Public Relations">Public Relations</option>
                    <option value="Business Development">
                      Business Development
                    </option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="deviceOffice">Office Number</label>
                  <input
                    type="text"
                    id="deviceOffice"
                    value={deviceOffice}
                    onChange={(e) => setDeviceOffice(e.target.value)}
                    placeholder="Enter office number (e.g., 101, A-205)"
                    required
                  />
                </div>
              </div>

              {registrationError && (
                <div className="registration-error">{registrationError}</div>
              )}

              {registrationSuccess && (
                <div className="registration-success">
                  {registrationSuccess}
                </div>
              )}

              <button type="submit" className="register-button">
                Register Device
              </button>
            </form>
          </div>

          <div className="registered-devices">
            <div className="registered-devices-header">
              <h3>Recently Registered Devices</h3>
              <button
                className="clear-view-button"
                onClick={() => setHideRecentRegisteredDevices(true)}
              >
                Clear View
              </button>
            </div>
            {hideRecentRegisteredDevices ? (
              <div className="devices-view-cleared">
                <p>
                  Recent registered devices are hidden in the current view.
                  This does not delete them from the database or local storage.
                </p>
                <button
                  className="restore-view-button"
                  onClick={() => setHideRecentRegisteredDevices(false)}
                >
                  Restore View
                </button>
              </div>
            ) : (
              <div className="devices-list">
                {JSON.parse(localStorage.getItem("registeredDevices") || "[]")
                  .slice(-5)
                  .reverse()
                  .filter((device) =>
                    !removedRecentDeviceMacs.includes(
                      device.mac?.toLowerCase?.() || "",
                    ),
                  )
                  .map((device, index) => (
                    <div key={index} className="registered-device-card">
                      <div className="device-info">
                        <h4>{device.name}</h4>
                        <p>
                          <strong>MAC:</strong> {device.mac}
                        </p>
                        <p>
                          <strong>Department:</strong> {device.department}
                        </p>
                        <p>
                          <strong>Office:</strong> {device.office}
                        </p>
                        <p>
                          <strong>Registered:</strong>{" "}
                          {new Date(device.registeredAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="device-actions">
                        <button
                          onClick={() => handleRemoveRecentDevice(device.mac)}
                          className="remove-button"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {currentPage === "devices" && (
        <div className="devices-list-container">
          <div className="devices-header">
            <h1>Registered Devices</h1>
            <p>View all devices registered in the system</p>
            <button
              className="refresh-button"
              onClick={fetchRegisteredDevices}
            >
              Refresh List
            </button>
          </div>

          {registeredDevices.length === 0 ? (
            <div className="empty-devices">
              <h3>No Registered Devices</h3>
              <p>There are currently no devices registered in the system.</p>
            </div>
          ) : (
            <div className="devices-grid">
              <table className="devices-table">
                <thead>
                  <tr>
                    <th>Device Name</th>
                    <th>MAC Address</th>
                    <th>IP Address</th>
                    <th>Device Type</th>
                    <th>Status</th>
                    <th>Department</th>
                    <th>Office</th>
                    <th>Registered At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {registeredDevices.map((device) => (
                    <tr key={device._id || device.macAddress}>
                      <td>{device.hostname || 'N/A'}</td>
                      <td><code>{device.macAddress || 'N/A'}</code></td>
                      <td><code>{device.ipAddress || 'N/A'}</code></td>
                      <td>{device.deviceType || 'Unknown'}</td>
                      <td>
                        <span className={`status-badge ${device.status || 'unknown'}`}>
                          {device.status || 'Unknown'}
                        </span>
                      </td>
                      <td>{device.metadata?.department || '—'}</td>
                      <td>{device.metadata?.office || '—'}</td>
                      <td>
                        {device.createdAt
                          ? new Date(device.createdAt).toLocaleDateString()
                          : 'N/A'}
                      </td>
                      <td>
                        <button
                          className="delete-device-btn"
                          onClick={() => {
                            if (window.confirm(`Delete device ${device.hostname}?`)) {
                              deleteDevice(device.macAddress)
                                .then(() => {
                                  setRegisteredDevices((prev) =>
                                    prev.filter((d) => d.macAddress !== device.macAddress)
                                  );
                                })
                                .catch((err) => {
                                  alert(`Error deleting device: ${err.message}`);
                                });
                            }
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {currentPage === "ip-usage" && (
        // IP Usage Page
        <div className="ip-usage">
          <div className="ip-usage-header">
            <h1>IP Address Usage</h1>
            <p>
              View all IP addresses in your network and their current status
            </p>
          </div>

          <div className="ip-usage-controls">
            <button
              className={`scan-button ${isScanningIps ? "scanning" : ""}`}
              onClick={scanIpUsage}
              disabled={isScanningIps}
            >
              {isScanningIps ? (
                <>
                  <span className="spinner"></span>
                  Scanning IP Usage...
                </>
              ) : (
                "Scan IP Usage"
              )}
            </button>
          </div>

          {ipUsageError && (
            <div className="error-message">
              <strong>Error:</strong> {ipUsageError}
            </div>
          )}

          {ipUsageData.length > 0 && (
            <div className="ip-usage-stats">
              <div className="usage-summary">
                <div className="stat-card used">
                  <h3>Used IPs</h3>
                  <div className="stat-number">
                    {ipUsageData.filter((ip) => ip.status === "used").length}
                  </div>
                </div>
                <div className="stat-card available">
                  <h3>Available IPs</h3>
                  <div className="stat-number">
                    {
                      ipUsageData.filter((ip) => ip.status === "available")
                        .length
                    }
                  </div>
                </div>
                <div className="stat-card total">
                  <h3>Total IPs</h3>
                  <div className="stat-number">{ipUsageData.length}</div>
                </div>
              </div>
            </div>
          )}

          {ipUsageData.length > 0 && (
            <div className="ip-usage-grid">
              <h2>IP Address Status</h2>
              <div className="ip-grid">
                {ipUsageData.map((ipData, index) => (
                  <div
                    key={index}
                    className={`ip-card ${ipData.status === "used" ? "used" : "available"}`}
                  >
                    <div className="ip-address">{ipData.ip}</div>
                    <div className="ip-status">
                      {ipData.status === "used" ? (
                        <>
                          <span className="status-indicator used"></span>
                          <span>In Use</span>
                        </>
                      ) : (
                        <>
                          <span className="status-indicator available"></span>
                          <span>Available</span>
                        </>
                      )}
                    </div>
                    {ipData.device && (
                      <div className="device-info">
                        <div className="device-mac">{ipData.mac}</div>
                        <div className="device-type">
                          {ipData.isRegistered
                            ? `${ipData.isRegistered.name} (Registered)`
                            : ipData.deviceType}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {ipUsageData.length === 0 && !isScanningIps && (
            <div className="empty-state">
              <h3>No IP Usage Data</h3>
              <p>
                Click "Scan IP Usage" to see the current status of all IP
                addresses in your network.
              </p>
            </div>
          )}
        </div>
      )}

      {/* IP Reassignment Modal */}
      {showIpReassignModal && selectedDevice && (
        <div className="modal-overlay">
          <div className="ip-reassign-modal">
            <div className="modal-header">
              <h3>Reassign IP Address</h3>
              <button onClick={closeIpReassignModal} className="modal-close">
                ✕
              </button>
            </div>
            
            <div className="modal-content">
              <div className="device-summary">
                <h4>Device Information</h4>
                <div className="device-details">
                  <p><strong>Device:</strong> {
                    getRegisteredDevice(selectedDevice.mac) 
                      ? getRegisteredDevice(selectedDevice.mac).name 
                      : getDeviceType(selectedDevice.mac)
                  }</p>
                  <p><strong>Current IP:</strong> {selectedDevice.ip}</p>
                  <p><strong>MAC Address:</strong> {selectedDevice.mac}</p>
                </div>
              </div>

              <div className="ip-input-section">
                <label htmlFor="newIpAddress">New IP Address</label>
                <input
                  type="text"
                  id="newIpAddress"
                  value={newIpAddress}
                  onChange={(e) => setNewIpAddress(e.target.value)}
                  placeholder={`e.g., ${networkInfo?.networkRange || '192.168.1'}.50`}
                  className="ip-input"
                />
                <small className="ip-hint">
                  Enter an IP address in the range {networkInfo?.networkRange || '192.168.1'}.1 to {networkInfo?.networkRange || '192.168.1'}.254
                </small>
              </div>

              {ipReassignError && (
                <div className="ip-reassign-error">
                  {ipReassignError}
                </div>
              )}

              {ipReassignSuccess && (
                <div className="ip-reassign-success">
                  {ipReassignSuccess}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button onClick={closeIpReassignModal} className="cancel-button">
                Cancel
              </button>
              <button 
                onClick={handleIpReassignment} 
                className="reassign-button"
                disabled={!newIpAddress.trim()}
              >
                Reassign IP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IP Conflict Notification Modal */}
      {showNotificationModal && (
        <div className="modal-overlay">
          <div className="ip-reassign-modal">
            <div className="modal-header">
              <h3>Send IP Conflict Notification</h3>
              <button onClick={closeNotificationModal} className="modal-close">
                ✕
              </button>
            </div>
            
            <div className="modal-content">
              <div className="device-summary">
                <h4>Target Device</h4>
                <div className="device-details">
                  <p><strong>Target IP:</strong> {notificationTargetIP}</p>
                  <p><strong>Conflict IP:</strong> {notificationConflictIP}</p>
                </div>
              </div>

              <div className="ip-input-section">
                <label htmlFor="suggestedIP">Suggested New IP Address</label>
                <input
                  type="text"
                  id="suggestedIP"
                  value={notificationSuggestedIP}
                  onChange={(e) => setNotificationSuggestedIP(e.target.value)}
                  placeholder={`e.g., ${networkInfo?.networkRange || '192.168.1'}.50`}
                  className="ip-input"
                />
                <small className="ip-hint">
                  Enter an available IP address in the range {networkInfo?.networkRange || '192.168.1'}.1 to {networkInfo?.networkRange || '192.168.1'}.254
                </small>
              </div>

              <div className="ip-input-section">
                <label htmlFor="customMessage">Custom Message (Optional)</label>
                <textarea
                  id="customMessage"
                  value={notificationMessage}
                  onChange={(e) => setNotificationMessage(e.target.value)}
                  placeholder="Enter a custom message for the user..."
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: '2px solid #e1e8ed',
                    borderRadius: '10px',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    transition: 'all 0.3s ease'
                  }}
                />
              </div>

              {notificationError && (
                <div className="ip-reassign-error">
                  {notificationError}
                </div>
              )}

              {notificationSuccess && (
                <div className="ip-reassign-success">
                  {notificationSuccess}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button onClick={closeNotificationModal} className="cancel-button">
                Cancel
              </button>
              <button 
                onClick={handleSendNotification} 
                className="reassign-button"
                disabled={!notificationSuggestedIP.trim()}
                style={{ background: 'linear-gradient(135deg, #e74c3c, #c0392b)' }}
              >
                Send Notification
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
