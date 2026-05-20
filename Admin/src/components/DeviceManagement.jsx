import React, { useState, useEffect } from "react";
import { createDevice, getDevices } from "../services/api";

const DeviceManagement = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    ipAddress: "",
    macAddress: "",
    hostname: "",
    deviceType: "",
    status: "unknown",
    os: "",
    manufacturer: "",
    network: "",
  });

  const loadDevices = async () => {
    try {
      setLoading(true);
      const data = await getDevices();
      setDevices(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
  }, []);

  const handleCreateDevice = async (e) => {
    e.preventDefault();
    if (!formData.ipAddress) {
      setError("IP Address is required");
      return;
    }

    try {
      setLoading(true);
      const newDevice = await createDevice(formData);
      setDevices([...devices, newDevice]);
      setFormData({
        ipAddress: "",
        macAddress: "",
        hostname: "",
        deviceType: "",
        status: "unknown",
        os: "",
        manufacturer: "",
        network: "",
      });
      setShowForm(false);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Device Management</h2>

      {error && <div style={{ color: "red", padding: "10px", marginBottom: "10px" }}>{error}</div>}

      <button
        onClick={() => setShowForm(!showForm)}
        style={{ marginBottom: "20px", padding: "10px 20px", cursor: "pointer" }}
      >
        {showForm ? "Cancel" : "Add New Device"}
      </button>

      {showForm && (
        <form onSubmit={handleCreateDevice} style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "15px" }}>
          <div style={{ marginBottom: "10px" }}>
            <label>IP Address: </label>
            <input
              type="text"
              value={formData.ipAddress}
              onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
              placeholder="192.168.1.100"
              required
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>MAC Address: </label>
            <input
              type="text"
              value={formData.macAddress}
              onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })}
              placeholder="00:1A:2B:3C:4D:5E"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Hostname: </label>
            <input
              type="text"
              value={formData.hostname}
              onChange={(e) => setFormData({ ...formData, hostname: e.target.value })}
              placeholder="device-name"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Device Type: </label>
            <select 
              value={formData.deviceType}
              onChange={(e) => setFormData({ ...formData, deviceType: e.target.value })}
            >
              <option value="">Select Type</option>
              <option value="laptop">Laptop</option>
              <option value="desktop">Desktop</option>
              <option value="server">Server</option>
              <option value="printer">Printer</option>
              <option value="router">Router</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Status: </label>
            <select 
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="unknown">Unknown</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
            </select>
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>OS: </label>
            <input
              type="text"
              value={formData.os}
              onChange={(e) => setFormData({ ...formData, os: e.target.value })}
              placeholder="Windows 10, Linux, macOS"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Manufacturer: </label>
            <input
              type="text"
              value={formData.manufacturer}
              onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
              placeholder="Dell, Lenovo, etc"
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Add Device"}
          </button>
        </form>
      )}

      <h3>Devices List ({devices.length})</h3>
      {loading ? (
        <p>Loading devices...</p>
      ) : devices.length === 0 ? (
        <p>No devices found</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ backgroundColor: "#f0f0f0" }}>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>IP Address</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Hostname</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>MAC Address</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Type</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Status</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>OS</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((device) => (
              <tr key={device._id}>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{device.ipAddress}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{device.hostname || "-"}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{device.macAddress || "-"}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{device.deviceType || "-"}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>
                  <span style={{ 
                    backgroundColor: device.status === "online" ? "#90EE90" : device.status === "offline" ? "#FFB6C6" : "#DCDCDC",
                    padding: "5px 10px",
                    borderRadius: "3px"
                  }}>
                    {device.status}
                  </span>
                </td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{device.os || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default DeviceManagement;
