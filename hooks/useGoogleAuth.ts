
import { useState, useEffect, useCallback, useRef } from 'react';
import { UserProfile } from '../types';

interface GoogleAuthHook {
  token: string | null;
  user: UserProfile | null;
  login: () => void;
  requestDriveAccess: () => void;
  error: string | null;
  isLoading: boolean;
  isAvailable: boolean;
  needsDrivePermission: boolean;
}

/**
 * useGoogleAuth
 * Refactored to handle missing environment variables gracefully.
 * If GOOGLE_CLIENT_ID is missing, it provides a "Guest Mode" experience.
 */
export const useGoogleAuth = (): GoogleAuthHook => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [needsDrivePermission, setNeedsDrivePermission] = useState(false);
  
  const tokenClientRef = useRef<any>(null);
  const initializedRef = useRef(false);

  // Robust Client ID detection
  const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 
                    (process.env as any).VITE_GOOGLE_CLIENT_ID || 
                    (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
                    (window as any).VITE_GOOGLE_CLIENT_ID;

  const parseJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (e) {
      return null;
    }
  };

  const handleCredentialResponse = (response: any) => {
    const payload = parseJwt(response.credential);
    if (payload) {
      setUser({
        name: payload.name,
        email: payload.email,
        picture: payload.picture
      });
      setNeedsDrivePermission(true);
    }
  };

  const initGis = useCallback(() => {
    if (initializedRef.current || !CLIENT_ID) return;

    const google = (window as any).google;
    if (!google || !google.accounts) return;

    try {
      google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: true,
      });

      google.accounts.id.prompt();

      tokenClientRef.current = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: "https://www.googleapis.com/auth/drive.file",
        callback: (tokenResponse: any) => {
          setIsLoading(false);
          if (tokenResponse.error) {
            setError(`Auth Error: ${tokenResponse.error_description || tokenResponse.error}`);
            return;
          }
          setToken(tokenResponse.access_token);
          setNeedsDrivePermission(false);
          
          if (!user) {
            fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
            })
            .then(res => res.json())
            .then(data => setUser({ 
              name: data.name, 
              email: data.email, 
              picture: data.picture 
            }))
            .catch(() => {});
          }
        },
      });

      initializedRef.current = true;
    } catch (err) {
      console.error("GIS Init failed:", err);
    }
  }, [CLIENT_ID, user]);

  useEffect(() => {
    if (!CLIENT_ID) {
      setIsAvailable(false);
      return;
    }

    const interval = setInterval(() => {
      const google = (window as any).google;
      if (google && google.accounts && google.accounts.id) {
        clearInterval(interval);
        initGis();
      }
    }, 200);

    return () => clearInterval(interval);
  }, [CLIENT_ID, initGis]);

  const login = useCallback(() => {
    if (CLIENT_ID && tokenClientRef.current) {
      setError(null);
      setIsLoading(true);
      tokenClientRef.current.requestAccessToken({ prompt: 'select_account' });
    } else {
      // GUEST FALLBACK: If no Client ID, we simply create a local session
      setIsLoading(true);
      setTimeout(() => {
        setUser({
          name: "Guest Director",
          email: "guest@local",
          picture: "https://api.dicebear.com/7.x/bottts/svg?seed=Guest"
        });
        setIsLoading(false);
        setError(null);
        // We don't set a token, so the app knows we are in Local Mode
      }, 500);
    }
  }, [CLIENT_ID, initGis]);

  const requestDriveAccess = useCallback(() => {
    if (CLIENT_ID && tokenClientRef.current) {
      setIsLoading(true);
      tokenClientRef.current.requestAccessToken({ prompt: '' });
    } else {
      setError("Cloud Sync requires a valid Google Client ID configuration.");
    }
  }, [CLIENT_ID]);

  return { 
    token, 
    user, 
    login, 
    requestDriveAccess, 
    error, 
    isLoading, 
    isAvailable: true, // Always available as we have Guest Fallback now
    needsDrivePermission: !!CLIENT_ID && needsDrivePermission 
  };
};
