import { lazy, Suspense, useState, useEffect, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import Modal from './components/ui/Modal';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import LandingPage from './components/LandingPage';
const Auth = lazy(() => import('./components/Auth'));
const IssueForm = lazy(() => import('./components/IssueForm'));
const IssueList = lazy(() => import('./components/IssueList'));
const IssuesMapView = lazy(() => import('./components/IssuesMapView'));
const NearbyIssues = lazy(() => import('./components/NearbyIssues'));
const AdminStats = lazy(() => import('./components/AdminStats'));
import Button from './components/ui/Button';
import { getAllIssues } from './api/issueApi';
import './App.css';

function App() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeTab, setActiveTab] = useState('all-issues'); // 'all-issues', 'report-issue', 'nearby', 'admin-stats'
  const [currentUser, setCurrentUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('home'); // 'home', 'login', 'signup'
  const sharedId = currentPage.match(/^issue-([a-f0-9]{24})$/i)?.[1];
  const sharedIssue = issues.find(issue => issue._id === sharedId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Theme State with LocalStorage Persistence
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('civic_theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('civic_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  // Toast Notification System (powered by react-hot-toast)
  const addToast = useCallback((message, type = 'info') => {
    if (type === 'success') toast.success(message);
    else if (type === 'danger' || type === 'error') toast.error(message);
    else toast(message);
  }, []);

  // URL Hash & Browser History Integration
  const navigateToPage = useCallback((page, replace = false) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const hash = page === 'home' ? '' : `#${page}`;
    if (window.location.hash !== hash) {
      if (replace) {
        window.history.replaceState({ page }, '', hash || window.location.pathname);
      } else {
        window.history.pushState({ page }, '', hash || window.location.pathname);
      }
    }
  }, []);

  // Smooth Tab Switcher inside Authenticated Portal
  const switchPortalTab = (tabName) => {
    if (sharedId) navigateToPage('home');
    setActiveTab(tabName);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sync state with URL hash and browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash.replace('#', '');
      if (/^issue-[a-f0-9]{24}$/i.test(hash)) {
        setCurrentPage(hash);
      } else if (hash === 'login' || hash === 'signup' || hash === 'live-map') {
        setCurrentPage(hash);
      } else {
        setCurrentPage('home');
      }
    };

    handlePopState();

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  // Initialize Auth State from LocalStorage
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (savedToken && savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
      } catch (err) {
        console.error('Failed to parse user details', err);
        localStorage.clear();
      }
    }
  }, []);

  // Fetch issues (for authenticated users or public live map)
  const fetchIssues = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const response = await getAllIssues();
      if (!Array.isArray(response.data)) throw new Error('Invalid reports response');
      setIssues(response.data);
    } catch (err) {
      console.error('Failed to fetch issues', err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser || currentPage === 'live-map' || currentPage.startsWith('issue-')) {
      fetchIssues();
    }
  }, [currentUser, currentPage, fetchIssues]);

  const handleLoginSuccess = (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setCurrentUser(user);
    navigateToPage('home', true);
    setActiveTab('all-issues');
    addToast(`Welcome back, ${user.name}! You are now logged in.`, 'success');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
    setIssues([]);
    navigateToPage('home', true);
    setActiveTab('all-issues');
    setMobileMenuOpen(false);
    addToast('You have been signed out safely.', 'info');
  };

  const navigateToLandingSection = (id) => {
    setMobileMenuOpen(false);
    if (currentPage !== 'home') {
      navigateToPage('home');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="civic-app min-h-screen flex flex-col">
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />

      <Navbar
        currentUser={currentUser}
        currentPage={currentPage}
        activeTab={activeTab}
        theme={theme}
        toggleTheme={toggleTheme}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onNavigatePage={navigateToPage}
        onSwitchTab={switchPortalTab}
        onNavigateSection={navigateToLandingSection}
        onLogout={handleLogout}
      />

      {/* Main Body */}
      <main className="main-content-wrapper">
        <Suspense fallback={<p role="status">Loading...</p>}>
        {/* UNAUTHENTICATED VISITOR VIEWS */}
        {loadError && !sharedId && (currentUser ? activeTab === 'all-issues' : currentPage === 'live-map') && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-100 text-amber-950 p-4">
            Could not refresh reports. {issues.length > 0 && 'Showing the last available results.'}
            <Button size="sm" onClick={fetchIssues}>Retry</Button>
          </div>
        )}
        {sharedId ? (
          <Modal isOpen title={sharedIssue?.title || 'Shared report'} onClose={() => navigateToPage(currentUser ? 'home' : 'live-map')}>
            {loading ? <p>Loading report...</p> : loadError ? (
              <Button onClick={fetchIssues}>Retry loading report</Button>
            ) : sharedIssue ? (
              <div className="space-y-4 break-words">
                <strong className="text-teal-700 dark:text-teal-300">{sharedIssue.status} &middot; {sharedIssue.category}</strong>
                {sharedIssue.photo && <img className="rounded-xl max-h-64 object-contain" src={sharedIssue.photo} alt="" />}
                <p>{sharedIssue.description}</p>
                <p>{sharedIssue.location?.address}</p>
                {sharedIssue.location?.latitude != null && sharedIssue.location.longitude != null &&
                  <IssuesMapView selectedIssue={sharedIssue} height="240px" />}
              </div>
            ) : <p>This report is no longer available.</p>}
          </Modal>
        ) : !currentUser ? (
          <>
            {currentPage === 'home' && (
              <LandingPage 
                onOpenAuth={(mode) => navigateToPage(mode === 'register' ? 'signup' : 'login')}
                onViewLiveMap={() => navigateToPage('live-map')}
              />
            )}

            {currentPage === 'live-map' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                      Live Community Issue Map
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Explore reported civic issues and their current resolution status.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => navigateToPage('home')}>
                      ← Back to Home
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => navigateToPage('signup')}>
                      Report an Issue
                    </Button>
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <IssuesMapView issues={issues} height="560px" />
                </div>
              </div>
            )}

            {currentPage === 'login' && (
              <Auth 
                initialMode="login" 
                onLoginSuccess={handleLoginSuccess}
                onSwitchMode={(mode) => navigateToPage(mode)}
                onGoHome={() => navigateToPage('home')}
              />
            )}

            {currentPage === 'signup' && (
              <Auth 
                initialMode="signup" 
                onLoginSuccess={handleLoginSuccess}
                onSwitchMode={(mode) => navigateToPage(mode)}
                onGoHome={() => navigateToPage('home')}
              />
            )}
          </>
        ) : (
          /* AUTHENTICATED CITIZEN / ADMIN PORTAL */
          <div className="portal-container animated-fade-in">
            {/* Tab Panes */}
            {activeTab === 'all-issues' && (
              <div className="tab-pane">
                {(!loadError || issues.length > 0) && <IssueList
                  issues={issues}
                  loading={loading}
                  onIssueUpdated={fetchIssues}
                  currentUser={currentUser}
                  onToast={addToast}
                  onNavigateReport={() => switchPortalTab('report-issue')}
                  onNavigateAnalytics={() => switchPortalTab('admin-stats')}
                />}
              </div>
            )}

            {activeTab === 'report-issue' && (
              <div className="tab-pane max-width-form animate-slide-down">
                <IssueForm 
                  onIssueCreated={() => {
                    fetchIssues();
                    switchPortalTab('all-issues');
                    addToast('🎉 Problem reported successfully! It is now visible to authorities.', 'success');
                  }} 
                  onCancel={() => switchPortalTab('all-issues')}
                />
              </div>
            )}

            {activeTab === 'nearby' && (
              <div className="tab-pane">
                <NearbyIssues />
              </div>
            )}

            {activeTab === 'admin-stats' && currentUser.role === 'admin' && (
              <div className="tab-pane">
                <AdminStats />
              </div>
            )}
          </div>
        )}
        </Suspense>
      </main>

      <Footer
        onNavigateHome={() => (currentUser ? switchPortalTab('all-issues') : navigateToPage('home'))}
      />
    </div>
  );
}

export default App;