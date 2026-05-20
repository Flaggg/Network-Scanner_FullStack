import React, { useState, useEffect } from "react";
import { createNetwork, getNetworks } from "../services/api";

const NetworkManagement = () => {
  const [networks, setNetworks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    networkRange: "",
    subnetMask: "",
    description: "",
    createdBy: "admin", // default user ID or get from context
  });

  const loadNetworks = async () => {
    try {
      setLoading(true);
      const data = await getNetworks();
      setNetworks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNetworks();
  }, []);

  const handleCreateNetwork = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.networkRange || !formData.subnetMask) {
      setError("Please fill in all required fields");
      return;
    }

    try {
      setLoading(true);
      const newNetwork = await createNetwork(formData);
      setNetworks([...networks, newNetwork]);
      setFormData({
        name: "",
        networkRange: "",
        subnetMask: "",
        description: "",
        createdBy: "admin",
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
      <h2>Network Management</h2>

      {error && <div style={{ color: "red", padding: "10px", marginBottom: "10px" }}>{error}</div>}

      <button
        onClick={() => setShowForm(!showForm)}
        style={{ marginBottom: "20px", padding: "10px 20px", cursor: "pointer" }}
      >
        {showForm ? "Cancel" : "Add New Network"}
      </button>

      {showForm && (
        <form onSubmit={handleCreateNetwork} style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "15px" }}>
          <div style={{ marginBottom: "10px" }}>
            <label>Network Name: </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Office Network"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Network Range (CIDR): </label>
            <input
              type="text"
              value={formData.networkRange}
              onChange={(e) => setFormData({ ...formData, networkRange: e.target.value })}
              placeholder="e.g., 192.168.1.0/24"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Subnet Mask: </label>
            <input
              type="text"
              value={formData.subnetMask}
              onChange={(e) => setFormData({ ...formData, subnetMask: e.target.value })}
              placeholder="e.g., 255.255.255.0"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Description: </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Network description"
              rows="3"
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Network"}
          </button>
        </form>
      )}

      <h3>Networks List</h3>
      {loading ? (
        <p>Loading networks...</p>
      ) : networks.length === 0 ? (
        <p>No networks found</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ backgroundColor: "#f0f0f0" }}>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Network Name</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Range (CIDR)</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Subnet Mask</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Description</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Created</th>
            </tr>
          </thead>
          <tbody>
            {networks.map((network) => (
              <tr key={network._id}>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{network.name}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{network.networkRange}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{network.subnetMask}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{network.description || "-"}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>
                  {new Date(network.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default NetworkManagement;
