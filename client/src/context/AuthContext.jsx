import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const AuthContext = createContext({
  user: null,
  loading: true,
  isAuthenticated: false,
  role: null,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  setUser: () => {},
});

const ROLE_REDIRECT_MAP = {
  admin: '/admin',
  agent: '/agent-dashboard',
  landlord: '/agent-dashboard',
  tenant: '/tenant-dashboard',
};

// Where to land after signing in or up. Landlords and agents who still need
// approval go to onboarding first.
const destinationFor = (u) => {
  if (!u) return '/';
  if (['landlord', 'agent'].includes(u.role) && u.canPublish === false) return '/onboarding';
  return ROLE_REDIRECT_MAP[u.role] || '/';
};

const USER_CACHE_KEY = 'oasis:user';
const readCachedUser = () => {
  if (!localStorage.getItem('token')) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_CACHE_KEY) || 'null');
  } catch {
    return null;
  }
};

// Helper utility to sync token across storage and API client
const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }
};

// Helper to safely extract user profile from standard API responses
const extractUserData = (responsePayload) => {
  const payload = responsePayload?.data || responsePayload;
  if (payload?.user) return payload.user;
  if (payload?.userData) return payload.userData;
  const { token, ...rest } = payload;
  return rest;
};

export const AuthProvider = ({ children }) => {
  // A copy of the signed-in profile is kept so pages can open straight away
  // while the API wakes up; /auth/me then confirms it in the background.
  const [user, setUserState] = useState(readCachedUser);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')) && !readCachedUser());
  const setUser = useCallback((next) => {
    setUserState(next);
    try {
      if (next) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(next));
      else localStorage.removeItem(USER_CACHE_KEY);
    } catch {
      /* storage full or blocked: the session still works, it just won't open early */
    }
  }, []);
  const navigate = useNavigate();

  // Restore initial authentication state from storage
  useEffect(() => {
    let isMounted = true;
    const token = localStorage.getItem('token');

    if (!token) {
      if (isMounted) setLoading(false);
      return;
    }

    setAuthToken(token);

    api
      .get('/auth/me')
      .then(({ data }) => {
        if (isMounted) {
          const fetchedUser = extractUserData(data);
          setUser(fetchedUser);
        }
      })
      .catch((err) => {
        // Only a rejected token ends the session. A timeout or a 5xx while the
        // server is starting up keeps the person signed in.
        const status = err.response?.status;
        if (status === 401 || status === 403) {
          setAuthToken(null);
          if (isMounted) setUser(null);
        } else {
          console.warn('Could not confirm the session yet:', err.message);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [setUser]);

  // Login handler
  const login = useCallback(
    async (email, password) => {
      try {
        const { data } = await api.post('/auth/login', { email, password });
        const payload = data?.data || data;
        const token = payload?.token || data?.token;
        const userData = extractUserData(payload);

        if (token) {
          setAuthToken(token);
        }

        setUser(userData);
        navigate(destinationFor(userData));

        return { success: true, user: userData };
      } catch (err) {
        const errorMessage =
          err.response?.data?.message ||
          err.message ||
          'Login failed. Please verify your connection.';
        console.error('Login error:', errorMessage);
        return { success: false, error: errorMessage };
      }
    },
    [navigate, setUser]
  );

  // Register handler
  const register = useCallback(
    async (formData) => {
      try {
        const { data } = await api.post('/auth/register', formData);
        const payload = data?.data || data;
        const token = payload?.token || data?.token;
        const userData = extractUserData(payload);

        if (token) {
          setAuthToken(token);
        }

        setUser(userData);
        navigate(destinationFor(userData));

        return { success: true, user: userData };
      } catch (err) {
        const errorMessage =
          err.response?.data?.message ||
          err.message ||
          'Registration failed. Please try again.';
        console.error('Registration error:', errorMessage);
        return { success: false, error: errorMessage };
      }
    },
    [navigate, setUser]
  );

  // Re-read the signed-in user (e.g. after onboarding is approved)
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      const fresh = extractUserData(data);
      setUser(fresh);
      return fresh;
    } catch {
      return null;
    }
  }, [setUser]);

  // Logout handler
  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    navigate('/login');
  }, [navigate, setUser]);

  // Demo sign-in (only works when the server runs with DEMO_MODE=true)
  const demoLogin = useCallback(
    async (role, { redirect = true } = {}) => {
      try {
        const { data } = await api.post('/auth/demo', { role });
        const payload = data?.data || data;
        const { token, ...userData } = payload;
        if (token) setAuthToken(token);
        setUser(userData);
        if (redirect) navigate(destinationFor(userData));
        return { success: true, user: userData };
      } catch (err) {
        return { success: false, error: err.response?.data?.message || 'Demo sign-in is not available.' };
      }
    },
    [navigate, setUser]
  );

  // Memoized context payload
  const value = useMemo(
    () => ({
      user,
      setUser,
      loading,
      isAuthenticated: Boolean(user),
      role: user?.role || null,
      login,
      demoLogin,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, login, demoLogin, register, logout, refreshUser, setUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export { AuthContext };