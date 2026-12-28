import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";

function AdminUsers() {
  const { user } = useContext(AuthContext);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${API}/users`, withToken(user));
      setUsers(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load the users."));
    }
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRole = async (id, role) => {
    setError("");
    try {
      await axios.put(`${API}/users/${id}/role`, { role }, withToken(user));
      await fetchUsers();
    } catch (err) {
      setError(errorMessage(err, "Failed to change the role."));
    }
  };

  return (
    <>
      {error && <p className="form-error">{error}</p>}
      <p className="muted hint">Cashiers move the orders. Admins manage everything else.</p>
      <div className="table-box">
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Role</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.name}</strong></td>
                <td>{u.email}</td>
                <td>{u.phone}</td>
                <td>{u.orderCount}</td>
                <td>
                  <select
                    className="status-select"
                    aria-label={`Role of ${u.name}`}
                    value={u.role}
                    disabled={u.id === user.id}
                    onChange={(e) => handleRole(u.id, e.target.value)}
                  >
                    <option value="customer">Customer</option>
                    <option value="cashier">Cashier</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default AdminUsers;
