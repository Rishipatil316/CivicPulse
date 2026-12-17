import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Shield,
  CheckCircle2,
  KeyRound,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { registerUser, verifyOTP, resendOTP, loginUser } from '../api/issueApi';
import Button from './ui/Button';
import Badge from './ui/Badge';

function Auth({ onLoginSuccess, initialMode = 'login', onSwitchMode, onGoHome }) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [isVerifying, setIsVerifying] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'citizen',
  });

  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null); // 'admin' | 'citizen' | null
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    setIsLogin(initialMode === 'login');
    setError(null);
    setMessage(null);
  }, [initialMode]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleInputChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError(null);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!emailRegex.test(formData.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const response = await registerUser({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
      });
      setMessage(response.data.message || 'OTP verification code sent to your email.');
      setIsVerifying(true);
      setCountdown(60);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (otp.trim().length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const response = await verifyOTP({
        email: formData.email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      setMessage(response.data.message || 'Email verified successfully! You can now sign in.');
      setIsVerifying(false);
      setIsLogin(true);
      setOtp('');
      if (onSwitchMode) onSwitchMode('login');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (countdown > 0) return;
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const response = await resendOTP(formData.email.trim().toLowerCase());
      setMessage(response.data.message || 'A fresh OTP has been sent to your email.');
      setCountdown(60);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!formData.email.trim() || !formData.password) {
      setError('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    try {
      const response = await loginUser({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });
      const { token, user } = response.data;
      onLoginSuccess(token, user);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (roleType) => {
    setError(null);
    setMessage(null);
    setDemoLoading(roleType);
    const email = roleType === 'admin' ? 'admin@civicpulse.in' : 'citizen@civicpulse.in';
    const password = 'Demo@123';

    try {
      const response = await loginUser({ email, password });
      const { token, user } = response.data;
      onLoginSuccess(token, user);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Demo account not found. Run `npm run seed` in backend/ to initialize demo data.'
      );
    } finally {
      setDemoLoading(null);
    }
  };

  const switchMode = (mode) => {
    setIsLogin(mode === 'login');
    setError(null);
    setMessage(null);
    if (onSwitchMode) onSwitchMode(mode);
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-6 px-2">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
      >
        {/* LEFT BRANDED VISUAL PANEL */}
        <div className="relative hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-teal-700 via-teal-600 to-sky-700 text-white overflow-hidden">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />

          <div className="relative">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2.5 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-extrabold tracking-tight">CivicPulse</span>
            </button>

            <div className="mt-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Smart Municipal & Citizen Hub</span>
              </div>
              <h2 className="text-3xl font-extrabold leading-tight text-white">
                Make every neighborhood safer, cleaner, and accountable.
              </h2>
              <p className="text-sm text-teal-50/90 leading-relaxed">
                Report local infrastructure hazards with GPS precision, upvote community priorities, and track verified resolutions in real time.
              </p>
            </div>
          </div>

          <div className="relative space-y-3 mt-8">
            {[
              'Interactive GPS pin & photo evidence upload',
              'Community upvoting to prioritize urgent hazards',
              'Real-time status timeline & ward analytics',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm text-teal-50">
                <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT FORM PANEL */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          {/* Mobile Brand Header */}
          <div className="flex items-center justify-between lg:hidden mb-6">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white font-bold cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-600 to-sky-600 flex items-center justify-center text-white">
                <MapPin className="w-4 h-4" />
              </div>
              <span>CivicPulse</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="text-xs font-semibold text-slate-500 hover:text-teal-600 cursor-pointer"
            >
              ← Home
            </button>
          </div>

          {isVerifying ? (
            /* OTP VERIFICATION VIEW */
            <div className="space-y-6">
              <div>
                <Badge variant="primary" className="mb-2">Email Verification</Badge>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  Verify your account
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Enter the 6-digit code sent to{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{formData.email}</strong>
                </p>
              </div>

              {message && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
                  {message}
                </div>
              )}
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleVerifyOTP} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    6-Digit OTP Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      name="otp"
                      maxLength="6"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      autoFocus
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tracking-[0.35em] font-bold text-center focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                  Verify & Continue
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsVerifying(false);
                    switchMode('login');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-teal-600 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </button>
                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={loading || countdown > 0}
                  className="font-semibold text-teal-600 dark:text-teal-400 disabled:opacity-50 cursor-pointer"
                >
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          ) : (
            /* LOGIN / SIGNUP VIEW */
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {isLogin ? 'Welcome back' : 'Create your account'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {isLogin
                    ? 'Sign in to report issues, upvote hazards, and track progress.'
                    : 'Join CivicPulse to collaborate with your neighborhood and ward team.'}
                </p>
              </div>

              {message && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
                  {message}
                </div>
              )}
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={isLogin ? handleLogin : handleRegister} className="space-y-4">
                {!isLogin && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        name="name"
                        placeholder="e.g. Aarav Kulkarni"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder={isLogin ? 'Enter your password' : 'At least 6 characters'}
                      required
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {!isLogin && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Account Role
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, role: 'citizen' }))}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          formData.role === 'citizen'
                            ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-sm">
                          <User className="w-4 h-4" /> Citizen
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">Report & Upvote</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, role: 'admin' }))}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          formData.role === 'admin'
                            ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-sm">
                          <Shield className="w-4 h-4" /> Ward Admin
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">Resolve & Track</div>
                      </button>
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={Boolean(demoLoading)}
                  className="w-full"
                >
                  {isLogin ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>

              {/* Quick Demo Logins */}
              {isLogin && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <p className="text-xs font-semibold text-center text-slate-500 dark:text-slate-400">
                    Instant Portfolio Demo Access
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      loading={demoLoading === 'citizen'}
                      disabled={loading || Boolean(demoLoading)}
                      onClick={() => handleDemoLogin('citizen')}
                    >
                      <User className="w-3.5 h-3.5" /> Demo User
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={demoLoading === 'admin'}
                      disabled={loading || Boolean(demoLoading)}
                      onClick={() => handleDemoLogin('admin')}
                    >
                      <Shield className="w-3.5 h-3.5 text-amber-500" /> Demo Admin
                    </Button>
                  </div>
                </div>
              )}

              <div className="text-center text-sm text-slate-500 dark:text-slate-400">
                {isLogin ? (
                  <>
                    New to CivicPulse?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default Auth;
