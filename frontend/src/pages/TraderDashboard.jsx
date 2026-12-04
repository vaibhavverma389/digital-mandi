import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  MapPin,
  Scale,
  Sparkles,
  Filter,
  Gavel,
  CheckCircle2,
  Clock,
  Store,
  Phone,
  X,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../lib/api';
import { formatINR, getStoredUser } from '../lib/format';

export default function TraderDashboard() {
  const [crops, setCrops] = useState([]);
  const [myBids, setMyBids] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [gradeFilter, setGradeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [bidTab, setBidTab] = useState('all');
  const [activeBidCrop, setActiveBidCrop] = useState(null);
  const [toast, setToast] = useState(null);

  const user = getStoredUser();

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }, []);

  const fetchCrops = useCallback(async () => {
    try {
      const [cropsRes, bidsRes] = await Promise.all([
        api.get(`/crops?search=${encodeURIComponent(search)}`),
        api.get('/bids/trader'),
      ]);
      setCrops(Array.isArray(cropsRes.data) ? cropsRes.data : []);
      setMyBids(Array.isArray(bidsRes.data) ? bidsRes.data : []);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to fetch marketplace listings.');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    let active = true;
    const loadMarketplace = async () => {
      try {
        const [cropsRes, bidsRes] = await Promise.all([
          api.get(`/crops?search=${encodeURIComponent(search)}`),
          api.get('/bids/trader'),
        ]);
        if (!active) return;
        setCrops(Array.isArray(cropsRes.data) ? cropsRes.data : []);
        setMyBids(Array.isArray(bidsRes.data) ? bidsRes.data : []);
      } catch (err) {
        console.error(err);
        if (active) showToast('error', 'Failed to fetch marketplace listings.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMarketplace();
    return () => {
      active = false;
    };
  }, [search, showToast]);

  const displayedCrops = useMemo(() => {
    let list = [...crops];

    if (gradeFilter !== 'all') {
      list = list.filter((c) =>
        (c.quality_score || 'Grade A').toLowerCase().includes(gradeFilter)
      );
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => Number(a.expected_price) - Number(b.expected_price));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => Number(b.expected_price) - Number(a.expected_price));
    } else if (sortBy === 'qty-desc') {
      list.sort((a, b) => Number(b.quantity) - Number(a.quantity));
    }

    return list;
  }, [crops, gradeFilter, sortBy]);

  const filteredBids = useMemo(() => {
    if (bidTab === 'all') return myBids;
    return myBids.filter((b) => b.status === bidTab);
  }, [myBids, bidTab]);

  const pendingCount = useMemo(
    () => myBids.filter((b) => b.status === 'pending').length,
    [myBids]
  );
  const acceptedCount = useMemo(
    () => myBids.filter((b) => b.status === 'accepted').length,
    [myBids]
  );

  return (
    <div className="space-y-8">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border backdrop-blur-md text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-teal-500/15 border-teal-500/30 text-teal-200'
                : 'bg-rose-500/15 border-rose-500/30 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
            Trader Marketplace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
            {user?.name ? `Welcome, ${user.name}` : 'Marketplace'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse AI-verified harvests, filter by grade, and place competitive bids.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Store className="w-5 h-5 text-teal-400" />}
          label="Live Listings"
          value={crops.length}
          tone="teal"
        />
        <StatCard
          icon={<Gavel className="w-5 h-5 text-cyan-400" />}
          label="Total Bids"
          value={myBids.length}
          tone="cyan"
        />
        <StatCard
          icon={<Clock className="w-5 h-5 text-amber-400" />}
          label="Pending Offers"
          value={pendingCount}
          tone="amber"
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          label="Won Deals"
          value={acceptedCount}
          tone="emerald"
        />
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crops, locations, or grades..."
              className="w-full bg-slate-900/75 border border-white/10 rounded-2xl pl-12 pr-10 py-3.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/60 backdrop-blur-md text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`px-5 py-3.5 rounded-2xl border transition-all flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer ${
              showFilters || gradeFilter !== 'all' || sortBy !== 'newest'
                ? 'bg-teal-500/15 border-teal-500/40 text-teal-300'
                : 'bg-slate-900/75 border-white/10 text-slate-300 hover:text-white hover:border-white/20'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>

        {showFilters && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-slate-900/80 border border-white/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Grade:
              </span>
              {[
                { id: 'all', label: 'All Grades' },
                { id: 'grade a', label: 'Grade A' },
                { id: 'grade b', label: 'Grade B' },
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGradeFilter(g.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    gradeFilter === g.id
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                      : 'bg-slate-950/60 text-slate-400 border border-white/10 hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                Sort:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full sm:w-auto bg-slate-950 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
              >
                <option value="newest">Default</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="qty-desc">Quantity: High to Low</option>
              </select>
            </div>
          </motion.div>
        )}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Marketplace Listings */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-lg font-bold text-white">Available Market</h2>
            <span className="text-xs text-slate-400">
              Showing {displayedCrops.length} {displayedCrops.length === 1 ? 'listing' : 'listings'}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[0, 1, 2, 3].map((s) => (
                <div
                  key={s}
                  className="h-80 rounded-2xl bg-slate-900/70 border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : displayedCrops.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/50 border border-dashed border-white/15 p-10 text-center">
              <Store className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-300 font-semibold mb-1">No matching crops found</p>
              <p className="text-sm text-slate-500">
                Try clearing your search query or adjusting the grade filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {displayedCrops.map((crop, i) => (
                <MarketCard
                  key={crop._id}
                  crop={crop}
                  delay={Math.min(i * 0.06, 0.3)}
                  onSelectForBid={() => setActiveBidCrop(crop)}
                />
              ))}
            </div>
          )}
        </div>

        {/* My Bids */}
        <div className="space-y-5">
          <div className="flex flex-col gap-3 border-b border-white/10 pb-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">My Bids</h2>
              <span className="text-xs text-slate-400">{myBids.length} total</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending' },
                { id: 'accepted', label: 'Accepted' },
                { id: 'rejected', label: 'Rejected' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setBidTab(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    bidTab === tab.id
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                      : 'text-slate-400 hover:text-white bg-slate-900/60 border border-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredBids.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/50 border border-white/10 p-6 text-center">
              <p className="text-slate-400 text-sm">
                {myBids.length === 0
                  ? "You haven't placed any bids yet."
                  : `No ${bidTab} bids found.`}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBids.map((bid) => (
                <div
                  key={bid._id}
                  className={`bg-slate-900/70 backdrop-blur-md rounded-2xl p-4 sm:p-5 border transition-colors ${
                    bid.status === 'accepted'
                      ? 'border-teal-500/50 shadow-lg shadow-teal-500/10'
                      : 'border-white/10'
                  }`}
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <p className="font-bold text-white capitalize">
                        {bid.crop_id?.type || 'Crop'}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Your Offer:{' '}
                        <span className="text-teal-300 font-bold text-sm">
                          {formatINR(bid.bid_amount)}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                        bid.status === 'accepted'
                          ? 'bg-teal-500/20 text-teal-300 border-teal-500/30'
                          : bid.status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {bid.status}
                    </span>
                  </div>

                  {bid.status === 'accepted' && bid.crop_id?.farmer_id && (
                    <div className="mt-4 pt-3.5 border-t border-white/10 space-y-1.5">
                      <p className="text-[11px] text-teal-400 uppercase tracking-wider font-bold">
                        Deal Closed — Farmer Contact
                      </p>
                      <p className="text-sm text-white font-medium">
                        {bid.crop_id.farmer_id.name}
                      </p>
                      {bid.crop_id.farmer_id.phone && (
                        <a
                          href={`tel:${bid.crop_id.farmer_id.phone}`}
                          className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-teal-300 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5 text-teal-400" />
                          {bid.crop_id.farmer_id.phone}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Place Bid Modal */}
      {activeBidCrop && (
        <PlaceBidModal
          crop={activeBidCrop}
          onClose={() => setActiveBidCrop(null)}
          onSuccess={() => {
            setActiveBidCrop(null);
            showToast('success', 'Bid placed successfully! The farmer will review your offer.');
            fetchCrops();
          }}
        />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const toneBorder = {
    teal: 'border-teal-500/20 bg-teal-500/10',
    cyan: 'border-cyan-500/20 bg-cyan-500/10',
    amber: 'border-amber-500/20 bg-amber-500/10',
    emerald: 'border-emerald-500/20 bg-emerald-500/10',
  };

  return (
    <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 sm:p-5 backdrop-blur-md flex items-center gap-4">
      <div className={`p-3 rounded-xl border ${toneBorder[tone]}`}>{icon}</div>
      <div>
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="text-2xl font-extrabold text-white">{value}</p>
      </div>
    </div>
  );
}

function MarketCard({ crop, delay, onSelectForBid }) {
  const quality = crop.quality_score || 'Grade A (Premium)';
  const farmer = crop.farmer_id?.name || 'Farmer';
  const location = crop.farmer_id?.location || 'India';
  const photo = crop.photos?.[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="bg-slate-900/70 backdrop-blur-md rounded-2xl border border-white/10 hover:border-teal-500/45 transition-all overflow-hidden group flex flex-col shadow-xl shadow-black/20"
    >
      <div className="relative h-48 w-full bg-slate-950 overflow-hidden">
        {photo ? (
          <img
            src={photo}
            alt={crop.type}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-600">
            <Scale className="w-10 h-10 mb-2 opacity-60" />
            <span className="text-xs font-medium">No Image Provided</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
        <span className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-sm text-teal-300 px-2.5 py-1 rounded-lg text-xs font-bold border border-teal-500/30 flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          {quality.split(' ')[0]} {quality.split(' ')[1] || ''}
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex justify-between items-start gap-2 mb-3">
          <h3 className="text-xl font-bold text-white capitalize group-hover:text-teal-300 transition-colors">
            {crop.type}
          </h3>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-lg">
            <Scale className="w-3.5 h-3.5 text-teal-400" />
            {crop.quantity} Qtl
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-slate-400 text-xs mb-5">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-500/30 to-emerald-500/30 border border-white/10 flex items-center justify-center text-white font-bold uppercase shrink-0">
            {farmer[0]}
          </div>
          <span className="text-slate-200 font-medium truncate">{farmer}</span>
          <span className="flex items-center gap-1 ml-auto text-slate-400 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            {location}
          </span>
        </div>

        <div className="border-t border-white/10 pt-4 mt-auto flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-0.5">
              Asking Price
            </p>
            <p className="text-xl font-extrabold text-white">
              {formatINR(crop.expected_price)}
            </p>
          </div>
          <button
            onClick={onSelectForBid}
            data-pulse-click="trader_place_bid"
            data-pulse-label={`Bid on ${crop.type}`}
            className="bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-lg shadow-teal-500/20 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            Place Bid
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function PlaceBidModal({ crop, onClose, onSuccess }) {
  const asking = Number(crop.expected_price) || 0;
  const [amount, setAmount] = useState(asking ? String(asking) : '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const quickOffers = useMemo(() => {
    if (!asking) return [];
    return [
      { label: '-5%', value: Math.round(asking * 0.95) },
      { label: 'Asking', value: asking },
      { label: '+5%', value: Math.round(asking * 1.05) },
    ];
  }, [asking]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) {
      setError('Please enter a valid bid amount in ₹.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await api.post('/bids', {
        crop_id: crop._id,
        bid_amount: numeric,
      });
      onSuccess();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to place bid');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-slate-900 border border-white/15 w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-400 to-emerald-400" />
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-xl font-extrabold text-white mb-1 capitalize">
          Place Bid — {crop.type}
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Listed by {crop.farmer_id?.name || 'Farmer'} • {crop.quantity} Quintals
        </p>

        <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-4 mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Farmer Asking Price</p>
            <p className="text-xl font-extrabold text-teal-300">{formatINR(asking)}</p>
          </div>
          {crop.quality_score && (
            <span className="px-2.5 py-1 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-semibold">
              {crop.quality_score}
            </span>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-300 px-3.5 py-2.5 rounded-xl mb-4 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Your Bid Amount (₹)
            </label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-4 py-3 text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-teal-500/60"
              placeholder="Enter amount in ₹"
              required
            />
          </div>

          {quickOffers.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {quickOffers.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => setAmount(String(q.value))}
                  className="px-2.5 py-2 rounded-xl bg-slate-950/60 hover:bg-teal-500/15 border border-white/10 hover:border-teal-500/30 text-xs text-slate-300 hover:text-teal-200 transition-colors cursor-pointer"
                >
                  <span className="block text-[10px] text-slate-500">{q.label}</span>
                  <span className="font-bold">{formatINR(q.value)}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 py-3 rounded-xl font-bold text-sm shadow-lg shadow-teal-500/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting Bid...' : 'Submit Bid'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
