
import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface AccessibilityContextType {
  announce: (message: string, priority?: 'polite' | 'assertive') => void;
  gameStatus: string;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

/**
 * AccessibilityProvider
 * Manages an invisible ARIA-live region for dynamic announcements
 * and provides tools for focus management.
 */
export const AccessibilityProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [announcement, setAnnouncement] = useState('');
  const [priority, setPriority] = useState<'polite' | 'assertive'>('polite');

  const announce = useCallback((message: string, p: 'polite' | 'assertive' = 'polite') => {
    setAnnouncement(message);
    setPriority(p);
    // Clear after announcement so same message can be repeated
    setTimeout(() => setAnnouncement(''), 1000);
  }, []);

  return (
    <AccessibilityContext.Provider value={{ announce, gameStatus: announcement }}>
      {children}
      <div 
        aria-live={priority} 
        aria-atomic="true" 
        className="sr-only"
        style={{ position: 'absolute', width: '1px', height: '1px', padding: '0', margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', border: '0' }}
      >
        {announcement}
      </div>
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error('useAccessibility must be used within AccessibilityProvider');
  return context;
};
