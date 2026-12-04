import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Activity,
  ShieldCheck,
  Cpu,
  Image as ImageIcon,
  Sparkles,
  Scale,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import api from '../lib/api';
import { formatINR, getStoredUser } from '../lib/format';

export default function Home() {
  const [recentCrops, setRecentCrops] = useState([]);
  const [loadingCrops, setLoadingCrops] = useState(true);

  const token = localStorage.getItem('token');
  const user = getStoredUser();
  const dashboardPath = user?.role === 'Trader' ? '/dashboard/trader' : '/dashboard/farmer';

  useEffect(() => {
    const fetchCrops = async () => {
      try {
        const res = await api.get('/crops');
        setRecentCrops(Array.isArray(res.data) ? res.data.slice(0, 3) : []);
      } catch (error) {
        console.error('Error fetching crops:', error);
      } finally {
        setLoadingCrops(false);
      }
    };
    fetchCrops();
  }, []);

  return (
    <div className="flex flex-col items-center text-center pt-4 sm:pt-8 pb-12 space-y-24">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-4xl mx-auto"
      >
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs sm:text-sm font-medium mb-8 shadow-sm shadow-emerald-500/10">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          AI-Powered Agriculture Marketplace
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight mb-6 text-white leading-[1.08]">
          Empowering Farmers with{' '}
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
            Smart Trading
          </span>
        </h1>

        <p className="text-base sm:text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
          Connect directly with verified traders, get AI-driven mandi price suggestions, and assess crop quality in seconds—zero middlemen, full transparency.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {token ? (
            <Link
              to={dashboardPath}
              data-pulse-click="hero_open_dashboard"
              data-pulse-label="Hero Open Dashboard"
              className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-2xl font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/25 hover:-translate-y-0.5"
            >
              Open My Dashboard
              <ArrowRight className="w-5 h-5" />
            </Link>
          ) : (
            <>
              <Link
                to="/register"
                data-pulse-click="hero_start_trading"
                data-pulse-label="Start Trading Now"
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-2xl font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/25 hover:-translate-y-0.5"
              >
                Start Trading Now
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto px-8 py-4 bg-slate-900/80 hover:bg-slate-800 text-slate-100 border border-white/10 hover:border-white/20 rounded-2xl font-semibold text-base sm:text-lg transition-all flex items-center justify-center"
              >
                Sign In
              </Link>
            </>
          )}
        </div>

        {/* Value Metrics Strip */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
          <StatPill label="Instant AI Grading" value="Computer Vision" />
          <StatPill label="Pricing Model" value="Market Trend Driven" />
          <StatPill label="Direct Settlement" value="Verified Traders" />
        </div>
      </motion.section>

      {/* Core Capabilities */}
      <section className="w-full max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard
            icon={<Cpu className="w-7 h-7 text-emerald-400" />}
            accent="emerald"
            title="AI Quality Check"
            description="Upload a photo of your harvest and let our AI grade crop quality instantly before publishing to the mandi."
            delay={0.1}
          />
          <FeatureCard
            icon={<Activity className="w-7 h-7 text-teal-400" />}
            accent="teal"
            title="Smart Pricing"
            description="Receive dynamic price benchmarks calibrated to crop type, quantity, and live marketplace demand."
            delay={0.2}
          />
          <FeatureCard
            icon={<ShieldCheck className="w-7 h-7 text-cyan-400" />}
            accent="cyan"
            title="Secure Bidding"
            description="Review competing trader bids side-by-side and unlock direct buyer contact as soon as you accept."
            delay={0.3}
          />
        </div>
      </section>

      {/* How It Works */}
      <section className="w-full max-w-6xl rounded-3xl bg-slate-900/60 border border-white/10 p-6 sm:p-10 backdrop-blur-md text-left">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Simple 3-Step Flow
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              From Harvest to Deal in Minutes
            </h2>
          </div>
          <p className="text-sm text-slate-400 max-w-md">
            Built for both farmers and wholesale traders with real-time status updates and transparent pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StepCard
            step="01"
            title="List & Upload Crop"
            description="Enter crop type, quintal quantity, and upload a harvest photo from your phone or desktop."
          />
          <StepCard
            step="02"
            title="AI Grade & Price"
            description="Our AI assigns a quality grade and suggests an expected market price you can review or customize."
          />
          <StepCard
            step="03"
            title="Compare Bids & Close"
            description="Traders bid on verified listings; accept the best offer to exchange verified contact details."
          />
        </div>
      </section>

      {/* Fresh Market Listings */}
      {(loadingCrops || recentCrops.length > 0) && (
        <section className="w-full max-w-6xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 text-left">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
                Live Marketplace
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold text-white mt-1">
                Fresh Market Listings
              </h2>
              <p className="text-slate-400 mt-1">
                Discover AI-verified crops listed directly by farmers
              </p>
            </div>
            <Link
              to={token ? dashboardPath : '/register'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/30 text-emerald-300 text-sm font-semibold transition-all self-start sm:self-auto"
            >
              View All Listings
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingCrops ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="rounded-2xl bg-slate-900/70 border border-white/10 overflow-hidden animate-pulse"
                >
                  <div className="h-48 bg-slate-800" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 w-1/2 bg-slate-800 rounded" />
                    <div className="h-4 w-1/3 bg-slate-800 rounded" />
                    <div className="pt-4 border-t border-white/5 flex justify-between">
                      <div className="h-6 w-20 bg-slate-800 rounded" />
                      <div className="h-6 w-16 bg-slate-800 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recentCrops.map((crop, index) => (
                <CropCard key={crop._id} crop={crop} delay={0.1 * (index + 1)} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <div className="px-4 py-3 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-sm flex items-center justify-center gap-2.5">
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      <div className="text-left">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm font-semibold text-white">{value}</p>
      </div>
    </div>
  );
}

function StepCard({ step, title, description }) {
  return (
    <div className="p-5 rounded-2xl bg-slate-950/60 border border-white/10 hover:border-emerald-500/30 transition-colors">
      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-bold mb-3">
        Step {step}
      </span>
      <h3 className="text-lg font-bold text-white mb-1.5">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed">{description}</p>
    </div>
  );
}

function CropCard({ crop, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
      className="rounded-2xl bg-slate-900/70 border border-white/10 overflow-hidden hover:border-emerald-500/40 transition-all text-left backdrop-blur-md shadow-xl shadow-black/20 flex flex-col group"
    >
      <div className="relative h-48 w-full bg-slate-950 overflow-hidden">
        {crop.photos && crop.photos.length > 0 ? (
          <img
            src={crop.photos[0]}
            alt={crop.type}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-600">
            <ImageIcon className="w-10 h-10 mb-2 opacity-60" />
            <span className="text-xs font-medium">No Image Provided</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
        <div className="absolute top-3 right-3 px-3 py-1 bg-emerald-500/90 backdrop-blur-sm text-slate-950 text-xs font-bold rounded-full shadow-lg">
          Available
        </div>
        {crop.quality_score && (
          <div className="absolute bottom-3 left-3 px-2.5 py-1 bg-slate-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-semibold rounded-lg flex items-center gap-1 backdrop-blur-sm">
            <Sparkles className="w-3 h-3" />
            {crop.quality_score}
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-3">
          <h3 className="text-xl font-bold text-white capitalize group-hover:text-emerald-300 transition-colors">
            {crop.type}
          </h3>
          {crop.farmer_id?.location && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              {crop.farmer_id.location}
            </span>
          )}
        </div>

        <div className="flex justify-between items-end mt-auto pt-4 border-t border-white/10">
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Expected Price</p>
            <p className="text-xl font-extrabold text-emerald-400">
              {formatINR(crop.expected_price)}
              <span className="text-xs text-slate-500 font-normal ml-1">total</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 mb-0.5">Quantity</p>
            <p className="text-sm font-semibold text-slate-200 inline-flex items-center gap-1">
              <Scale className="w-3.5 h-3.5 text-slate-400" />
              {crop.quantity} <span className="text-xs text-slate-500">Qtl</span>
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function FeatureCard({ icon, title, description, delay, accent }) {
  const glowMap = {
    emerald: 'group-hover:border-emerald-500/40 bg-emerald-500/10 border-emerald-500/20',
    teal: 'group-hover:border-teal-500/40 bg-teal-500/10 border-teal-500/20',
    cyan: 'group-hover:border-cyan-500/40 bg-cyan-500/10 border-cyan-500/20',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
      className="group p-6 sm:p-7 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-emerald-500/30 hover:bg-slate-900/90 transition-all text-left backdrop-blur-md shadow-lg shadow-black/20"
    >
      <div
        className={`w-13 h-13 rounded-2xl border flex items-center justify-center mb-5 transition-colors ${glowMap[accent]}`}
      >
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white mb-2.5">{title}</h3>
      <p className="text-sm sm:text-base text-slate-400 leading-relaxed">{description}</p>
    </motion.div>
  );
}
