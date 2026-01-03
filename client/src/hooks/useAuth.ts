import { useState, useEffect } from 'react';

// Helper function to check auth synchronously
function checkAuthSync(): boolean {
  const session = localStorage.getItem('intucate_session');
  if (session) {
    try {
      const sessionData = JSON.parse(session);
      if (sessionData.email && sessionData.email.endsWith('@intucate.com')) {
        return true;
      }
    } catch (e) {
      localStorage.removeItem('intucate_session');
    }
  }
  return false;
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check authentication on mount
    const authenticated = checkAuthSync();
    setIsAuthenticated(authenticated);
    setLoading(false);
  }, []);

  const login = (email: string, password: string): boolean => {
    // Mock authentication: accept any @intucate.com email, 8+ char password
    if (email.endsWith('@intucate.com') && password.length >= 8) {
      localStorage.setItem('intucate_session', JSON.stringify({ email, timestamp: Date.now() }));
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem('intucate_session');
    setIsAuthenticated(false);
  };

  return { isAuthenticated, loading, login, logout };
}

