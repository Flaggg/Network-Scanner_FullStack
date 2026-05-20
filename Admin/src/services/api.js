// API Service for backend communication
const API_BASE_URL = "http://localhost:3001/api";

// ============= USERS =============
export const createUser = async (userData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.user;
  } catch (err) {
    throw new Error(err.message);
  }
};

export const getUsers = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/users`);
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.users;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ============= NETWORKS =============
export const createNetwork = async (networkData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/networks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(networkData),
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.network;
  } catch (err) {
    throw new Error(err.message);
  }
};

export const getNetworks = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/networks`);
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.networks;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ============= DEVICES =============
export const createDevice = async (deviceData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/devices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(deviceData),
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      throw new Error(`Unexpected response from server: ${text}`);
    }

    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }
    if (!data.success) {
      throw new Error(data.error || 'Unknown server error');
    }
    return data.device;
  } catch (err) {
    throw new Error(err.message);
  }
};

export const getDevices = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/devices`);
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.devices;
  } catch (err) {
    throw new Error(err.message);
  }
};

export const deleteDevice = async (macAddress) => {
  try {
    const response = await fetch(`${API_BASE_URL}/devices/${encodeURIComponent(macAddress)}`, {
      method: 'DELETE'
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error || 'Failed to delete device');
    return data.device;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ============= SCANS =============
export const createScan = async (scanData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scanData),
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.scan;
  } catch (err) {
    throw new Error(err.message);
  }
};

export const getScans = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/scans`);
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.scans;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ============= SCAN RESULTS =============
export const createScanResult = async (resultData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/scan-results`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(resultData),
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.result;
  } catch (err) {
    throw new Error(err.message);
  }
};

export const getScanResults = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/scan-results`);
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.results;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ============= ALERTS =============
export const createAlert = async (alertData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(alertData),
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.alert;
  } catch (err) {
    throw new Error(err.message);
  }
};

export const getAlerts = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts`);
    const data = await response.json();
    if (!data.success) throw new Error(data.error);
    return data.alerts;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ============= HEALTH CHECK =============
export const checkServerHealth = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    const data = await response.json();
    return data.success;
  } catch (err) {
    return false;
  }
};
