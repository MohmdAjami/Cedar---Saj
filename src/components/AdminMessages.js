import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";
import { API, errorMessage, withToken } from "../utils/api";

function AdminMessages() {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");

  const fetchMessages = async () => {
    try {
      const res = await axios.get(`${API}/messages`, withToken(user));
      setMessages(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load the messages."));
    }
  };

  useEffect(() => {
    fetchMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id) => {
    setError("");
    try {
      await axios.delete(`${API}/messages/${id}`, withToken(user));
      await fetchMessages();
    } catch (err) {
      setError(errorMessage(err, "Failed to delete the message."));
    }
  };

  return (
    <>
      {error && <p className="form-error">{error}</p>}
      {messages.length === 0 && <p className="empty-state">No messages.</p>}
      {messages.map((message) => (
        <div className="panel message" key={message.id}>
          <div className="admin-bar">
            <h2>{message.subject}</h2>
            <button className="small-btn delete" onClick={() => handleDelete(message.id)}>Delete</button>
          </div>
          <p>{message.message}</p>
          <span className="muted">
            {message.name} · {message.email} {message.phone && `· ${message.phone}`} · {new Date(message.createdAt).toLocaleString()}
          </span>
        </div>
      ))}
    </>
  );
}

export default AdminMessages;
