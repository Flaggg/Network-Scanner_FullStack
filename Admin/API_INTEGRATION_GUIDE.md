# Admin Panel API Integration Guide

## Overview

The Admin panel is now fully integrated with the MongoDB backend API. All data is stored and retrieved from the database.

## Setup Instructions

### 1. Backend Requirements

- Backend must be running on `http://localhost:3001`
- MongoDB Atlas connection must be active
- All models and routes are configured

### 2. Available Components

#### **UserManagement.jsx**

Manage admin and user accounts

- Create new users with username, password, email, and role
- View all registered users
- User roles: `admin` or `user`

**Usage:**

```jsx
import UserManagement from "./components/UserManagement";

<UserManagement />;
```

#### **NetworkManagement.jsx**

Manage networks to be scanned

- Add new networks with CIDR notation (e.g., 192.168.1.0/24)
- Specify subnet masks
- Add descriptions for network identification
- View all configured networks

**Usage:**

```jsx
import NetworkManagement from "./components/NetworkManagement";

<NetworkManagement />;
```

#### **DeviceManagement.jsx**

Manage discovered devices

- Register devices with IP address, MAC address, hostname
- Set device types (Laptop, Desktop, Server, Printer, Router, etc.)
- Track device status (Online, Offline, Unknown)
- Store OS and manufacturer information

**Usage:**

```jsx
import DeviceManagement from "./components/DeviceManagement";

<DeviceManagement />;
```

#### **ScanManagement.jsx**

Configure and track network scans

- Create scan jobs with different scan types (Quick, Full, Custom)
- Link scans to specific networks
- Set up recurring scans (Daily, Weekly, Monthly)
- Track scan status (Pending, Running, Completed, Failed)

**Usage:**

```jsx
import ScanManagement from "./components/ScanManagement";

<ScanManagement />;
```

#### **AlertManagement.jsx**

Manage security alerts

- Create alerts with different severity levels (Low, Medium, High, Critical)
- Track alert status (New, Acknowledged, Resolved)
- View all alerts with timestamps

**Usage:**

```jsx
import AlertManagement from "./components/AlertManagement";

<AlertManagement />;
```

### 3. API Service Functions

The `services/api.js` file provides all API functions. Import and use them:

```javascript
import {
  createUser,
  getUsers,
  createNetwork,
  getNetworks,
  createDevice,
  getDevices,
  createScan,
  getScans,
  createScanResult,
  getScanResults,
  createAlert,
  getAlerts,
  checkServerHealth,
} from "./services/api";

// Example Usage
const users = await getUsers();
const newNetwork = await createNetwork({
  name: "Office Network",
  networkRange: "192.168.1.0/24",
  subnetMask: "255.255.255.0",
  description: "Main office network",
  createdBy: "admin_id",
});
```

### 4. User Context

The `UserContext.jsx` provides user authentication state management:

```javascript
import { useUser } from "./context/UserContext";

function MyComponent() {
  const { currentUser, isAuthenticated, login, logout } = useUser();

  return (
    <div>
      {isAuthenticated ? (
        <p>Welcome, {currentUser.username}</p>
      ) : (
        <p>Please log in</p>
      )}
    </div>
  );
}
```

### 5. Integrating Components into App.jsx

Example of adding components to your main App:

```jsx
import UserManagement from "./components/UserManagement";
import NetworkManagement from "./components/NetworkManagement";
import DeviceManagement from "./components/DeviceManagement";
import ScanManagement from "./components/ScanManagement";
import AlertManagement from "./components/AlertManagement";

function App() {
  const [activeTab, setActiveTab] = useState("users");

  return (
    <div>
      <nav>
        <button onClick={() => setActiveTab("users")}>Users</button>
        <button onClick={() => setActiveTab("networks")}>Networks</button>
        <button onClick={() => setActiveTab("devices")}>Devices</button>
        <button onClick={() => setActiveTab("scans")}>Scans</button>
        <button onClick={() => setActiveTab("alerts")}>Alerts</button>
      </nav>

      {activeTab === "users" && <UserManagement />}
      {activeTab === "networks" && <NetworkManagement />}
      {activeTab === "devices" && <DeviceManagement />}
      {activeTab === "scans" && <ScanManagement />}
      {activeTab === "alerts" && <AlertManagement />}
    </div>
  );
}
```

## Database Schema

### User

- `username` - Unique username
- `password` - User password
- `email` - Unique email
- `role` - "admin" or "user"

### Network

- `name` - Network name
- `networkRange` - CIDR notation (e.g., 192.168.1.0/24)
- `subnetMask` - Subnet mask
- `description` - Optional description
- `createdBy` - Reference to User

### Device

- `ipAddress` - Unique IP address
- `macAddress` - Optional MAC address
- `hostname` - Device hostname
- `deviceType` - Type of device
- `status` - "online", "offline", or "unknown"
- `os` - Operating system
- `manufacturer` - Device manufacturer
- `network` - Reference to Network

### Scan

- `name` - Scan name
- `network` - Reference to Network
- `scanType` - "quick", "full", or "custom"
- `status` - "pending", "running", "completed", or "failed"
- `startTime` - Scan start time
- `endTime` - Scan end time
- `createdBy` - Reference to User
- `schedule` - Recurring scan configuration

### ScanResult

- `scan` - Reference to Scan
- `device` - Reference to Device
- `openPorts` - Array of open port numbers
- `services` - Array of detected services
- `vulnerabilities` - Array of found vulnerabilities
- `findings` - General findings text
- `severity` - "low", "medium", "high", or "critical"

### Alert

- `title` - Alert title
- `message` - Alert message
- `device` - Reference to Device (optional)
- `scan` - Reference to Scan (optional)
- `severity` - "low", "medium", "high", or "critical"
- `status` - "new", "acknowledged", or "resolved"

## Troubleshooting

1. **Backend Connection Failed**
   - Ensure backend is running: `npm start` in the backend folder
   - Check MongoDB Atlas connection string

2. **CORS Errors**
   - CORS is enabled on the backend
   - Ensure backend is listening on port 3001

3. **Database Not Saving**
   - Check MongoDB Atlas credentials
   - Verify network access is allowed in Atlas security settings

## Next Steps

1. Integrate these components into your main App.jsx
2. Add authentication/login functionality
3. Create dashboards to visualize scan results
4. Add more advanced filtering and search capabilities
5. Implement real-time notifications for alerts
