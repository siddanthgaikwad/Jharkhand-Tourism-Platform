import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { readSavedItineraryIds } from '../utils/itineraryStorage';
import {
  FaUser,
  FaHeart,
  FaMapMarkedAlt,
  FaShoppingBag,
  FaCalendar,
  FaStar,
  FaBell,
  FaCog,
  FaTrash,
  FaClipboardList,
  FaShoppingCart,
} from 'react-icons/fa';

const SAVED_PLACES_KEY = 'jh_tourist_saved_places';

function orderTypeLabel(order) {
  const exp = order.experience;
  if (exp === 'homestay_booking') return 'Homestay booking';
  if (exp === 'event_booking') return 'Event booking';
  if (exp === 'mixed') return 'Mixed order';
  if (order.fulfillmentType === 'delivery') return 'Delivery';
  return 'Pickup';
}

function syncUserToStorage(payload) {
  try {
    const prev = JSON.parse(localStorage.getItem('user') || '{}');
    localStorage.setItem('user', JSON.stringify({ ...prev, ...payload }));
  } catch {
    /* ignore */
  }
}

const TouristDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState({
    name: '',
    email: '',
    phone: '',
    avatar: null,
    joinDate: null,
  });

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [itineraries, setItineraries] = useState([]);
  const [itinLoading, setItinLoading] = useState(true);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  useEffect(() => {
    const open = location.state?.openTab;
    if (open === 'itineraries' || open === 'tripPlans') {
      setActiveTab('itineraries');
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    if (!token || userType !== 'tourist') {
      navigate('/login');
      return;
    }
    try {
      const raw = localStorage.getItem(SAVED_PLACES_KEY);
      if (raw) setSavedPlaces(JSON.parse(raw));
    } catch {
      setSavedPlaces([]);
    }
    let cancelled = false;
    (async () => {
      try {
        const meJson = await apiFetch('/auth/me');
        const u = meJson.data?.user;
        if (!cancelled && u) {
          setUser({
            name: u.name || '',
            email: u.email || '',
            phone: u.phone || '',
            avatar: null,
            joinDate: u.createdAt || null,
          });
          syncUserToStorage({
            name: u.name,
            email: u.email,
            phone: u.phone,
            createdAt: u.createdAt,
          });
        }
      } catch {
        const raw = localStorage.getItem('user');
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (!cancelled) {
              setUser({
                name: parsed.name || '',
                email: parsed.email || '',
                phone: parsed.phone || '',
                avatar: null,
                joinDate: parsed.createdAt || parsed.joinDate || null,
              });
            }
          } catch {
            /* ignore */
          }
        }
      }
      try {
        const json = await apiFetch('/orders/my');
        if (!cancelled) setOrders(json.data || []);
      } catch {
        if (!cancelled) setOrders([]);
      } finally {
        if (!cancelled) setOrdersLoading(false);
      }
      try {
        const itJson = await apiFetch('/itinerary/my');
        const fromApi = Array.isArray(itJson.data) ? itJson.data : [];
        const byId = new Map(fromApi.map((d) => [String(d._id), d]));
        const localIds = readSavedItineraryIds();
        for (const lid of localIds) {
          if (byId.has(lid)) continue;
          try {
            const one = await apiFetch(`/itinerary/${lid}`, { skipAuth: true });
            if (one.data?._id) {
              byId.set(String(one.data._id), { ...one.data, _deviceOnly: true });
            }
          } catch {
            /* skip missing */
          }
        }
        const merged = Array.from(byId.values()).sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
        );
        if (!cancelled) setItineraries(merged);
      } catch {
        if (!cancelled) setItineraries([]);
      } finally {
        if (!cancelled) setItinLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const persistSavedPlaces = (next) => {
    setSavedPlaces(next);
    try {
      localStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const addSuggestedDestination = async () => {
    try {
      const j = await apiFetch('/destinations', { skipAuth: true });
      const list = j.data || [];
      const existing = new Set(savedPlaces.map((s) => String(s.id)));
      const pick = list.find((d) => d._id && !existing.has(String(d._id)));
      if (!pick) return;
      const img =
        Array.isArray(pick.images) && pick.images[0]?.url
          ? pick.images[0].url
          : 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400';
      persistSavedPlaces([
        ...savedPlaces,
        {
          id: String(pick._id),
          name: pick.name,
          image: img,
          category: pick.category || 'Destination',
          rating:
            pick.rating?.average != null
              ? Math.round(pick.rating.average * 10) / 10
              : 0,
        },
      ]);
    } catch {
      /* ignore */
    }
  };

  const formatOrderSummary = (order) => {
    const items = order.items || [];
    if (items.length === 0) return 'Order';
    if (items.length === 1) return items[0].productName;
    return `${items[0].productName} (+${items.length - 1} more)`;
  };

  const ordersTotalSpent = orders.reduce(
    (s, o) => s + (Number(o.totalAmount) || 0),
    0,
  );

  const stats = useMemo(
    () => ({
      savedDestinations: savedPlaces.length,
      tripPlans: itineraries.length,
      ordersCount: orders.length,
      rewardPoints: Math.min(99999, Math.floor(ordersTotalSpent / 10)),
    }),
    [savedPlaces.length, itineraries.length, orders.length, ordersTotalSpent],
  );

  const orderNotifications = useMemo(() => {
    return orders.slice(0, 15).map((o) => ({
      id: String(o.id),
      title: `Order ${o.orderNumber}`,
      message: `${formatOrderSummary(o)} — ${o.status}${
        o.vendorFulfillmentNotes ? `. Vendor: ${o.vendorFulfillmentNotes}` : ''
      }`,
      time: o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '',
      read: o.status === 'delivered' || o.status === 'cancelled',
    }));
  }, [orders]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
      case 'delivered':
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      case 'shipped':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSettingsMsg('');
    try {
      const json = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: user.name, phone: user.phone }),
      });
      const u = json.data?.user;
      if (u) {
        setUser((prev) => ({
          ...prev,
          name: u.name,
          phone: u.phone,
          joinDate: u.createdAt || prev.joinDate,
        }));
        syncUserToStorage({
          name: u.name,
          email: u.email,
          phone: u.phone,
          createdAt: u.createdAt,
        });
      }
      setSettingsMsg('Profile saved.');
    } catch (err) {
      setSettingsMsg(err.message || 'Could not save profile');
    }
  };

  const refreshOrders = async () => {
    try {
      const json = await apiFetch('/orders/my');
      setOrders(json.data || []);
    } catch {
      /* keep existing list */
    }
  };

  const openReviewModal = (order, item) => {
    setReviewError('');
    setReviewComment('');
    setReviewRating(5);
    setReviewTarget({
      orderId: String(order.id),
      orderNumber: order.orderNumber,
      productId: String(item.product),
      productName: item.productName,
    });
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget || !reviewRating) return;
    setReviewSubmitting(true);
    setReviewError('');
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          orderId: reviewTarget.orderId,
          productId: reviewTarget.productId,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      setReviewTarget(null);
      await refreshOrders();
    } catch (err) {
      setReviewError(err.message || 'Could not submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg('');
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordMsg('New passwords do not match.');
      return;
    }
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: passwordForm.current,
          newPassword: passwordForm.next,
        }),
      });
      setPasswordMsg('Password updated.');
      setPasswordForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      setPasswordMsg(err.message || 'Could not update password');
    }
  };

  const StatCard = ({ icon: Icon, title, value, color, subtitle }) => (
    <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm mb-1">{title}</p>
          <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`${color} p-4 rounded-xl`}>
          <Icon className="text-white text-2xl" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-12">
      {reviewTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 text-sm font-medium"
            >
              Close
            </button>
            <h3 id="review-modal-title" className="text-xl font-bold text-gray-900 pr-10">
              Rate your experience
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Order <span className="font-mono">{reviewTarget.orderNumber}</span>
            </p>
            <p className="text-gray-900 font-medium mt-4">{reviewTarget.productName}</p>
            <form onSubmit={submitReview} className="mt-4 space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Rating</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewRating(n)}
                      className={`p-1 rounded transition-colors ${
                        n <= reviewRating ? 'text-amber-400' : 'text-gray-300'
                      }`}
                      aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    >
                      <FaStar className="text-2xl" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="review-comment" className="block text-sm font-medium text-gray-700 mb-1">
                  Comment (optional)
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                  placeholder="How was the product or service?"
                  maxLength={2000}
                />
              </div>
              {reviewError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{reviewError}</p>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="btn btn-primary disabled:opacity-50"
                >
                  {reviewSubmitting ? 'Submitting…' : 'Submit review'}
                </button>
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl shadow-xl p-8 mb-8 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center">
                <FaUser className="text-4xl text-primary-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-1">Welcome back, {user.name}!</h1>
                <p className="text-primary-100">
                  Member since{' '}
                  {user.joinDate
                    ? new Date(user.joinDate).toLocaleDateString('en-IN')
                    : '—'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-primary-100 text-sm">Reward Points</p>
              <p className="text-4xl font-bold">{stats.rewardPoints}</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={FaHeart}
            title="Saved Destinations"
            value={stats.savedDestinations}
            color="bg-red-500"
          />
          <StatCard
            icon={FaClipboardList}
            title="My trip plans"
            value={stats.tripPlans}
            color="bg-green-500"
          />
          <StatCard
            icon={FaShoppingCart}
            title="Orders placed"
            value={stats.ordersCount}
            color="bg-yellow-500"
          />
          <StatCard
            icon={FaShoppingBag}
            title="Total Spent"
            value={`₹${ordersTotalSpent.toLocaleString()}`}
            color="bg-purple-500"
          />
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-lg mb-8 overflow-hidden">
          <div className="flex flex-wrap border-b border-gray-200">
            {[
              { id: 'overview', label: 'Overview', icon: FaMapMarkedAlt },
              { id: 'bookings', label: 'Bookings & orders', icon: FaShoppingBag },
              { id: 'itineraries', label: 'My Trip Plans', icon: FaCalendar },
              { id: 'saved', label: 'Saved Places', icon: FaHeart },
              { id: 'notifications', label: 'Notifications', icon: FaBell },
              { id: 'settings', label: 'Settings', icon: FaCog },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                    : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50'
                }`}
              >
                <tab.icon />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="p-8">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Activity</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Upcoming Bookings */}
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Recent marketplace orders</h3>
                      <div className="space-y-3">
                        {orders
                          .filter((o) => o.status !== 'delivered' && o.status !== 'cancelled')
                          .slice(0, 2)
                          .map((order) => (
                          <div key={order.id} className="bg-white rounded-lg p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-semibold text-gray-900">{formatOrderSummary(order)}</h4>
                                <p className="text-sm text-gray-600">{order.vendor?.name || 'Vendor'}</p>
                                <p className="text-xs text-gray-500 mt-1 capitalize">
                                  {order.fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'}
                                  {order.createdAt
                                    ? ` · ${new Date(order.createdAt).toLocaleDateString('en-IN')}`
                                    : ''}
                                </p>
                              </div>
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                                {order.status}
                              </span>
                            </div>
                          </div>
                        ))}
                        {orders.length === 0 && !ordersLoading && (
                          <p className="text-sm text-gray-600">No marketplace orders yet.</p>
                        )}
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
                      <div className="space-y-3">
                        <Link
                          to="/itinerary"
                          className="block bg-white rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="bg-primary-100 p-3 rounded-lg">
                              <FaCalendar className="text-primary-600" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">Plan New Trip</h4>
                              <p className="text-xs text-gray-600">AI-powered itinerary</p>
                            </div>
                          </div>
                        </Link>
                        <Link
                          to="/destinations"
                          className="block bg-white rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="bg-green-100 p-3 rounded-lg">
                              <FaMapMarkedAlt className="text-green-600" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">Explore Destinations</h4>
                              <p className="text-xs text-gray-600">Discover new places</p>
                            </div>
                          </div>
                        </Link>
                        <Link
                          to="/marketplace"
                          className="block bg-white rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="bg-orange-100 p-3 rounded-lg">
                              <FaShoppingBag className="text-orange-600" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">Visit Marketplace</h4>
                              <p className="text-xs text-gray-600">Shop local handicrafts</p>
                            </div>
                          </div>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bookings Tab */}
            {activeTab === 'bookings' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Marketplace orders</h2>
                  <Link to="/marketplace" className="btn btn-primary text-sm">
                    Shop marketplace
                  </Link>
                </div>
                {ordersLoading ? (
                  <p className="text-gray-600">Loading orders…</p>
                ) : orders.length === 0 ? (
                  <p className="text-gray-600">
                    You have no orders yet.{' '}
                    <Link to="/marketplace" className="text-primary-600 font-medium">
                      Browse the marketplace
                    </Link>
                    .
                  </p>
                ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor note</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {orders.map((order) => (
                        <React.Fragment key={order.id}>
                          <tr className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                              {order.orderNumber}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                              {formatOrderSummary(order)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                              {orderTypeLabel(order)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {order.vendor?.name || '—'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleDateString('en-IN')
                                : '—'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                              ₹{Number(order.totalAmount || 0).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600 max-w-xs">
                              {order.vendorFulfillmentNotes || '—'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedOrderId((id) => (id === order.id ? null : order.id))
                                }
                                className="text-primary-600 font-medium hover:text-primary-800"
                              >
                                {expandedOrderId === order.id ? 'Hide' : 'View'}
                              </button>
                            </td>
                          </tr>
                          {expandedOrderId === order.id && (
                            <tr className="bg-gray-50 border-b border-gray-200">
                              <td colSpan={9} className="px-6 py-4 text-sm">
                                <p className="font-semibold text-gray-900 mb-2">Line items</p>
                                <ul className="space-y-2">
                                  {(order.items || []).map((item, idx) => (
                                    <li
                                      key={`${order.id}-${String(item.product)}-${idx}`}
                                      className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 last:border-0 pb-2 last:pb-0"
                                    >
                                      <span className="text-gray-800">
                                        {item.productName}{' '}
                                        <span className="text-gray-500">
                                          ×{item.quantity}
                                        </span>
                                      </span>
                                      {order.status === 'delivered' ? (
                                        item.hasReview ? (
                                          <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded-full">
                                            Reviewed
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => openReviewModal(order, item)}
                                            className="text-xs font-semibold text-primary-700 hover:text-primary-900 underline"
                                          >
                                            Leave a review
                                          </button>
                                        )
                                      ) : (
                                        <span className="text-xs text-gray-500">
                                          Reviews unlock when the order is fulfilled
                                        </span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
                )}
              </div>
            )}

            {/* Itineraries Tab */}
            {activeTab === 'itineraries' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">My Trip Plans</h2>
                  <Link to="/itinerary" className="btn btn-primary text-sm">
                    Create New Plan
                  </Link>
                </div>
                {itinLoading ? (
                  <p className="text-gray-600">Loading trip plans…</p>
                ) : itineraries.length === 0 ? (
                  <p className="text-gray-600 mb-4">
                    No saved itineraries yet.{' '}
                    <Link to="/itinerary" className="text-primary-600 font-medium">
                      Generate a plan
                    </Link>{' '}
                    with the trip planner.
                  </p>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {itineraries.map((itinerary) => {
                    const id = itinerary._id || itinerary.id;
                    const total = itinerary.estimatedCost?.total;
                    const created = itinerary.createdAt
                      ? new Date(itinerary.createdAt).toLocaleDateString('en-IN')
                      : '';
                    return (
                    <div key={id} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">{itinerary.title}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {created ? `Created: ${created}` : ''}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {itinerary._deviceOnly
                            ? 'On this device'
                            : itinerary.generatedBy === 'ai'
                              ? 'AI plan'
                              : 'Saved'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-600">Duration</p>
                          <p className="text-lg font-semibold text-gray-900">{itinerary.days} days</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-600">Est. total</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {total != null ? `₹${Number(total).toLocaleString()}` : '—'}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/itinerary/plan/${id}`}
                          className="flex-1 btn btn-primary text-sm text-center min-w-[8rem]"
                        >
                          View plan
                        </Link>
                        <Link
                          to="/itinerary"
                          className="flex-1 btn btn-outline text-sm text-center min-w-[8rem]"
                        >
                          New plan
                        </Link>
                      </div>
                    </div>
                    );
                  })}
                </div>
                )}
              </div>
            )}

            {/* Saved Places Tab */}
            {activeTab === 'saved' && (
              <div>
                <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Saved Destinations</h2>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={addSuggestedDestination}
                      className="btn btn-outline text-sm"
                    >
                      Add a destination
                    </button>
                    <Link to="/destinations" className="btn btn-primary text-sm">
                      Explore more
                    </Link>
                  </div>
                </div>
                {savedPlaces.length === 0 ? (
                  <p className="text-gray-600">
                    No saved places yet. Browse{' '}
                    <Link to="/destinations" className="text-primary-600 font-medium">
                      destinations
                    </Link>{' '}
                    and use &quot;Add a destination&quot; to save one from the catalogue.
                  </p>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {savedPlaces.map((destination) => (
                    <div key={destination.id} className="bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
                      <div className="relative">
                        <img
                          src={destination.image}
                          alt={destination.name}
                          className="w-full h-48 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            persistSavedPlaces(
                              savedPlaces.filter((d) => d.id !== destination.id),
                            )
                          }
                          className="absolute top-3 right-3 bg-white p-2 rounded-full shadow-lg hover:bg-red-50"
                          aria-label="Remove from saved"
                        >
                          <FaTrash className="text-red-500 text-sm" />
                        </button>
                      </div>
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-lg font-bold text-gray-900">{destination.name}</h3>
                          <div className="flex items-center">
                            <FaStar className="text-yellow-400 text-sm mr-1" />
                            <span className="text-sm font-semibold">{destination.rating}</span>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-4">{destination.category}</p>
                        <Link
                          to="/destinations"
                          className="w-full btn btn-primary text-sm inline-block text-center"
                        >
                          View on map
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Updates from your marketplace orders (status and vendor notes).
                </p>
                <div className="space-y-3">
                  {orderNotifications.length === 0 ? (
                    <p className="text-gray-600">No order updates yet.</p>
                  ) : (
                    orderNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 rounded-lg border ${
                          notification.read ? 'bg-white border-gray-200' : 'bg-blue-50 border-blue-200'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{notification.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                            <p className="text-xs text-gray-500 mt-2">{notification.time}</p>
                          </div>
                          {!notification.read && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full ml-4 mt-2" />
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Account Settings</h2>
                <div className="space-y-6">
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Profile Information</h3>
                    <form onSubmit={handleSaveProfile}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                          <input
                            type="text"
                            value={user.name}
                            onChange={(e) => setUser((u) => ({ ...u, name: e.target.value }))}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                          <input
                            type="email"
                            value={user.email}
                            readOnly
                            className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                          <input
                            type="tel"
                            value={user.phone || ''}
                            onChange={(e) => setUser((u) => ({ ...u, phone: e.target.value }))}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      </div>
                      {settingsMsg && (
                        <p className="mt-3 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
                          {settingsMsg}
                        </p>
                      )}
                      <button type="submit" className="mt-4 btn btn-primary">
                        Save profile
                      </button>
                    </form>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Change Password</h3>
                    <form onSubmit={handleChangePassword}>
                      <div className="space-y-4 max-w-md">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
                          <input
                            type="password"
                            value={passwordForm.current}
                            onChange={(e) =>
                              setPasswordForm((p) => ({ ...p, current: e.target.value }))
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                          <input
                            type="password"
                            value={passwordForm.next}
                            onChange={(e) =>
                              setPasswordForm((p) => ({ ...p, next: e.target.value }))
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                          <input
                            type="password"
                            value={passwordForm.confirm}
                            onChange={(e) =>
                              setPasswordForm((p) => ({ ...p, confirm: e.target.value }))
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      </div>
                      {passwordMsg && (
                        <p className="mt-3 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
                          {passwordMsg}
                        </p>
                      )}
                      <button type="submit" className="mt-4 btn btn-primary">
                        Update password
                      </button>
                    </form>
                  </div>

                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TouristDashboard;
