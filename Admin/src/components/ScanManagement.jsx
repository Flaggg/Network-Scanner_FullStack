import React, { useState, useEffect } from "react";
import { createAlert, getAlerts } from "../services/api";

const AlertManagement = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    severity: "medium",
    status: "new",
  });

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const data = await getAlerts();
      setAlerts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.message) {
      setError("Title and Message are required");
      return;
    }

    try {
      setLoading(true);
      const newAlert = await createAlert(formData);
      setAlerts([...alerts, newAlert]);
      setFormData({ title: "", message: "", severity: "medium", status: "new" });
      setShowForm(false);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "critical":
        return "#FF0000";
      case "high":
        return "#FF6347";
      case "medium":
        return "#FFA500";
      case "low":
        return "#FFD700";
      default:
        return "#DCDCDC";
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Alert Management</h2>

      {error && <div style={{ color: "red", padding: "10px", marginBottom: "10px" }}>{error}</div>}

      <button
        onClick={() => setShowForm(!showForm)}
        style={{ marginBottom: "20px", padding: "10px 20px", cursor: "pointer" }}
      >
        {showForm ? "Cancel" : "Create New Alert"}
      </button>

      {showForm && (
        <form onSubmit={handleCreateAlert} style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "15px" }}>
          <div style={{ marginBottom: "10px" }}>
            <label>Alert Title: </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Alert title"
              required
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Message: </label>
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Alert message"
              rows="3"
              required
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Severity: </label>
            <select
              value={formData.severity}
              onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Alert"}
          </button>
        </form>
      )}

      <h3>Alerts List ({alerts.length})</h3>
      {loading ? (
        <p>Loading alerts...</p>
      ) : alerts.length === 0 ? (
        <p>No alerts found</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ backgroundColor: "#f0f0f0" }}>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Title</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Message</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Severity</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Status</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Created</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert._id}>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{alert.title}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{alert.message}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>
                  <span style={{
                    backgroundColor: getSeverityColor(alert.severity),
                    color: "white",
                    padding: "5px 10px",
                    borderRadius: "3px",
                  }}>
                    {alert.severity.toUpperCase()}
                  </span>
                </td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{alert.status}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>
                  {new Date(alert.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AlertManagement;
import React, { useState, useEffect } from "react";
import { createScan, getScans, getNetworks } from "../services/api";

const ScanManagement = () => {
  const [scans, setScans] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    network: "",
    scanType: "quick",
    status: "pending",
    createdBy: "admin",
    schedule: {
      recurring: false,
      interval: "daily",
    },
  });

  const loadScans = async () => {
    try {
      setLoading(true);
      const [scansData, networksData] = await Promise.all([getScans(), getNetworks()]);
      setScans(scansData);
      setNetworks(networksData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScans();
  }, []);

  const handleCreateScan = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.network) {
      setError("Name and Network are required");
      return;
    }

    try {
      setLoading(true);
      const newScan = await createScan(formData);
      setScans([...scans, newScan]);
      setFormData({
        name: "",
        network: "",
        scanType: "quick",
        status: "pending",
        createdBy: "admin",
        schedule: { recurring: false, interval: "daily" },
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
      <h2>Scan Management</h2>

      {error && <div style={{ color: "red", padding: "10px", marginBottom: "10px" }}>{error}</div>}

      <button
        onClick={() => setShowForm(!showForm)}
        style={{ marginBottom: "20px", padding: "10px 20px", cursor: "pointer" }}
      >
        {showForm ? "Cancel" : "Create New Scan"}
      </button>

      {showForm && (
        <form onSubmit={handleCreateScan} style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "15px" }}>
          <div style={{ marginBottom: "10px" }}>
            <label>Scan Name: </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Daily Network Scan"
              required
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Network: </label>
            <select
              value={formData.network}
              onChange={(e) => setFormData({ ...formData, network: e.target.value })}
              required
            >
              <option value="">Select Network</option>
              {networks.map((net) => (
                <option key={net._id} value={net._id}>
                  {net.name} ({net.networkRange})
                </option>
              ))}
            </select>
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Scan Type: </label>
            <select
              value={formData.scanType}
              onChange={(e) => setFormData({ ...formData, scanType: e.target.value })}
            >
              <option value="quick">Quick Scan</option>
              <option value="full">Full Scan</option>
              <option value="custom">Custom Scan</option>
            </select>
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>
              <input
                type="checkbox"
                checked={formData.schedule.recurring}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    schedule: { ...formData.schedule, recurring: e.target.checked },
                  })
                }
              />
              Recurring Scan
            </label>
          </div>
          {formData.schedule.recurring && (
            <div style={{ marginBottom: "10px" }}>
              <label>Interval: </label>
              <select
                value={formData.schedule.interval}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    schedule: { ...formData.schedule, interval: e.target.value },
                  })
                }
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          )}
          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Scan"}
          </button>
        </form>
      )}

      <h3>Scans List ({scans.length})</h3>
      {loading ? (
        <p>Loading scans...</p>
      ) : scans.length === 0 ? (
        <p>No scans found</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ backgroundColor: "#f0f0f0" }}>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Scan Name</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Type</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Status</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Created</th>
            </tr>
          </thead>
          <tbody>
            {scans.map((scan) => (
              <tr key={scan._id}>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{scan.name}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{scan.scanType}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>
                  <span style={{
                    backgroundColor:
                      scan.status === "completed" ? "#90EE90" : scan.status === "running" ? "#FFD700" : "#DCDCDC",
                    padding: "5px 10px",
                    borderRadius: "3px",
                  }}>
                    {scan.status}
                  </span>
                </td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>
                  {new Date(scan.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ScanManagement;
