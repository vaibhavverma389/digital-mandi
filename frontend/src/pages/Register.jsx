import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  MapPin,
  Phone,
  ArrowRight,
  Tractor,
  Store,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import api from '../lib/api';
import { getStoredUser } from '../lib/format';

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Farmer',
    location: '',
    phone: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = getStoredUser();
    if (token && user) {
      navigate(user.role === 'Farmer' ? '/dashboard/farmer' : '/dashboard/trader', {
        replace: true,
      });
    }
  }, [navigate]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/register', formData);

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      navigate(formData.role === 'Farmer' ? '/dashboard/farmer' : '/dashboard/trader');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const isFarmer = formData.role === 'Farmer';

  return (
    <div className="flex items-center justify-center min-h-[80vh] py-6">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="relative w-full max-w-xl p-7 sm:p-9 rounded-3xl bg-slate-900/75 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/40 overflow-hidden"
      >
        <div
          className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r transition-colors ${
            isFarmer ? 'from-emerald-400 to-teal-400' : 'from-teal-400 to-cyan-400'
          }`}
        />

        <div className="text-center mb-7">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-1.5">
            Create Your Account
          </h2>
          <p className="text-sm text-slate-400">
            Join India&apos;s smart AI-powered agriculture marketplace
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-xl mb-6 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Select Account Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'Farmer' })}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                  isFarmer
                    ? 'border-emerald-500/70 bg-emerald-500/15 text-white shadow-lg shadow-emerald-500/10'
                    : 'border-white/10 bg-slate-950/50 text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                <div
                  className={`p-2 rounded-xl ${
                    isFarmer ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Tractor className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">I am a Farmer</p>
                  <p className="text-xs text-slate-400">List crops &amp; accept bids</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'Trader' })}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                  !isFarmer
                    ? 'border-teal-500/70 bg-teal-500/15 text-white shadow-lg shadow-teal-500/10'
                    : 'border-white/10 bg-slate-950/50 text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                <div
                  className={`p-2 rounded-xl ${
                    !isFarmer ? 'bg-teal-500/20 text-teal-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">I am a Trader</p>
                  <p className="text-xs text-slate-400">Browse market &amp; bid</p>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Full Name"
              icon={<User className="w-4 h-4" />}
              name="name"
              type="text"
              placeholder="Ramesh Kumar"
              value={formData.name}
              onChange={handleChange}
            />
            <InputField
              label="Email Address"
              icon={<Mail className="w-4 h-4" />}
              name="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
            />

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-11 py-3 border border-white/10 bg-slate-950/70 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 focus:border-emerald-500/50 transition-all text-sm"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <InputField
              label="Phone Number"
              icon={<Phone className="w-4 h-4" />}
              name="phone"
              type="text"
              placeholder="+91 98765 43210"
              value={formData.phone}
              onChange={handleChange}
            />

            <div className="sm:col-span-2">
              <InputField
                label="Mandi / City Location"
                icon={<MapPin className="w-4 h-4" />}
                name="location"
                type="text"
                placeholder="e.g. Indore, Madhya Pradesh"
                value={formData.location}
                onChange={handleChange}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full flex items-center justify-center gap-2 py-3.5 mt-2 rounded-xl text-sm font-bold text-slate-950 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
              isFarmer
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-emerald-500/25'
                : 'bg-gradient-to-r from-teal-400 to-cyan-400 hover:from-teal-300 hover:to-cyan-300 shadow-teal-500/25'
            }`}
          >
            {loading ? 'Creating Account...' : `Create ${formData.role} Account`}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{' '}
          <Link
            to="/login"
            className={`font-semibold transition-colors ${
              isFarmer ? 'text-emerald-400 hover:text-emerald-300' : 'text-teal-400 hover:text-teal-300'
            }`}
          >
            Sign in here
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

function InputField({ label, icon, name, type, placeholder, value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
          {icon}
        </div>
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          className="block w-full pl-10 pr-3.5 py-3 border border-white/10 bg-slate-950/70 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 focus:border-emerald-500/50 transition-all text-sm"
          placeholder={placeholder}
          required
        />
      </div>
    </div>
  );
}
