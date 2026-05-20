import React from "react";

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    email: "",
    role: "user",
  });

  const { createUser, getUsers } = require("../services/api");

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await getUsers();
      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!formData.username || !formData.password || !formData.email) {
      setError("Please fill in all fields");
      return;
    }

    try {
      setLoading(true);
      const newUser = await createUser(formData);
      setUsers([...users, newUser]);
      setFormData({ username: "", password: "", email: "", role: "user" });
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
      <h2>User Management</h2>
      
      {error && <div style={{ color: "red", padding: "10px", marginBottom: "10px" }}>{error}</div>}
      
      <button 
        onClick={() => setShowForm(!showForm)}
        style={{ marginBottom: "20px", padding: "10px 20px", cursor: "pointer" }}
      >
        {showForm ? "Cancel" : "Add New User"}
      </button>

      {showForm && (
        <form onSubmit={handleCreateUser} style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "15px" }}>
          <div style={{ marginBottom: "10px" }}>
            <label>Username: </label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              placeholder="Enter username"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Password: </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Enter password"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Email: </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Enter email"
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>Role: </label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create User"}
          </button>
        </form>
      )}

      <h3>Users List</h3>
      {loading ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No users found</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ backgroundColor: "#f0f0f0" }}>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Username</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Email</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Role</th>
              <th style={{ border: "1px solid #ddd", padding: "10px" }}>Created</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user._id}>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{user.username}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{user.email}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>{user.role}</td>
                <td style={{ border: "1px solid #ddd", padding: "10px" }}>
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default UserManagement;
