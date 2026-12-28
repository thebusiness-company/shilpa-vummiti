import { createContext, useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import { API, isValidToken } from "../../api";

export const AuthContext = createContext({
  isAuthenticated: false,
  isLoading: true,
  setIsAuthenticated: () => {},
  getuser: () => Promise.resolve(),
  user: null,
});

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);

  const clearAuthState = useCallback(() => {
    localStorage.removeItem("access");
    setIsAuthenticated(false);
    setUser(null);
  }, []);

  const getuser = useCallback(async () => {
    const token = localStorage.getItem("access");
    if (!isValidToken(token)) {
      clearAuthState();
      return null;
    }

    try {
      const response = await API.get("profile/");
      const data = response?.data;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Unexpected profile API response format.");
      }
      setUser(data);
      setIsAuthenticated(true);
      return data;
    } catch (error) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        clearAuthState();
      } else {
        console.error("Failed to fetch user profile:", error.message);
      }
      return null;
    }
  }, [clearAuthState]);

  useEffect(() => {
    let active = true;

    const initAuth = async () => {
      const token = localStorage.getItem("access");
      if (!isValidToken(token)) {
        if (token) {
          localStorage.removeItem("access");
        }
        if (active) {
          setIsAuthenticated(false);
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      if (active) {
        setIsAuthenticated(true);
      }
      await getuser();
      if (active) {
        setIsLoading(false);
      }
    };

    initAuth();
    return () => {
      active = false;
    };
  }, [getuser]);

  const authValue = {
    isAuthenticated,
    isLoading,
    setIsAuthenticated,
    getuser,
    user,
  };

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
};

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
