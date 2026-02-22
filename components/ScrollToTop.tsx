import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Component that scrolls to top when route changes.
 * Place this inside BrowserRouter to enable scroll restoration.
 */
export function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    // Scroll to top when the location changes (including query params)
    window.scrollTo(0, 0);
  }, [pathname, search, hash]);

  return null;
}
