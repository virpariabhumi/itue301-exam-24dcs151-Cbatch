import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);
const STORAGE_KEY = "swiftparcel_auth";

function loadSaved() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (err) {
    // ignore broken saved data
  }
  return { customer: null, token: null, role: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadSaved);

  function login(customer, token, role) {
    const data = { customer, token, role };
    setAuth(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function logout() {
    setAuth({ customer: null, token: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
  }

  const value = {
    customer: auth.customer,
    token: auth.token,
    role: auth.role,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}