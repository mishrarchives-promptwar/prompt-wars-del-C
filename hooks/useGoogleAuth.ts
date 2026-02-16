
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
 * Re-imagined hook using both Google Identity (One Tap) and OAuth2 (Drive Access).
 */
export const useGoogleAuth = (): GoogleAuthHook => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [needsDrivePermission, setNeedsDrivePermission] = useState(false);
  
  const tokenClientRef = useRef<any>(null);

  const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 
                    (process.env as any).VITE_GOOGLE_CLIENT_ID || 
                    (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID;

  // Simple JWT decoder for the ID Token
  const parseJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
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
      setNeedsDrivePermission(true); // Now we have identity, but need Drive access
    }
  };

  useEffect(() => {
    if (!CLIENT_ID) {
      setIsAvailable(false);
      return;
    }

    const initGis = () => {
      /* global google */
      // @ts-ignore
      if (typeof google === 'undefined' || !google.accounts) return;

      // 1. Initialize Google Identity (One Tap / Button)
      // @ts-ignore
      google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: true, // Uses browser details automatically if possible
      });

      // Show One Tap prompt
      // @ts-ignore
      google.accounts.id.prompt();

      // 2. Initialize OAuth2 Token Client for Drive
      // @ts-ignore
      tokenClientRef.current = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: "https://www.googleapis.com/auth/drive.file",
        callback: (tokenResponse: any) => {
          setIsLoading(false);
          if (tokenResponse.error) {
            setError(tokenResponse.error_description || tokenResponse.error);
            return;
          }
          setToken(tokenResponse.access_token);
          setNeedsDrivePermission(false);
          
          // If we don't have user info yet (rare if One Tap worked), fetch it
          if (!user) {
            fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
            })
            .then(res => res.json())
            .then(data => setUser({ name: data.name, email: data.email, picture: data.picture }));
          }
        },
      });
    };

    const interval = setInterval(() => {
      // @ts-ignore
      if (typeof google !== 'undefined' && google.accounts) {
        clearInterval(interval);
        initGis();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [CLIENT_ID]);

  const login = useCallback(() => {
    // This triggers the full OAuth2 flow (Identity + Scopes)
    if (tokenClientRef.current) {
      setIsLoading(true);
      tokenClientRef.current.requestAccessToken({ prompt: 'select_account' });
    } else if (!isAvailable) {
      setError("Cloud services unavailable (Missing Client ID).");
    }
  }, [isAvailable]);

  const requestDriveAccess = useCallback(() => {
    if (tokenClientRef.current) {
      setIsLoading(true);
      tokenClientRef.current.requestAccessToken({ prompt: '' }); // Don't force re-login if already authed
    }
  }, []);

  return { token, user, login, requestDriveAccess, error, isLoading, isAvailable, needsDrivePermission };
};
