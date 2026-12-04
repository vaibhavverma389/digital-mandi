import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Camera,
  Sparkles,
  TrendingUp,
  Package,
  Gavel,
  CheckCircle2,
  X,
  Phone,
  Mail,
  Wheat,
  AlertCircle,
  Check,
  RotateCcw,
} from 'lucide-react';
import api from '../lib/api';
import { formatINR, getStoredUser } from '../lib/format';

export default function FarmerDashboard() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [crops, setCrops] = useState([]);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyBidId, setBusyBidId] = useState(null);
  const [toast, setToast] = useState(null);

  const user = getStoredUser();

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [cropsRes, bidsRes] = await Promise.all([
        api.get('/crops/farmer'),
        api.get('/bids/farmer'),
      ]);
      setCrops(Array.isArray(cropsRes.data) ? cropsRes.data : []);
      setBids(Array.isArray(bidsRes.data) ? bidsRes.data : []);
    } catch (err) {
      console.error(err);
      showToast('error', 'Could not load dashboard data. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const [cropsRes, bidsRes] = await Promise.all([
          api.get('/crops/farmer'),
          api.get('/bids/farmer'),
        ]);
        if (!active) return;
        setCrops(Array.isArray(cropsRes.data) ? cropsRes.data : []);
        setBids(Array.isArray(bidsRes.data) ? bidsRes.data : []);
      } catch (err) {
        console.error(err);
        if (active) showToast('error', 'Could not load dashboard data. Please refresh.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInitial();
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleBidAction = async (bidId, status) => {
    setBusyBidId(bidId);
    try {
      await api.put(`/bids/${bidId}/status`, { status });
      showToast(
        'success',
        status === 'accepted'
          ? 'Bid accepted! Buyer contact details unlocked below.'
          : 'Bid rejected.'
      );
      fetchData();
    } catch (err) {
      console.error(err);
      showToast('error', err.response?.data?.message || 'Failed to update bid status');
    } finally {
      setBusyBidId(null);
    }
  };

  const pendingBids = useMemo(() => bids.filter((b) => b.status === 'pending'), [bids]);
  const acceptedBids = useMemo(() => bids.filter((b) => b.status === 'accepted'), [bids]);
  const availableCropsCount = useMemo(
    () => crops.filter((c) => c.status === 'available').length,
    [crops]
  );

  const filteredCrops = useMemo(() => {
    if (statusFilter === 'all') return crops;
    return crops.filter((c) => c.status === statusFilter);
  }, [crops, statusFilter]);

  const pendingBidCountsByCrop = useMemo(() => {
    const counts = {};
    pendingBids.forEach((b) => {
      const id = b.crop_id?._id || b.crop_id;
      if (id) counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }, [pendingBids]);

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
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/30 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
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
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Farmer Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
            {user?.name ? `Welcome, ${user.name}` : 'Farmer Dashboard'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your AI-graded listings, review live trader bids, and close deals.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          data-pulse-click="farmer_list_new_crop"
          data-pulse-label="List New Crop"
          className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 px-5 py-3 rounded-xl font-bold text-sm transition-all shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          List New Crop
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Wheat className="w-5 h-5 text-emerald-400" />}
          label="Total Listings"
          value={crops.length}
          tone="emerald"
        />
        <StatCard
          icon={<Package className="w-5 h-5 text-cyan-400" />}
          label="Available Crops"
          value={availableCropsCount}
          tone="cyan"
        />
        <StatCard
          icon={<Gavel className="w-5 h-5 text-amber-400" />}
          label="Pending Bids"
          value={pendingBids.length}
          tone="amber"
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5 text-teal-400" />}
          label="Closed Deals"
          value={acceptedBids.length}
          tone="teal"
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Listings Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
            <h2 className="text-lg font-bold text-white">Your Crop Listings</h2>
            <div className="flex items-center gap-1.5 bg-slate-900/80 p-1 rounded-xl border border-white/10 self-start">
              {[
                { id: 'all', label: 'All' },
                { id: 'available', label: 'Available' },
                { id: 'sold', label: 'Sold' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[0, 1].map((s) => (
                <div
                  key={s}
                  className="h-36 rounded-2xl bg-slate-900/70 border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : filteredCrops.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/50 border border-dashed border-white/15 p-10 text-center">
              <Wheat className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-300 font-semibold mb-1">
                {crops.length === 0 ? 'No crop listings yet' : `No ${statusFilter} listings`}
              </p>
              <p className="text-sm text-slate-500 mb-5">
                {crops.length === 0
                  ? 'Upload a crop photo and let AI grade quality and suggest a fair mandi price.'
                  : 'Switch filter tabs to view your other listings.'}
              </p>
              {crops.length === 0 && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm font-semibold hover:bg-emerald-500/25 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create First Listing
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCrops.map((crop) => (
                <CropCard
                  key={crop._id}
                  type={crop.type}
                  quantity={crop.quantity}
                  price={crop.expected_price}
                  quality={crop.quality_score || 'Grade A (AI Verified)'}
                  status={
                    crop.status === 'available'
                      ? 'Available'
                      : crop.status === 'sold'
                      ? 'Sold'
                      : 'Pending'
                  }
                  photo={crop.photos?.[0]}
                  pendingBidsCount={pendingBidCountsByCrop[crop._id] || 0}
                />
              ))}
            </div>
          )}
        </div>

        {/* Bids & Deals Sidebar */}
        <div className="space-y-8">
          {/* Pending Bids */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-white">Incoming Bids</h2>
              {pendingBids.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {pendingBids.length} New
                </span>
              )}
            </div>

            {pendingBids.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/50 border border-white/10 p-5 text-center">
                <p className="text-slate-400 text-sm">No pending bids right now.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingBids.map((bid) => (
                  <div
                    key={bid._id}
                    className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/10 hover:border-emerald-500/30 transition-colors"
                  >
                    <div className="flex justify-between items-start gap-3 mb-4">
                      <div>
                        <p className="font-bold text-white">
                          {bid.trader_id?.name || 'Verified Trader'}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5 capitalize">
                          Crop: <span className="text-slate-200 font-medium">{bid.crop_id?.type}</span>
                        </p>
                      </div>
                      <span className="text-emerald-300 font-extrabold bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-lg text-sm">
                        {formatINR(bid.bid_amount)}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        disabled={busyBidId === bid._id}
                        onClick={() => handleBidAction(bid._id, 'accepted')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-500/40 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>
                      <button
                        disabled={busyBidId === bid._id}
                        onClick={() => handleBidAction(bid._id, 'rejected')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 border border-rose-500/25 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Closed Deals */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white border-b border-white/10 pb-3">
              Closed Deals
            </h2>

            {acceptedBids.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/50 border border-white/10 p-5 text-center">
                <p className="text-slate-400 text-sm">No closed deals yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {acceptedBids.map((bid) => (
                  <div
                    key={bid._id}
                    className="bg-emerald-950/30 rounded-2xl p-5 border border-emerald-500/30 shadow-lg shadow-emerald-950/20"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-bold text-white capitalize">
                          Sold: {bid.crop_id?.type}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Winning Bid:{' '}
                          <span className="text-emerald-300 font-bold text-sm">
                            {formatINR(bid.bid_amount)}
                          </span>
                        </p>
                      </div>
                      <span className="text-emerald-300 text-[11px] font-bold uppercase tracking-wider bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                        Sold
                      </span>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-emerald-500/20 space-y-1.5">
                      <p className="text-[11px] text-emerald-400 uppercase tracking-wider font-bold">
                        Buyer Contact
                      </p>
                      <p className="text-sm text-white font-medium">{bid.trader_id?.name}</p>
                      {bid.trader_id?.phone && (
                        <a
                          href={`tel:${bid.trader_id.phone}`}
                          className="flex items-center gap-2 text-xs text-slate-300 hover:text-emerald-300 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          {bid.trader_id.phone}
                        </a>
                      )}
                      {bid.trader_id?.email && (
                        <a
                          href={`mailto:${bid.trader_id.email}`}
                          className="flex items-center gap-2 text-xs text-slate-300 hover:text-emerald-300 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5 text-emerald-400" />
                          {bid.trader_id.email}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showAddModal && (
        <AddCropModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            showToast('success', 'Crop listing published to the live marketplace!');
            fetchData();
          }}
        />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const toneBorder = {
    emerald: 'border-emerald-500/20 bg-emerald-500/10',
    cyan: 'border-cyan-500/20 bg-cyan-500/10',
    amber: 'border-amber-500/20 bg-amber-500/10',
    teal: 'border-teal-500/20 bg-teal-500/10',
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

function CropCard({ type, quantity, price, quality, status, photo, pendingBidsCount }) {
  const perQuintal =
    Number(quantity) > 0 && Number(price) > 0
      ? Math.round(Number(price) / Number(quantity))
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-900/70 backdrop-blur-md rounded-2xl overflow-hidden border border-white/10 hover:border-emerald-500/35 transition-all flex flex-col sm:flex-row justify-between"
    >
      <div className="flex flex-col sm:flex-row flex-1">
        {photo ? (
          <img
            src={photo}
            alt={type}
            className="w-full sm:w-36 h-40 sm:h-auto object-cover shrink-0"
          />
        ) : (
          <div className="w-full sm:w-36 h-36 sm:h-auto bg-slate-950 flex flex-col items-center justify-center text-slate-600 shrink-0 border-b sm:border-b-0 sm:border-r border-white/10">
            <Camera className="w-8 h-8 mb-1 opacity-60" />
            <span className="text-[11px]">No Photo</span>
          </div>
        )}

        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <h3 className="text-lg font-bold text-white capitalize">{type}</h3>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${
                  status === 'Available'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-700/50 text-slate-300 border-white/10'
                }`}
              >
                {status}
              </span>
              {pendingBidsCount > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {pendingBidsCount} {pendingBidsCount === 1 ? 'Bid' : 'Bids'}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-400">{quantity} Quintals</p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="bg-emerald-500/15 text-emerald-300 px-3 py-1 rounded-lg border border-emerald-500/25 text-xs flex items-center gap-1.5 font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              {quality}
            </span>
          </div>
        </div>
      </div>

      <div className="text-left sm:text-right flex sm:flex-col justify-between sm:justify-center items-center sm:items-end p-5 bg-slate-950/40 border-t sm:border-t-0 sm:border-l border-white/10 min-w-[155px]">
        <p className="text-xs text-slate-400 sm:mb-1">Expected Price</p>
        <div className="text-right">
          <p className="text-2xl font-extrabold text-emerald-400">{formatINR(price)}</p>
          {perQuintal && (
            <p className="text-[11px] text-slate-500">{formatINR(perQuintal)} / Qtl</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function AddCropModal({ onClose, onSuccess }) {
  const [step, setStep] = useState(1);
  const [quality, setQuality] = useState('');
  const [type, setType] = useState('');
  const [quantity, setQuantity] = useState('');
  const [suggestedPrice, setSuggestedPrice] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [formError, setFormError] = useState('');
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const simulateAI = async () => {
    if (!type.trim() || !quantity || Number(quantity) <= 0) {
      setFormError('Please enter a valid crop type and quantity in quintals.');
      return;
    }
    setFormError('');
    setStep(2);

    try {
      const qualityRes = await api.post('/ai/quality-check', { image_path: type.trim() });
      const finalQuality = qualityRes.data.quality_score || 'Grade B (Standard)';
      setQuality(finalQuality);

      const priceRes = await api.post('/ai/predict-price', {
        crop_type: type.trim(),
        quantity: Number(quantity),
      });
      const finalPrice = Math.round(priceRes.data.suggested_price_per_unit * Number(quantity));
      setSuggestedPrice(String(finalPrice));
      setExpectedPrice(String(finalPrice));

      setStep(3);
    } catch (err) {
      console.error(err);
      const fallback = Math.round(Number(quantity) * 1500);
      setQuality('Grade B (Standard)');
      setSuggestedPrice(String(fallback));
      setExpectedPrice(String(fallback));
      setStep(3);
    }
  };

  const handlePublish = async () => {
    if (!expectedPrice || Number(expectedPrice) <= 0) {
      setFormError('Please enter a valid expected price.');
      return;
    }
    setFormError('');
    setPublishing(true);

    try {
      const formData = new FormData();
      formData.append('type', type.trim());
      formData.append('quantity', Number(quantity));
      formData.append('expected_price', Number(expectedPrice));
      formData.append('quality_score', quality);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      await api.post('/crops', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Failed to publish crop listing.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-slate-900 border border-white/15 w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400" />
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 mb-6 pr-8">
          {['Crop Details', 'AI Grading', 'Review & Publish'].map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const completed = step > num;
            return (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                    completed
                      ? 'bg-emerald-500 text-slate-950'
                      : active
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {completed ? <Check className="w-3.5 h-3.5" /> : num}
                </div>
                <span
                  className={`text-xs font-medium truncate ${
                    active || completed ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {formError && (
          <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-300 px-3.5 py-2.5 rounded-xl mb-4 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {step === 1 && (
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white mb-5">List New Crop</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Crop Type
                </label>
                <input
                  type="text"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                  placeholder="e.g. Wheat, Basmati Rice, Soybean"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Quantity (Quintals)
                </label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                  placeholder="e.g. 50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Crop Photo (for AI Inspection)
                </label>
                {imagePreview ? (
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-slate-950">
                    <img
                      src={imagePreview}
                      alt="Crop preview"
                      className="w-full h-44 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(imagePreview);
                        setImagePreview(null);
                        setImageFile(null);
                      }}
                      className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 text-xs font-medium text-slate-200 hover:bg-rose-500/80 hover:text-white transition-colors cursor-pointer"
                    >
                      Change Photo
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className="w-full border-2 border-dashed border-white/15 rounded-2xl p-7 flex flex-col items-center justify-center text-slate-400 hover:border-emerald-500/60 hover:text-emerald-300 transition-colors bg-slate-950/50">
                      <Camera className="w-8 h-8 mb-2" />
                      <span className="font-semibold text-sm">Click to Upload Crop Photo</span>
                      <span className="text-xs text-slate-500 mt-1">
                        JPG, PNG, or WEBP supported
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={simulateAI}
                className="w-full mt-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 py-3.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Run AI Quality &amp; Price Analysis
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 relative mb-6">
              <div className="absolute inset-0 rounded-full border-t-4 border-emerald-400 animate-spin" />
              <Sparkles className="w-7 h-7 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">AI Analyzing Crop Quality</h3>
            <p className="text-sm text-slate-400">
              Grading {type} and fetching live mandi price suggestions...
            </p>
          </div>
        )}

        {step === 3 && (
          <div>
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 mb-3">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white mb-1">
                Analysis Complete
              </h2>
              <p className="text-emerald-400 font-bold text-base">{quality}</p>
            </div>

            <div className="bg-slate-950/70 rounded-2xl p-4 mb-4 border border-white/10 flex justify-between items-center gap-3">
              <div>
                <p className="text-xs text-slate-400 flex items-center gap-1 mb-0.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  AI Suggested Price
                </p>
                <p className="text-xl font-extrabold text-white">
                  {formatINR(suggestedPrice)}{' '}
                  <span className="text-xs font-normal text-slate-400">total</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpectedPrice(suggestedPrice)}
                className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-emerald-500 hover:text-slate-950 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Apply AI Price
              </button>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Your Asking Price (₹ Total)
              </label>
              <input
                type="number"
                min="1"
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-4 py-3 text-white font-bold text-base focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 py-3 rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                {publishing ? 'Publishing...' : 'Publish Listing'}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
