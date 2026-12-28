import { createContext, useEffect, useState } from "react";
import axios from "axios";
import { KEYS, load, save } from "../utils/storage";
import { API, withToken } from "../utils/api";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  // user is null for visitors, or { id, name, email, phone, role, token }
  const [user, setUser] = useState(() => load(KEYS.user, null));

  useEffect(() => save(KEYS.user, user), [user]);

  // When the site opens, ask the server if the saved token is still correct.
  // This also updates the role if an admin changed it.
  useEffect(() => {
    const checkSavedUser = async () => {
      const saved = load(KEYS.user, null);
      if (!saved) return;
      try {
        const res = await axios.get(`${API}/profile`, withToken(saved));
        setUser({ ...res.data, token: saved.token });
      } catch (err) {
        if (err.response?.status === 401) setUser(null);
      }
    };
    checkSavedUser();
  }, []);

  const login = async (email, password) => {
    const res = await axios.post(`${API}/login`, { email, password });
    setUser(res.data);
  };

  const logout = async () => {
    try {
      await axios.post(`${API}/logout`, {}, withToken(user));
    } catch (err) {
      console.log(err);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
