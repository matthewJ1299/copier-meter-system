import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';
import { canRead as permCanRead, canWrite as permCanWrite } from '../constants/permissions.js';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [permissions, setPermissions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const navigate = useNavigate();

  const fetchAuth = async () => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    const storedPermissions = localStorage.getItem('permissions');

    if (!token || !storedUser) return null;
    try {
      const response = await authApi.getMe();
      const userData = response.data.user;
      const perms = response.data.permissions ?? (storedPermissions ? JSON.parse(storedPermissions) : null);
      setUser(userData);
      setPermissions(perms);
      if (perms) localStorage.setItem('permissions', JSON.stringify(perms));
      if (permCanWrite(perms, 'users') || (permCanRead(perms, 'meters') && !userData.branch)) {
        const storedBranch = localStorage.getItem('selectedBranch');
        setSelectedBranch(storedBranch || userData.branch || 'JHB');
      }
      return perms;
    } catch (error) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('permissions');
      return null;
    }
  };

  useEffect(() => {
    let cancelled = false;
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (token && storedUser) {
        await fetchAuth();
      }
      if (!cancelled) setLoading(false);
    };

    initAuth();
    return () => { cancelled = true; };
  }, []);

  // Refetch permissions when window gains focus so role changes take effect without re-login
  useEffect(() => {
    const onFocus = () => {
      if (localStorage.getItem('token')) fetchAuth();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const completeLogin = (token, user, perms) => {
    const userWith2FA = { ...user, twoFactorEnabled: user.twoFactorEnabled ?? false };
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userWith2FA));
    if (perms) localStorage.setItem('permissions', JSON.stringify(perms));
    setUser(userWith2FA);
    setPermissions(perms || null);
    if (permCanWrite(perms, 'users') || (permCanRead(perms, 'meters') && !userWith2FA.branch)) {
      const storedBranch = localStorage.getItem('selectedBranch');
      setSelectedBranch(storedBranch || userWith2FA.branch || 'JHB');
    }
    return userWith2FA;
  };

  const login = async (email, password) => {
    const response = await authApi.login({ email, password });
    const data = response?.data;
    if (data?.requires2FA && data?.tempToken) {
      return { requires2FA: true, tempToken: data.tempToken };
    }
    if (!data?.token || !data?.user) {
      throw new Error('Invalid response from server. Check that the backend is running and CORS is configured.');
    }
    const perms = data.permissions ?? null;
    completeLogin(data.token, data.user, perms);
    return data.user;
  };

  const loginWith2FA = async (tempToken, code) => {
    const response = await authApi.verify2FA({ tempToken, code });
    const data = response?.data;
    if (!data?.token || !data?.user) {
      throw new Error('Invalid response from server.');
    }
    const perms = data.permissions ?? null;
    completeLogin(data.token, data.user, perms);
    return data.user;
  };

  const refreshUser = async () => {
    try {
      await fetchAuth();
    } catch {
      // Ignore - user might have logged out
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('permissions');
    localStorage.removeItem('selectedBranch');
    setUser(null);
    setPermissions(null);
    setSelectedBranch(null);
    navigate('/login');
  };

  const canRead = (functionKey) => permCanRead(permissions, functionKey);
  const canWrite = (functionKey) => permCanWrite(permissions, functionKey);

  const isAdmin = user?.roleName === 'admin';
  const isMeterUser = user?.roleName === 'meter_user';
  const isCapturer = user?.roleName === 'capturer';

  const canSwitchBranches = canWrite('users') || (canRead('meters') && !user?.branch);
  const effectiveBranch = canSwitchBranches ? (selectedBranch || 'JHB') : (user?.branch || null);

  const updateSelectedBranch = (branch) => {
    if (canSwitchBranches) {
      setSelectedBranch(branch);
      localStorage.setItem('selectedBranch', branch);
    }
  };

  /** Call to refetch user and permissions from the server (e.g. after role was updated). */
  const refetchAuth = async () => {
    if (localStorage.getItem('token')) {
      await fetchAuth();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        loading,
        login,
        loginWith2FA,
        refreshUser,
        logout,
        canRead,
        canWrite,
        isAdmin,
        isMeterUser,
        isCapturer,
        selectedBranch,
        setSelectedBranch,
        effectiveBranch,
        updateSelectedBranch,
        refetchAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
