import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

/** Marketing and public pages: navbar + content + footer. */
export default function PublicLayout() {
  const { pathname } = useLocation();

  // Scroll to the top on page change (except when returning with a hash).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
