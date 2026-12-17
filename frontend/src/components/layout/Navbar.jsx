import React from 'react';
import {
  MapPin,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  Shield,
  User,
  ClipboardList,
  PlusCircle,
  Radar,
  BarChart3,
  Wrench,
} from 'lucide-react';
import Button from '../ui/Button';

export function Navbar({
  currentUser,
  currentPage,
  activeTab,
  theme,
  toggleTheme,
  mobileMenuOpen,
  setMobileMenuOpen,
  onNavigatePage,
  onSwitchTab,
  onNavigateSection,
  onLogout,
}) {
  const isAdmin = currentUser?.role === 'admin';

  const navTabs = currentUser
    ? isAdmin
      ? [
          { id: 'all-issues', label: 'Resolution Console', icon: Wrench },
          { id: 'admin-stats', label: 'Ward Analytics', icon: BarChart3 },
          { id: 'nearby', label: 'Hazard Radar', icon: Radar },
        ]
      : [
          { id: 'all-issues', label: 'Community Reports', icon: ClipboardList },
          { id: 'report-issue', label: 'Report Issue', icon: PlusCircle, cta: true },
          { id: 'nearby', label: 'Nearby Radar', icon: Radar },
        ]
    : [];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-19 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <div
            onClick={() => (currentUser ? onSwitchTab('all-issues') : onNavigatePage('home'))}
            className="flex items-center gap-3 cursor-pointer group select-none"
            title="CivicPulse - Back to Home"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-700 flex items-center justify-center text-white shadow-md shadow-teal-600/25 group-hover:scale-105 transition-transform">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                Civic<span className="text-teal-600 dark:text-teal-400">Pulse</span>
              </h1>
              
            </div>
          </div>

          {/* Desktop Navigation */}
          {!currentUser ? (
            <nav className="hidden lg:flex items-center gap-1">
              {[
                { id: 'how-it-works', label: 'How It Works' },
                { id: 'categories', label: 'Categories' },
                { id: 'resolved', label: 'Resolved' },
                { id: 'faq', label: 'FAQ' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateSection(item.id)}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          ) : (
            <nav className="hidden lg:flex items-center gap-1.5 bg-slate-100/80 dark:bg-slate-900 p-1 rounded-full border border-slate-200/80 dark:border-slate-800">
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSwitchTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                      isActive
                        ? tab.cta
                          ? 'bg-gradient-to-r from-teal-600 to-sky-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs'
                        : tab.cta
                        ? 'text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {currentUser ? (
              <div className="hidden lg:flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-full bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-600 to-sky-600 text-white flex items-center justify-center text-xs font-bold">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="leading-tight">
                  <div className="max-w-28 truncate text-xs font-bold text-slate-900 dark:text-white">
                    {currentUser.name}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-semibold">
                    {isAdmin ? (
                      <span className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-0.5">
                        <Shield className="w-3 h-3" /> Ward Admin
                      </span>
                    ) : (
                      <span className="text-teal-600 dark:text-teal-400 inline-flex items-center gap-0.5">
                        <User className="w-3 h-3" /> Citizen
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign Out"
                  className="ml-1 p-1.5 rounded-full text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigatePage('login')}
                  className={currentPage === 'login' ? 'text-teal-600 dark:text-teal-400' : ''}
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onNavigatePage('signup')}
                >
                  Get Started
                </Button>
              </div>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-teal-500 hover:text-teal-600 dark:hover:text-teal-400 transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Menu"
              className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-xs flex justify-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-80 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-teal-600" /> CivicPulse
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {currentUser && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 mb-5">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-600 to-sky-600 text-white flex items-center justify-center font-bold">
                    {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {currentUser.email}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                {!currentUser ? (
                  <>
                    {[
                      { id: 'how-it-works', label: 'How It Works' },
                      { id: 'categories', label: 'Categories' },
                      { id: 'resolved', label: 'Recently Resolved' },
                      { id: 'faq', label: 'FAQ' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigateSection(item.id)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-600 dark:hover:text-teal-400"
                      >
                        {item.label}
                      </button>
                    ))}
                  </>
                ) : (
                  navTabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => onSwitchTab(tab.id)}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                          isActive
                            ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              {!currentUser ? (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => onNavigatePage('login')}
                  >
                    Sign In
                  </Button>
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={() => onNavigatePage('signup')}
                  >
                    Get Started Free
                  </Button>
                </>
              ) : (
                <Button variant="danger" className="w-full" onClick={onLogout}>
                  <LogOut className="w-4 h-4" /> Sign Out
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;
