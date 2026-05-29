import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaStore,
  FaBox,
  FaShoppingCart,
  FaRupeeSign,
  FaStar,
  FaChartLine,
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaCheck,
  FaTimes,
  FaBell,
  FaCog,
  FaDownload,
  FaArrowLeft,
  FaImage,
  FaMapMarkerAlt,
  FaClipboardList,
  FaSpinner,
  FaUpload,
  FaLink,
  FaCalendarAlt,
} from 'react-icons/fa';
import { apiFetch } from '../services/api';

const BUSINESS_CATEGORY_OPTIONS = ['Handicrafts', 'Homestay', 'Events', 'Tours'];

/**
 * Normalize vendor profile categories to a real string[].
 * Spreading a string (e.g. broken API data) would split into characters and break multi-select.
 */
function asCategoryArray(source) {
  if (!source || typeof source !== 'object') return ['Handicrafts'];
  const raw = source.businessCategories;
  if (Array.isArray(raw) && raw.length > 0) {
    const cleaned = raw.filter(
      (c) => typeof c === 'string' && BUSINESS_CATEGORY_OPTIONS.includes(c),
    );
    if (cleaned.length > 0) return [...new Set(cleaned)];
  }
  const single = source.businessCategory;
  if (typeof single === 'string' && BUSINESS_CATEGORY_OPTIONS.includes(single)) {
    return [single];
  }
  return ['Handicrafts'];
}

function categoryToListingMode(cat) {
  const c = (cat || '').toLowerCase();
  if (c.includes('homestay')) return 'homestay';
  if (c.includes('event') || c.includes('tour')) return 'event';
  return 'handicraft';
}

function formatListingDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return '—';
  }
}

function toDatetimeLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Map bootstrap product row → listing form state for edit */
function productToFormValues(product, defaultListingImage) {
  const pt = product.productType || 'handicraft';
  const listingCategory = product.vendorBusinessCategory || 'Handicrafts';
  const img = product.image || defaultListingImage;
  const base = {
    listingCategory,
    name: product.name || '',
    description: product.description || '',
    image: img,
    subcategory: product.category || 'Handicraft',
    price: '',
    stock: '',
    district: product.district || '',
    pricePerNight: '',
    maxGuests: '',
    rooms: '',
    amenities: '',
    eventDate: '',
    eventEndDate: '',
    spotsAvailable: '',
    ticketPrice: '',
  };
  if (pt === 'handicraft') {
    base.price = String(product.price ?? '');
    base.stock = String(
      product.handicraftStock != null ? product.handicraftStock : product.stock ?? '',
    );
  } else if (pt === 'homestay') {
    base.pricePerNight = String(product.pricePerNight ?? product.price ?? '');
    base.maxGuests = String(
      product.maxGuests != null ? product.maxGuests : product.stock ?? '',
    );
    base.rooms = product.rooms != null ? String(product.rooms) : '';
    base.amenities = Array.isArray(product.amenities) ? product.amenities.join(', ') : '';
  } else {
    base.eventDate = product.eventDate ? toDatetimeLocalInput(product.eventDate) : '';
    base.eventEndDate = product.eventEndDate ? toDatetimeLocalInput(product.eventEndDate) : '';
    base.spotsAvailable = String(product.spotsAvailable ?? product.stock ?? '');
    base.ticketPrice = String(product.ticketPrice ?? product.price ?? '');
  }
  return base;
}

const VendorDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');

  const [vendor, setVendor] = useState({
    name: '',
    email: '',
    phone: '',
    businessName: '',
    businessCategory: 'Handicrafts',
    businessCategories: ['Handicrafts'],
    description: '',
    joinDate: '',
    rating: 0,
    totalSales: 0,
    pendingOrders: 0,
  });

  const [bankDetails, setBankDetails] = useState({
    bankName: '',
    accountNumber: '',
    ifsc: '',
    upi: '',
  });

  const [notificationPrefs, setNotificationPrefs] = useState({
    emailOrders: true,
    smsUrgent: true,
    lowStock: true,
    reviewAlerts: true,
    monthlyReport: false,
  });

  const [orderFilter, setOrderFilter] = useState('all');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [noteDraftById, setNoteDraftById] = useState({});
  /** products tab: catalogue grid vs create form vs full-page product view */
  const [productsSubView, setProductsSubView] = useState('list');
  const [viewingProduct, setViewingProduct] = useState(null);
  const [editingProductId, setEditingProductId] = useState(null);
  const [listingSubmitting, setListingSubmitting] = useState(false);
  const [coverImageSource, setCoverImageSource] = useState('url');
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverUploadedFileName, setCoverUploadedFileName] = useState('');
  const coverFileInputRef = useRef(null);
  const defaultListingImage = 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=400';
  const [newProduct, setNewProduct] = useState({
    listingCategory: 'Handicrafts',
    name: '',
    description: '',
    image: defaultListingImage,
    subcategory: 'Handicraft',
    price: '',
    stock: '',
    district: '',
    pricePerNight: '',
    maxGuests: '',
    rooms: '',
    amenities: '',
    eventDate: '',
    eventEndDate: '',
    spotsAvailable: '',
    ticketPrice: '',
  });
  const [settingsNotice, setSettingsNotice] = useState('');

  const [stats, setStats] = useState({
    totalProducts: 0,
    activeProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    processingOrders: 0,
    totalRevenue: 0,
    monthlyRevenue: 0,
    averageRating: 0,
    totalReviews: 0,
  });

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  const applyBootstrap = useCallback((d) => {
    const p = d.profile;
    const cats = asCategoryArray(p);
    setVendor({
      name: p.businessName,
      businessName: p.businessName,
      email: p.email,
      phone: p.phone || '',
      businessCategory: p.businessCategory || cats[0] || 'Handicrafts',
      businessCategories: cats,
      description: p.description || '',
      joinDate: p.joinDate || '',
      rating: p.rating ?? 0,
      totalSales: p.totalSales ?? d.stats?.totalRevenue ?? 0,
      pendingOrders: d.stats?.pendingOrders ?? 0,
    });
    setStats(d.stats);
    setProducts(d.products || []);
    setOrders(d.orders || []);
    setRevenueData(d.revenueByMonth || []);
    setNotifications(d.notifications || []);
    if (d.bankDetails) setBankDetails(d.bankDetails);
    if (d.notificationPrefs) setNotificationPrefs(d.notificationPrefs);
    setTopProducts(d.topProducts || []);
    setRecentActivity(d.recentActivity || []);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setActionError('');
    try {
      const json = await apiFetch('/vendor/bootstrap');
      applyBootstrap(json.data);
    } catch (e) {
      if (e.status === 401) {
        navigate('/login');
        return;
      }
      setLoadError(e.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [applyBootstrap, navigate]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    if (!token || userType !== 'vendor') {
      navigate('/login');
      return;
    }
    loadDashboard();
  }, [navigate, loadDashboard]);

  useEffect(() => {
    if (
      activeTab === 'products' &&
      (productsSubView === 'create' || productsSubView === 'edit' || productsSubView === 'view')
    ) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab, productsSubView]);

  useEffect(() => {
    if (activeTab !== 'products') {
      setProductsSubView('list');
      setViewingProduct(null);
      setEditingProductId(null);
    }
  }, [activeTab]);

  useEffect(() => {
    const id = viewingProduct?.id;
    if (!id) return;
    const fresh = products.find((p) => p.id === id);
    if (fresh) setViewingProduct(fresh);
    else {
      setViewingProduct(null);
      setProductsSubView('list');
    }
  }, [products, viewingProduct?.id]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'out_of_stock':
        return 'bg-red-100 text-red-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const orderCounts = useMemo(() => {
    const c = {
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    orders.forEach((o) => {
      if (c[o.status] !== undefined) c[o.status] += 1;
    });
    return c;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const listingMode = useMemo(
    () => categoryToListingMode(newProduct.listingCategory),
    [newProduct.listingCategory],
  );

  const categoriesWithoutListing = useMemo(() => {
    return asCategoryArray(vendor);
  }, [vendor]);

  const canAddListing = categoriesWithoutListing.length > 0;

  const showListingForm =
    (productsSubView === 'create' && canAddListing) || productsSubView === 'edit';

  useEffect(() => {
    if (activeTab === 'products' && productsSubView === 'create' && !canAddListing) {
      setProductsSubView('list');
    }
  }, [activeTab, productsSubView, canAddListing]);

  const categoryRevenue = useMemo(
    () =>
      products.map((p) => ({
        category: p.category,
        revenue: (Number(p.price) || 0) * (Number(p.sold) || 0),
      })),
    [products],
  );

  const handleOrderAccept = async (id) => {
    try {
      await apiFetch(`/vendor/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'processing' }),
      });
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not update order');
    }
  };

  const handleOrderCancel = async (id) => {
    try {
      await apiFetch(`/vendor/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not update order');
    }
  };

  const patchOrder = async (id, payload) => {
    try {
      await apiFetch(`/vendor/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      await loadDashboard();
      setActionError('');
    } catch (e) {
      setActionError(e.message || 'Could not update order');
    }
  };

  const toggleOrderExpand = (order) => {
    if (expandedOrderId === order.id) {
      setExpandedOrderId(null);
    } else {
      setExpandedOrderId(order.id);
      setNoteDraftById((prev) => ({
        ...prev,
        [order.id]: order.vendorFulfillmentNotes || '',
      }));
    }
  };

  const formatDeliveryAddress = (addr) => {
    if (!addr || !addr.line1) return '—';
    const parts = [
      addr.line1,
      addr.line2,
      [addr.city, addr.district].filter(Boolean).join(', '),
      addr.pincode,
      addr.phone ? `Phone: ${addr.phone}` : '',
    ].filter(Boolean);
    return parts.join(' · ');
  };

  const handleMarkNotificationRead = async (id) => {
    try {
      await apiFetch(`/vendor/notifications/${id}/read`, { method: 'PATCH' });
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not update notification');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await apiFetch('/vendor/notifications/read-all', { method: 'POST' });
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not update notifications');
    }
  };

  const resetNewProductForm = useCallback(
    (defaultListingCategory) => {
      const cat =
        defaultListingCategory || asCategoryArray(vendor)[0] || 'Handicrafts';
      setEditingProductId(null);
      setCoverImageSource('url');
      setCoverUploadedFileName('');
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
      setNewProduct({
        listingCategory: cat,
        name: '',
        description: '',
        image: defaultListingImage,
        subcategory: 'Handicraft',
        price: '',
        stock: '',
        district: '',
        pricePerNight: '',
        maxGuests: '',
        rooms: '',
        amenities: '',
        eventDate: '',
        eventEndDate: '',
        spotsAvailable: '',
        ticketPrice: '',
      });
    },
    [vendor],
  );

  const handleListingCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setActionError('Please choose an image file (JPEG, PNG, WebP, or GIF).');
      return;
    }
    setActionError('');
    setCoverUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const data = await apiFetch('/vendor/upload-listing-image', {
        method: 'POST',
        body: fd,
      });
      const url = data.url;
      if (!url) throw new Error('No image URL returned from server');
      setCoverUploadedFileName(file.name);
      setNewProduct((p) => ({ ...p, image: url }));
      setCoverImageSource('upload');
    } catch (err) {
      setActionError(err.message || 'Upload failed');
    } finally {
      setCoverUploading(false);
    }
  };

  const openEditFromProduct = useCallback(
    (product) => {
      setActionError('');
      setViewingProduct(null);
      setEditingProductId(product.id);
      setCoverImageSource('url');
      setCoverUploadedFileName('');
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
      setNewProduct(productToFormValues(product, defaultListingImage));
      setProductsSubView('edit');
    },
    [defaultListingImage],
  );

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setActionError('');
    const isEdit = Boolean(editingProductId);

    if (!isEdit && !canAddListing) {
      setActionError('Add at least one business category in settings before creating a listing.');
      return;
    }

    const name = newProduct.name.trim();
    if (!name) {
      setActionError('Add a title for your listing.');
      return;
    }

    const listingCategory = (newProduct.listingCategory || '').trim();
    if (!isEdit) {
      if (!listingCategory || !categoriesWithoutListing.includes(listingCategory)) {
        setActionError('Choose one of your business categories from settings.');
        return;
      }
    }

    let payload = {
      name,
      image: newProduct.image || undefined,
      ...(!isEdit ? { listingCategory } : {}),
    };

    if (listingMode === 'handicraft') {
      const price = Number(newProduct.price);
      const stock = Number(newProduct.stock);
      if (Number.isNaN(price) || Number.isNaN(stock)) {
        setActionError('Enter valid price and stock (numbers only).');
        return;
      }
      payload = {
        ...payload,
        description: newProduct.description.trim(),
        category: newProduct.subcategory,
        price,
        stock,
        district: newProduct.district.trim() || undefined,
      };
    } else if (listingMode === 'homestay') {
      const pricePerNight = Number(newProduct.pricePerNight);
      const maxGuests = Number(newProduct.maxGuests);
      if (Number.isNaN(pricePerNight) || Number.isNaN(maxGuests)) {
        setActionError('Enter valid price per night and max guests.');
        return;
      }
      payload = {
        ...payload,
        description: newProduct.description.trim(),
        pricePerNight,
        maxGuests,
        rooms: newProduct.rooms !== '' ? Number(newProduct.rooms) : 1,
        amenities: newProduct.amenities,
        district: newProduct.district.trim() || undefined,
      };
    } else {
      if (!newProduct.eventDate) {
        setActionError('Set a start date and time for your event.');
        return;
      }
      payload = {
        ...payload,
        description: newProduct.description.trim(),
        eventDate: newProduct.eventDate,
        eventEndDate: newProduct.eventEndDate || undefined,
        spotsAvailable:
          newProduct.spotsAvailable !== ''
            ? Number(newProduct.spotsAvailable)
            : undefined,
        price:
          newProduct.ticketPrice !== ''
            ? Number(newProduct.ticketPrice)
            : undefined,
        district: newProduct.district.trim() || undefined,
      };
    }

    setListingSubmitting(true);
    try {
      if (isEdit) {
        await apiFetch(`/vendor/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/vendor/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      await loadDashboard();
      setProductsSubView('list');
      resetNewProductForm();
    } catch (err) {
      setActionError(err.message || (isEdit ? 'Could not save changes' : 'Could not add listing'));
    } finally {
      setListingSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Remove this product from your catalogue?')) return;
    try {
      await apiFetch(`/vendor/products/${id}`, { method: 'DELETE' });
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not remove product');
    }
  };

  const saveBusinessSettings = async () => {
    setActionError('');
    try {
      await apiFetch('/vendor/profile', {
        method: 'PUT',
        body: JSON.stringify({
          businessName: vendor.businessName,
          email: vendor.email,
          phone: vendor.phone,
          businessCategories: asCategoryArray(vendor),
          description: vendor.description,
        }),
      });
      setSettingsNotice('Business profile saved.');
      setTimeout(() => setSettingsNotice(''), 3500);
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not save profile');
    }
  };

  const saveBankSettings = async () => {
    setActionError('');
    try {
      await apiFetch('/vendor/profile', {
        method: 'PUT',
        body: JSON.stringify({ bankDetails }),
      });
      setSettingsNotice('Bank details updated.');
      setTimeout(() => setSettingsNotice(''), 3500);
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not save bank details');
    }
  };

  const saveNotificationPrefs = async () => {
    setActionError('');
    try {
      await apiFetch('/vendor/profile', {
        method: 'PUT',
        body: JSON.stringify({ notificationPrefs }),
      });
      setSettingsNotice('Notification preferences saved.');
      setTimeout(() => setSettingsNotice(''), 3500);
      await loadDashboard();
    } catch (e) {
      setActionError(e.message || 'Could not save preferences');
    }
  };

  const StatCard = ({ icon: Icon, title, value, color, subtitle, trend }) => (
    <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className={`${color} p-4 rounded-xl`}>
          <Icon className="text-white text-2xl" />
        </div>
        {trend != null && trend !== '' && (
          <div className={`flex items-center text-sm font-medium ${trend > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-gray-600 text-sm mb-1">{title}</p>
      <h3 className="text-3xl font-bold text-gray-900 mb-1">{value}</h3>
      {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
    </div>
  );

  const joinDateLabel =
    vendor.joinDate && !Number.isNaN(new Date(vendor.joinDate).getTime())
      ? new Date(vendor.joinDate).toLocaleDateString()
      : '—';

  const displayTopProducts = topProducts.length ? topProducts : products.slice(0, 3);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-20 pb-12 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your vendor dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-12">
      <div className="container mx-auto px-4">
        {loadError && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <button
              type="button"
              className="text-orange-700 font-medium underline"
              onClick={() => loadDashboard()}
            >
              Retry
            </button>
          </div>
        )}
        {actionError && (
          <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-lg text-sm">
            {actionError}
            <button
              type="button"
              className="ml-3 text-sm underline"
              onClick={() => setActionError('')}
            >
              Dismiss
            </button>
          </div>
        )}
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-600 to-orange-800 rounded-2xl shadow-xl p-8 mb-8 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center">
                <FaStore className="text-4xl text-orange-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-1">{vendor.businessName}</h1>
                <p className="text-orange-100">Vendor since {joinDateLabel}</p>
                <div className="flex items-center mt-2">
                  <FaStar className="text-yellow-300 mr-1" />
                  <span className="font-semibold">{vendor.rating}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-orange-100 text-sm">Total Revenue</p>
              <p className="text-4xl font-bold">₹{vendor.totalSales.toLocaleString()}</p>
              <p className="text-orange-100 text-sm mt-1">All time earnings</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={FaBox}
            title="Total Products"
            value={stats.totalProducts}
            color="bg-blue-500"
            subtitle={`${stats.activeProducts} active`}
          />
          <StatCard
            icon={FaShoppingCart}
            title="Total Orders"
            value={stats.totalOrders}
            color="bg-purple-500"
            subtitle={`${stats.pendingOrders} pending`}
          />
          <StatCard
            icon={FaRupeeSign}
            title="Monthly Revenue"
            value={`₹${stats.monthlyRevenue.toLocaleString()}`}
            color="bg-green-500"
            subtitle="This calendar month"
          />
          <StatCard
            icon={FaStar}
            title="Average Rating"
            value={stats.averageRating}
            color="bg-yellow-500"
            subtitle="Across your listings"
          />
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-lg mb-8 overflow-hidden">
          <div className="flex flex-wrap border-b border-gray-200">
            {[
              { id: 'overview', label: 'Overview', icon: FaChartLine },
              { id: 'products', label: 'Products', icon: FaBox },
              { id: 'orders', label: 'Orders', icon: FaShoppingCart },
              { id: 'revenue', label: 'Revenue', icon: FaRupeeSign },
              { id: 'notifications', label: 'Notifications', icon: FaBell },
              { id: 'settings', label: 'Settings', icon: FaCog },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 font-medium transition-colors ${activeTab === tab.id
                    ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                    : 'text-gray-600 hover:text-orange-600 hover:bg-gray-50'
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
                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Pending</span>
                        <span className="font-semibold text-yellow-600">{stats.pendingOrders}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Processing</span>
                        <span className="font-semibold text-blue-600">
                          {stats.processingOrders ?? orderCounts.processing}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Completed</span>
                        <span className="font-semibold text-green-600">{stats.completedOrders}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Top Selling Products</h3>
                    <div className="space-y-2">
                      {displayTopProducts.length === 0 ? (
                        <p className="text-sm text-gray-600">No sales data yet.</p>
                      ) : (
                        displayTopProducts.map((product, index) => (
                          <div key={product.id} className="flex items-center space-x-2">
                            <span className="text-lg font-bold text-gray-400">#{index + 1}</span>
                            <span className="text-sm text-gray-700 flex-1 truncate">{product.name}</span>
                            <span className="text-xs font-semibold text-green-600">{product.sold} sold</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Activity</h3>
                    <div className="space-y-3">
                      {recentActivity.length === 0 ? (
                        <p className="text-sm text-gray-600">No recent activity.</p>
                      ) : (
                        recentActivity.map((item, idx) => (
                          <div key={idx} className="text-sm">
                            <p className="font-semibold text-gray-900">{item.title}</p>
                            <p className="text-gray-600">{item.subtitle}</p>
                            <p className="text-xs text-gray-500">{item.time}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Recent Orders */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-900">Recent Orders</h2>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {orders.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                              No orders yet.
                            </td>
                          </tr>
                        ) : (
                          orders.slice(0, 5).map((order) => (
                            <tr key={order.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-sm font-medium text-gray-900">{order.orderId}</td>
                              <td className="px-6 py-4 text-sm text-gray-600">{order.customer}</td>
                              <td className="px-6 py-4 text-sm text-gray-600">{order.product}</td>
                              <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                                ₹{order.amount.toLocaleString()}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                                  {order.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Products Tab */}
            {activeTab === 'products' && (
              <div>
                {showListingForm ? (
                  <div className="max-w-6xl mx-auto pb-24 lg:pb-8">
                    <div className="mb-8">
                      <button
                        type="button"
                        onClick={() => {
                          setProductsSubView('list');
                          resetNewProductForm();
                        }}
                        className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-orange-600 mb-4"
                      >
                        <FaArrowLeft className="mr-2" />
                        Back to listings
                      </button>
                      <h2 className="text-3xl font-bold text-gray-900">
                        {editingProductId ? 'Edit listing' : 'Create listing'}
                      </h2>
                      <p className="text-gray-600 mt-2 max-w-2xl">
                        {editingProductId
                          ? 'Update details below, then save. Category cannot be changed; remove the listing and create a new one to switch category.'
                          : 'One scrollable page: pick your category, add details, preview on the right, then publish. Fields change automatically for handicrafts, homestays, or events.'}
                      </p>
                    </div>

                    <form id="vendor-listing-form" onSubmit={handleAddProduct} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      <div className="lg:col-span-2 space-y-8">
                        <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                          <div className="flex items-start gap-4 mb-6">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-800 font-bold text-sm">
                              1
                            </span>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">Business category</h3>
                              <p className="text-sm text-gray-500">
                                Choose any of your business categories. You can publish multiple listings per category.
                              </p>
                            </div>
                          </div>
                          {editingProductId ? (
                            <div className="rounded-xl border-2 border-orange-200 bg-orange-50/60 p-4">
                              <p className="text-xs font-medium text-orange-800 uppercase tracking-wide mb-1">
                                Listing category
                              </p>
                              <p className="font-semibold text-gray-900">{newProduct.listingCategory}</p>
                              <p className="text-xs text-gray-600 mt-2">
                                Category cannot be changed here. To use a different category, add it in Settings
                                and create a new listing, or remove this listing first.
                              </p>
                            </div>
                          ) : (
                            <>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {categoriesWithoutListing.map((c) => {
                                  const mode = categoryToListingMode(c);
                                  return (
                                    <button
                                      key={c}
                                      type="button"
                                      onClick={() => setNewProduct((p) => ({ ...p, listingCategory: c }))}
                                      className={`text-left rounded-xl border-2 p-4 transition-all ${newProduct.listingCategory === c
                                          ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-100'
                                          : 'border-gray-200 hover:border-orange-300 bg-gray-50/50'
                                        }`}
                                    >
                                      <span className="font-semibold text-gray-900 block">{c}</span>
                                      <span className="text-xs text-gray-500 mt-1 block">
                                        {mode === 'handicraft' && 'Products & crafts'}
                                        {mode === 'homestay' && 'Stay & hospitality'}
                                        {mode === 'event' && 'Events & tours'}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                              {categoriesWithoutListing.length === 0 && (
                                <p className="text-sm text-red-600 mt-2">
                                  No business category selected yet. Add one in Settings first.
                                </p>
                              )}
                            </>
                          )}
                        </section>

                        <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                          <div className="flex items-start gap-4 mb-6">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-800 font-bold text-sm">
                              2
                            </span>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">Basics</h3>
                              <p className="text-sm text-gray-500">Title and description shoppers see first.</p>
                            </div>
                          </div>
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Listing title</label>
                              <input
                                required
                                type="text"
                                value={newProduct.name}
                                onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-400"
                                placeholder="e.g. Dokra metal lamp — tribal craft"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between items-baseline mb-1">
                                <label className="text-sm font-medium text-gray-700">Description</label>
                                <span className="text-xs text-gray-400">{newProduct.description.length} characters</span>
                              </div>
                              <textarea
                                rows={5}
                                value={newProduct.description}
                                onChange={(e) => setNewProduct((p) => ({ ...p, description: e.target.value }))}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-400"
                                placeholder="Materials, story, what makes it special, sizing, care…"
                              />
                              {newProduct.description.length > 0 && newProduct.description.length < 40 && (
                                <p className="text-xs text-amber-700 mt-1">Tip: longer descriptions (40+ chars) tend to convert better.</p>
                              )}
                            </div>
                          </div>
                        </section>

                        <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                          <div className="flex items-start gap-4 mb-6">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-800 font-bold text-sm">
                              3
                            </span>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">Details & pricing</h3>
                              <p className="text-sm text-gray-500">
                                {listingMode === 'handicraft' && 'Inventory and product type'}
                                {listingMode === 'homestay' && 'Nightly rate, capacity, and amenities'}
                                {listingMode === 'event' && 'Schedule, capacity, and tickets'}
                              </p>
                            </div>
                          </div>

                          {listingMode === 'handicraft' && (
                            <div className="space-y-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product type</label>
                                <select
                                  value={newProduct.subcategory}
                                  onChange={(e) => setNewProduct((p) => ({ ...p, subcategory: e.target.value }))}
                                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                >
                                  <option value="Handicraft">Handicraft</option>
                                  <option value="Art">Art</option>
                                  <option value="Textile">Textile</option>
                                  <option value="Food">Food</option>
                                  <option value="Souvenir">Souvenir</option>
                                </select>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
                                  <input
                                    required
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={newProduct.price}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, price: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock units</label>
                                  <input
                                    required
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={newProduct.stock}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, stock: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {listingMode === 'homestay' && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Price per night (₹)</label>
                                  <input
                                    required
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={newProduct.pricePerNight}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, pricePerNight: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Max guests</label>
                                  <input
                                    required
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={newProduct.maxGuests}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, maxGuests: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Rooms</label>
                                  <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={newProduct.rooms}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, rooms: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                    placeholder="1"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
                                  <input
                                    type="text"
                                    value={newProduct.district}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, district: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                    placeholder="e.g. Ranchi"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Amenities</label>
                                <input
                                  type="text"
                                  value={newProduct.amenities}
                                  onChange={(e) => setNewProduct((p) => ({ ...p, amenities: e.target.value }))}
                                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  placeholder="WiFi, meals, parking — comma separated"
                                />
                              </div>
                            </div>
                          )}

                          {listingMode === 'event' && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Starts</label>
                                  <input
                                    required
                                    type="datetime-local"
                                    value={newProduct.eventDate}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, eventDate: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Ends (optional)</label>
                                  <input
                                    type="datetime-local"
                                    value={newProduct.eventEndDate}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, eventEndDate: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Spots / capacity</label>
                                  <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={newProduct.spotsAvailable}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, spotsAvailable: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                    placeholder="100"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Ticket price (₹)</label>
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={newProduct.ticketPrice}
                                    onChange={(e) => setNewProduct((p) => ({ ...p, ticketPrice: e.target.value }))}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                    placeholder="0 for free"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </section>

                        <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                          <div className="flex items-start gap-4 mb-6">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-800 font-bold text-sm">
                              4
                            </span>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">Location & media</h3>
                              <p className="text-sm text-gray-500">Help travellers find you and see your offer.</p>
                            </div>
                          </div>
                          <div className="space-y-4">
                            {listingMode !== 'homestay' && (
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                                  <FaMapMarkerAlt className="text-gray-400" />
                                  District / area
                                </label>
                                <input
                                  type="text"
                                  value={newProduct.district}
                                  onChange={(e) => setNewProduct((p) => ({ ...p, district: e.target.value }))}
                                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                  placeholder="Optional — e.g. Jamshedpur"
                                />
                              </div>
                            )}
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                <FaImage className="text-gray-400" />
                                Cover image
                              </label>
                              <p className="text-xs text-gray-500 mb-3">
                                Use a link, or upload a file (max 5 MB). Preview updates on the right.
                              </p>
                              <div className="flex flex-wrap gap-2 mb-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCoverImageSource('url');
                                    setCoverUploadedFileName('');
                                  }}
                                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${coverImageSource === 'url'
                                      ? 'border-orange-500 bg-orange-50 text-orange-900'
                                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                    }`}
                                >
                                  <FaLink className="text-orange-600" />
                                  Image URL
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCoverImageSource('upload')}
                                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${coverImageSource === 'upload'
                                      ? 'border-orange-500 bg-orange-50 text-orange-900'
                                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                    }`}
                                >
                                  <FaUpload className="text-orange-600" />
                                  Upload image
                                </button>
                              </div>
                              {coverImageSource === 'url' ? (
                                <input
                                  type="url"
                                  value={newProduct.image === defaultListingImage ? '' : newProduct.image}
                                  onChange={(e) => {
                                    const v = e.target.value.trim();
                                    setNewProduct((p) => ({
                                      ...p,
                                      image: v || defaultListingImage,
                                    }));
                                  }}
                                  placeholder="https://example.com/your-photo.jpg"
                                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                />
                              ) : (
                                <div className="space-y-3">
                                  <input
                                    ref={coverFileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    className="hidden"
                                    onChange={handleListingCoverUpload}
                                  />
                                  <div className="flex flex-wrap items-center gap-3">
                                    <button
                                      type="button"
                                      onClick={() => coverFileInputRef.current?.click()}
                                      disabled={coverUploading}
                                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                                    >
                                      {coverUploading ? (
                                        <FaSpinner className="animate-spin text-orange-600" />
                                      ) : (
                                        <FaUpload className="text-orange-600" />
                                      )}
                                      {coverUploading
                                        ? 'Uploading…'
                                        : newProduct.image !== defaultListingImage
                                          ? 'Replace image'
                                          : 'Choose file'}
                                    </button>
                                    <span className="text-xs text-gray-500">
                                      JPEG, PNG, WebP, or GIF · up to 5 MB
                                    </span>
                                  </div>
                                  {coverUploading && (
                                    <div className="rounded-xl border border-dashed border-orange-200 bg-orange-50/50 p-4 flex items-center justify-center gap-2 text-sm text-orange-800">
                                      <FaSpinner className="animate-spin" />
                                      Uploading your image…
                                    </div>
                                  )}
                                  {!coverUploading &&
                                    coverImageSource === 'upload' &&
                                    newProduct.image &&
                                    newProduct.image !== defaultListingImage &&
                                    (coverUploadedFileName ||
                                      (typeof newProduct.image === 'string' &&
                                        newProduct.image.includes('/uploads/'))) && (
                                      <div className="rounded-xl border border-green-200 bg-green-50/80 p-3 flex gap-3 items-stretch">
                                        <div className="relative w-24 h-24 shrink-0 rounded-lg overflow-hidden border border-gray-200 bg-white shadow-sm">
                                          <img
                                            src={newProduct.image}
                                            alt=""
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                              e.target.src = defaultListingImage;
                                            }}
                                          />
                                          <span className="absolute bottom-0 left-0 right-0 bg-black/55 text-white text-[10px] px-1 py-0.5 text-center truncate">
                                            Cover preview
                                          </span>
                                        </div>
                                        <div className="min-w-0 flex-1 flex flex-col justify-center">
                                          <p className="text-xs font-semibold text-green-800 uppercase tracking-wide">
                                            {coverUploadedFileName ? 'Uploaded file' : 'Saved on server'}
                                          </p>
                                          <p
                                            className="text-sm font-semibold text-gray-900 truncate"
                                            title={coverUploadedFileName || newProduct.image}
                                          >
                                            {coverUploadedFileName ||
                                              newProduct.image.split('/').pop() ||
                                              'Image'}
                                          </p>
                                          <p
                                            className="text-xs text-gray-600 mt-1 line-clamp-2 break-all"
                                            title={newProduct.image}
                                          >
                                            {newProduct.image}
                                          </p>
                                          <button
                                            type="button"
                                            onClick={() => coverFileInputRef.current?.click()}
                                            className="text-left text-xs font-medium text-orange-700 hover:underline mt-2"
                                          >
                                            Choose a different file
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                </div>
                              )}
                            </div>
                          </div>
                        </section>

                        <div className="hidden lg:flex flex-wrap gap-3">
                          <button
                            type="submit"
                            disabled={listingSubmitting}
                            className="btn bg-orange-600 hover:bg-orange-700 text-white px-8 inline-flex items-center gap-2 disabled:opacity-60"
                          >
                            {listingSubmitting ? <FaSpinner className="animate-spin" /> : <FaClipboardList />}
                            {editingProductId ? 'Save changes' : 'Publish listing'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProductsSubView('list');
                              resetNewProductForm();
                            }}
                            className="btn border border-gray-300 text-gray-700 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>

                      <aside className="lg:col-span-1 space-y-6">
                        <div className="lg:sticky lg:top-4 space-y-6">
                          <div className="rounded-2xl border border-gray-200 bg-gradient-to-b from-gray-50 to-white overflow-hidden shadow-sm">
                            <div className="aspect-video bg-gray-200 relative">
                              <img
                                src={newProduct.image || defaultListingImage}
                                alt=""
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.src = defaultListingImage;
                                }}
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-black/60 text-white text-xs font-medium">
                                {newProduct.listingCategory}
                              </span>
                            </div>
                            <div className="p-4">
                              <h4 className="font-bold text-gray-900 line-clamp-2">
                                {newProduct.name.trim() || 'Listing title'}
                              </h4>
                              <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                                {newProduct.description.trim() || 'Description preview…'}
                              </p>
                              <div className="mt-3 pt-3 border-t border-gray-100 text-sm">
                                {listingMode === 'handicraft' && (
                                  <span className="font-semibold text-orange-700">
                                    ₹{newProduct.price || '—'} · {newProduct.stock || '—'} in stock
                                  </span>
                                )}
                                {listingMode === 'homestay' && (
                                  <span className="font-semibold text-orange-700">
                                    ₹{newProduct.pricePerNight || '—'}/night · {newProduct.maxGuests || '—'} guests
                                  </span>
                                )}
                                {listingMode === 'event' && (
                                  <span className="font-semibold text-orange-700">
                                    {newProduct.eventDate
                                      ? new Date(newProduct.eventDate).toLocaleString()
                                      : 'Pick date & time'}
                                    {newProduct.ticketPrice !== '' && ` · ₹${newProduct.ticketPrice}`}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="rounded-xl bg-blue-50 border border-blue-100 p-4 text-sm text-blue-900">
                            <p className="font-semibold mb-2 flex items-center gap-2">
                              <FaClipboardList />
                              Before you publish
                            </p>
                            <ul className="list-disc list-inside space-y-1 text-blue-800/90">
                              <li>Use a clear title and a honest description.</li>
                              <li>Double-check price and availability.</li>
                              <li>Cover image should be bright and in focus.</li>
                            </ul>
                          </div>
                        </div>
                      </aside>
                    </form>

                    <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] lg:hidden z-40 flex gap-3 justify-center">
                      <button
                        type="submit"
                        form="vendor-listing-form"
                        disabled={listingSubmitting}
                        className="flex-1 btn bg-orange-600 hover:bg-orange-700 text-white inline-flex items-center justify-center gap-2 max-w-md disabled:opacity-60"
                      >
                        {listingSubmitting ? <FaSpinner className="animate-spin" /> : null}
                        {editingProductId ? 'Save' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProductsSubView('list');
                          resetNewProductForm();
                        }}
                        className="btn border border-gray-300 px-4"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                ) : productsSubView === 'view' && viewingProduct ? (
                  <div className="max-w-4xl mx-auto pb-24 lg:pb-10">
                    <div className="flex flex-wrap items-center gap-3 mb-6">
                      <button
                        type="button"
                        onClick={() => {
                          setViewingProduct(null);
                          setProductsSubView('list');
                        }}
                        className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-orange-600"
                      >
                        <FaArrowLeft className="mr-2" />
                        Back to listings
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditFromProduct(viewingProduct)}
                        className="inline-flex items-center text-sm font-medium px-4 py-2 rounded-lg bg-orange-600 text-white hover:bg-orange-700"
                      >
                        <FaEdit className="mr-2" />
                        Edit listing
                      </button>
                    </div>

                    <div className="rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-sm mb-8">
                      <div className="relative">
                        <img
                          src={viewingProduct.image}
                          alt=""
                          className="w-full max-h-[min(56vh,420px)] object-cover bg-gray-100"
                          onError={(e) => {
                            e.target.src = defaultListingImage;
                          }}
                        />
                        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                          {viewingProduct.vendorBusinessCategory ? (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/95 text-gray-900 shadow">
                              {viewingProduct.vendorBusinessCategory}
                            </span>
                          ) : null}
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold bg-white/95 shadow ${getStatusColor(
                              viewingProduct.status,
                            )}`}
                          >
                            {viewingProduct.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                      <div className="p-6 md:p-10">
                        <p className="text-sm text-orange-600 font-medium mb-1">{viewingProduct.category}</p>
                        <h2 className="text-3xl font-bold text-gray-900 mb-4">{viewingProduct.name}</h2>

                        <div className="mb-8 rounded-xl border border-gray-100 bg-gray-50/80 p-5 md:p-6">
                          <h3 className="text-base font-bold text-gray-900 mb-3">Product description</h3>
                          {viewingProduct.description && String(viewingProduct.description).trim() ? (
                            <p className="text-gray-800 whitespace-pre-wrap leading-relaxed text-[15px] md:text-base">
                              {String(viewingProduct.description).trim()}
                            </p>
                          ) : (
                            <p className="text-gray-500 italic text-sm">
                              No description has been added for this listing yet.
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-6 text-sm text-gray-600 mb-8">
                          <span className="inline-flex items-center gap-1">
                            <FaStar className="text-yellow-400" />
                            {viewingProduct.rating} rating
                          </span>
                          <span>{viewingProduct.sold} sold</span>
                          <span>
                            Revenue: ₹
                            {(
                              (Number(viewingProduct.price) || 0) * (Number(viewingProduct.sold) || 0)
                            ).toLocaleString('en-IN')}
                          </span>
                        </div>

                        {viewingProduct.productType === 'handicraft' && (
                          <div className="grid sm:grid-cols-2 gap-4 mb-8">
                            <div className="rounded-xl bg-gray-50 p-4 border border-gray-100">
                              <p className="text-xs text-gray-500 uppercase">Price</p>
                              <p className="text-xl font-bold text-gray-900">
                                ₹{Number(viewingProduct.price || 0).toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div className="rounded-xl bg-gray-50 p-4 border border-gray-100">
                              <p className="text-xs text-gray-500 uppercase">In stock</p>
                              <p className="text-xl font-bold text-gray-900">
                                {viewingProduct.handicraftStock != null
                                  ? viewingProduct.handicraftStock
                                  : viewingProduct.stock}
                              </p>
                            </div>
                          </div>
                        )}

                        {viewingProduct.productType === 'homestay' && (
                          <div className="space-y-4 mb-8">
                            <div className="grid sm:grid-cols-2 gap-4">
                              <div className="rounded-xl bg-gray-50 p-4 border border-gray-100">
                                <p className="text-xs text-gray-500 uppercase">Per night</p>
                                <p className="text-xl font-bold text-gray-900">
                                  ₹
                                  {Number(
                                    viewingProduct.pricePerNight ?? viewingProduct.price ?? 0,
                                  ).toLocaleString('en-IN')}
                                </p>
                              </div>
                              <div className="rounded-xl bg-gray-50 p-4 border border-gray-100">
                                <p className="text-xs text-gray-500 uppercase">Guests & rooms</p>
                                <p className="text-lg font-semibold text-gray-900">
                                  Up to {viewingProduct.maxGuests ?? viewingProduct.stock} guests
                                  {viewingProduct.rooms != null ? ` · ${viewingProduct.rooms} room(s)` : ''}
                                </p>
                              </div>
                            </div>
                            {Array.isArray(viewingProduct.amenities) && viewingProduct.amenities.length > 0 ? (
                              <div>
                                <p className="text-sm font-semibold text-gray-900 mb-2">Amenities</p>
                                <div className="flex flex-wrap gap-2">
                                  {viewingProduct.amenities.map((a, i) => (
                                    <span
                                      key={i}
                                      className="px-3 py-1 rounded-full bg-orange-50 text-orange-900 text-sm border border-orange-100"
                                    >
                                      {a}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        )}

                        {viewingProduct.productType === 'event' && (
                          <div className="rounded-xl border border-gray-200 p-5 mb-8 space-y-3">
                            <div className="flex items-start gap-3">
                              <FaCalendarAlt className="text-orange-500 mt-1 shrink-0" />
                              <div>
                                <p className="text-sm font-semibold text-gray-900">Starts</p>
                                <p className="text-gray-700">{formatListingDate(viewingProduct.eventDate)}</p>
                              </div>
                            </div>
                            {viewingProduct.eventEndDate ? (
                              <div className="pl-8 border-l-2 border-orange-100">
                                <p className="text-sm font-semibold text-gray-900">Ends</p>
                                <p className="text-gray-700">
                                  {formatListingDate(viewingProduct.eventEndDate)}
                                </p>
                              </div>
                            ) : null}
                            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                              <div>
                                <p className="text-xs text-gray-500 uppercase">Spots</p>
                                <p className="font-semibold text-gray-900">
                                  {viewingProduct.spotsAvailable ?? viewingProduct.stock}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 uppercase">Ticket</p>
                                <p className="font-semibold text-gray-900">
                                  ₹
                                  {Number(
                                    viewingProduct.ticketPrice ?? viewingProduct.price ?? 0,
                                  ).toLocaleString('en-IN')}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {viewingProduct.district ? (
                          <p className="text-sm text-gray-600 flex items-center gap-2">
                            <FaMapMarkerAlt className="text-orange-500 shrink-0" />
                            {viewingProduct.district}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="hidden lg:flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          setViewingProduct(null);
                          setProductsSubView('list');
                        }}
                        className="btn border border-gray-300 text-gray-700 hover:bg-gray-50 px-8"
                      >
                        Back to listings
                      </button>
                    </div>

                    <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] lg:hidden z-40 flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          setViewingProduct(null);
                          setProductsSubView('list');
                        }}
                        className="btn bg-orange-600 hover:bg-orange-700 text-white px-8 w-full max-w-md"
                      >
                        Back to listings
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
                      <div>
                        <h2 className="text-2xl font-bold text-gray-900">My listings</h2>
                        <p className="text-sm text-gray-600 mt-1">
                          Your categories:{' '}
                          <span className="font-medium text-gray-800">
                            {asCategoryArray(vendor).join(', ')}
                          </span>
                          {' · '}
                          Create as many listings as you need in these categories.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAddListing}
                        onClick={() => {
                          if (!canAddListing) return;
                          setViewingProduct(null);
                          resetNewProductForm(categoriesWithoutListing[0]);
                          setProductsSubView('create');
                        }}
                        className="btn bg-orange-600 hover:bg-orange-700 text-white text-sm flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                        title={
                          canAddListing
                            ? 'Open the full-page listing form'
                            : 'Add at least one business category in Settings'
                        }
                      >
                        <FaPlus className="mr-2" />
                        Add listing
                      </button>
                    </div>
                    {products.length === 0 ? (
                      <p className="text-center text-gray-600 py-12 border border-dashed border-gray-200 rounded-xl">
                        No listings yet. Add your first listing to appear in the marketplace.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {products.map((product) => {
                          const pt = product.productType || 'handicraft';
                          const priceLabel =
                            pt === 'homestay' ? 'Per night' : pt === 'event' ? 'Ticket' : 'Price';
                          const unitLabel =
                            pt === 'homestay' ? 'Guests' : pt === 'event' ? 'Spots' : 'Stock';
                          return (
                            <div key={product.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow">
                              <div className="relative">
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-48 object-cover"
                                />
                                <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(product.status)}`}>
                                  {product.status.replace('_', ' ')}
                                </span>
                                {product.vendorBusinessCategory ? (
                                  <span className="absolute top-3 left-3 px-2 py-1 rounded-full text-xs font-medium bg-white/90 text-gray-800 shadow">
                                    {product.vendorBusinessCategory}
                                  </span>
                                ) : null}
                              </div>
                              <div className="p-4">
                                <div className="mb-3">
                                  <h3 className="text-lg font-bold text-gray-900 mb-1">{product.name}</h3>
                                  <p className="text-sm text-gray-600">{product.category}</p>
                                  {product.description && String(product.description).trim() ? (
                                    <p className="text-sm text-gray-600 mt-2 line-clamp-3 leading-snug">
                                      {String(product.description).trim()}
                                    </p>
                                  ) : null}
                                </div>
                                <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                                  <div className="bg-gray-50 rounded-lg p-2">
                                    <p className="text-xs text-gray-600">{priceLabel}</p>
                                    <p className="text-sm font-semibold">
                                      ₹{Number(product.price || 0).toLocaleString('en-IN')}
                                      {pt === 'homestay' && (
                                        <span className="text-xs font-normal text-gray-500"> /night</span>
                                      )}
                                    </p>
                                  </div>
                                  <div className="bg-gray-50 rounded-lg p-2">
                                    <p className="text-xs text-gray-600">{unitLabel}</p>
                                    <p className="text-sm font-semibold">{product.stock}</p>
                                  </div>
                                  <div className="bg-gray-50 rounded-lg p-2">
                                    <p className="text-xs text-gray-600">Sold</p>
                                    <p className="text-sm font-semibold">{product.sold}</p>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between mb-4">
                                  <div className="flex items-center">
                                    <FaStar className="text-yellow-400 text-sm mr-1" />
                                    <span className="text-sm font-semibold">{product.rating}</span>
                                  </div>
                                  <div className="text-sm text-gray-600">
                                    Revenue: ₹{(
                                      (Number(product.price) || 0) * (Number(product.sold) || 0)
                                    ).toLocaleString('en-IN')}
                                  </div>
                                </div>
                                <div className="flex space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditFromProduct(product)}
                                    className="flex-1 btn btn-outline text-sm flex items-center justify-center"
                                    title="Edit listing"
                                  >
                                    <FaEdit className="mr-1" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingProduct(product);
                                      setProductsSubView('view');
                                    }}
                                    className="flex-1 btn bg-orange-600 hover:bg-orange-700 text-white text-sm flex items-center justify-center"
                                    title="View full page"
                                  >
                                    <FaEye className="mr-1" />
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(product.id)}
                                    className="btn btn-outline text-sm flex items-center justify-center px-3 text-red-600 border-red-200 hover:bg-red-50"
                                    title="Remove product"
                                  >
                                    <FaTrash />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Order Management</h2>
                  <div className="flex space-x-2">
                    <select
                      value={orderFilter}
                      onChange={(e) => setOrderFilter(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="all">All Orders</option>
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button className="btn btn-outline text-sm flex items-center">
                      <FaDownload className="mr-2" />
                      Export
                    </button>
                  </div>
                </div>
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fulfillment</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                            No orders match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => (
                          <React.Fragment key={order.id}>
                            <tr className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-sm font-medium text-gray-900">{order.orderId}</td>
                              <td className="px-6 py-4 text-sm text-gray-600">{order.customer}</td>
                              <td className="px-6 py-4 text-sm text-gray-700 capitalize">
                                {order.fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-600">{order.product}</td>
                              <td className="px-6 py-4 text-sm text-gray-600">{order.quantity}</td>
                              <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                                ₹{order.amount.toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-600">{order.date}</td>
                              <td className="px-6 py-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                                  {order.status}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex flex-wrap gap-2 items-center">
                                  <button
                                    type="button"
                                    onClick={() => toggleOrderExpand(order)}
                                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                  >
                                    {expandedOrderId === order.id ? 'Hide' : 'Details'}
                                  </button>
                                  {order.status === 'pending' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleOrderAccept(order.id)}
                                        className="text-green-600 hover:text-green-800"
                                        title="Accept"
                                      >
                                        <FaCheck />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOrderCancel(order.id)}
                                        className="text-red-600 hover:text-red-800"
                                        title="Cancel"
                                      >
                                        <FaTimes />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                            {expandedOrderId === order.id && (
                              <tr>
                                <td colSpan={9} className="px-6 py-4 bg-gray-50 border-t border-gray-100">
                                  <div className="grid md:grid-cols-2 gap-6 text-sm">
                                    <div>
                                      <p className="font-semibold text-gray-900 mb-2">Line items</p>
                                      <ul className="space-y-1 text-gray-700">
                                        {(order.items || []).map((line, idx) => (
                                          <li key={idx}>
                                            {line.productName} × {line.quantity} — ₹
                                            {Number(line.lineTotal ?? line.quantity * line.unitPrice).toLocaleString()}
                                          </li>
                                        ))}
                                      </ul>
                                      {order.customerNotes ? (
                                        <p className="mt-3 text-gray-600">
                                          <span className="font-medium text-gray-800">Customer note: </span>
                                          {order.customerNotes}
                                        </p>
                                      ) : null}
                                    </div>
                                    <div>
                                      {order.fulfillmentType === 'delivery' ? (
                                        <>
                                          <p className="font-semibold text-gray-900 mb-1">Delivery address</p>
                                          <p className="text-gray-700 mb-3">{formatDeliveryAddress(order.deliveryAddress)}</p>
                                        </>
                                      ) : (
                                        <p className="text-gray-700 mb-3">
                                          <span className="font-semibold text-gray-900">Pickup: </span>
                                          Customer will collect as agreed. Add pickup instructions below.
                                        </p>
                                      )}
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        Tracking / courier / pickup instructions (visible to customer)
                                      </label>
                                      <textarea
                                        value={noteDraftById[order.id] ?? ''}
                                        onChange={(e) =>
                                          setNoteDraftById((prev) => ({
                                            ...prev,
                                            [order.id]: e.target.value,
                                          }))
                                        }
                                        rows={3}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-2"
                                        placeholder="e.g. BlueDart AWB 123456789, or pickup at shop 10am–6pm"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          patchOrder(order.id, {
                                            vendorFulfillmentNotes: noteDraftById[order.id] ?? '',
                                          })
                                        }
                                        className="btn btn-outline text-sm px-3 py-1.5 mb-4"
                                      >
                                        Save vendor note
                                      </button>
                                      <div className="flex flex-wrap gap-2 items-center">
                                        {order.status === 'processing' && order.fulfillmentType === 'delivery' && (
                                          <button
                                            type="button"
                                            onClick={() => patchOrder(order.id, { status: 'shipped' })}
                                            className="btn bg-gray-800 text-white text-sm px-3 py-1.5"
                                          >
                                            Mark shipped
                                          </button>
                                        )}
                                        {order.status === 'processing' && order.fulfillmentType === 'pickup' && (
                                          <button
                                            type="button"
                                            onClick={() => patchOrder(order.id, { status: 'delivered' })}
                                            className="btn bg-green-600 text-white text-sm px-3 py-1.5"
                                          >
                                            Mark picked up / done
                                          </button>
                                        )}
                                        {order.status === 'shipped' && (
                                          <button
                                            type="button"
                                            onClick={() => patchOrder(order.id, { status: 'delivered' })}
                                            className="btn bg-green-600 text-white text-sm px-3 py-1.5"
                                          >
                                            Mark delivered
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Revenue Tab */}
            {activeTab === 'revenue' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Revenue Analytics</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <p className="text-gray-600 text-sm mb-2">Total Revenue</p>
                    <p className="text-3xl font-bold text-gray-900">₹{stats.totalRevenue.toLocaleString()}</p>
                    <p className="text-sm text-gray-500 mt-2">From delivered orders</p>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <p className="text-gray-600 text-sm mb-2">This Month</p>
                    <p className="text-3xl font-bold text-gray-900">₹{stats.monthlyRevenue.toLocaleString()}</p>
                    <p className="text-sm text-gray-600 mt-2">{stats.totalOrders} orders</p>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <p className="text-gray-600 text-sm mb-2">Average Order Value</p>
                    <p className="text-3xl font-bold text-gray-900">
                      ₹{stats.totalOrders
                        ? Math.round(stats.totalRevenue / stats.totalOrders).toLocaleString()
                        : '0'}
                    </p>
                    <p className="text-sm text-blue-600 mt-2">Per transaction</p>
                  </div>
                </div>

                {/* Revenue Chart */}
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-6">Monthly Revenue Trend</h3>
                  <div className="space-y-4">
                    {revenueData.map((data) => {
                      const maxRevenue = Math.max(...revenueData.map(d => d.revenue), 0);
                      const widthPercent =
                        maxRevenue > 0 ? (data.revenue / maxRevenue) * 100 : 0;
                      return (
                        <div key={data.month}>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium text-gray-700">{data.month}</span>
                            <span className="text-sm font-semibold text-gray-900">₹{data.revenue.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-3">
                            <div
                              className="bg-gradient-to-r from-orange-500 to-orange-600 h-3 rounded-full transition-all"
                              style={{ width: `${widthPercent}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-6 mt-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Revenue by category</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Estimated earnings from units sold, grouped by product category.
                  </p>
                  <div className="space-y-3">
                    {categoryRevenue.length === 0 ? (
                      <p className="text-sm text-gray-600">No category data yet.</p>
                    ) : (
                      categoryRevenue.map((row) => {
                        const max = Math.max(...categoryRevenue.map((r) => r.revenue), 0);
                        const pct = max > 0 ? (row.revenue / max) * 100 : 0;
                        return (
                          <div key={row.category}>
                            <div className="flex justify-between mb-1">
                              <span className="text-sm font-medium text-gray-700">{row.category}</span>
                              <span className="text-sm font-semibold text-gray-900">
                                ₹{row.revenue.toLocaleString()}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-gradient-to-r from-amber-500 to-orange-600 h-2 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
                  <button
                    type="button"
                    onClick={handleMarkAllNotificationsRead}
                    className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                  >
                    Mark all as read
                  </button>
                </div>
                <div className="space-y-3">
                  {notifications.length === 0 ? (
                    <p className="text-gray-600">No notifications.</p>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleMarkNotificationRead(notification.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleMarkNotificationRead(notification.id);
                          }
                        }}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors ${notification.read ? 'bg-white border-gray-200' : 'bg-orange-50 border-orange-200'
                          } hover:border-orange-300`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{notification.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                            <p className="text-xs text-gray-500 mt-2">{notification.time}</p>
                          </div>
                          {!notification.read && (
                            <div className="w-2 h-2 bg-orange-500 rounded-full ml-4 mt-2"></div>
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
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Vendor Settings</h2>
                {settingsNotice && (
                  <p className="mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                    {settingsNotice}
                  </p>
                )}
                <div className="space-y-6">
                  {/* Business Information */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Business Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Business Name</label>
                        <input
                          type="text"
                          value={vendor.businessName}
                          onChange={(e) =>
                            setVendor((v) => ({ ...v, businessName: e.target.value, name: e.target.value }))
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Contact Email</label>
                        <input
                          type="email"
                          value={vendor.email}
                          onChange={(e) => setVendor((v) => ({ ...v, email: e.target.value }))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                        <input
                          type="tel"
                          value={vendor.phone}
                          onChange={(e) => setVendor((v) => ({ ...v, phone: e.target.value }))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Business categories
                        </label>
                        <p className="text-xs text-gray-500 mb-2">
                          Select all that apply. These categories are available when creating listings.
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {BUSINESS_CATEGORY_OPTIONS.map((cat) => {
                            const selected = asCategoryArray(vendor).includes(cat);
                            return (
                              <label
                                key={cat}
                                className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer select-none"
                              >
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => {
                                    setVendor((v) => {
                                      const current = [...asCategoryArray(v)];
                                      const next = new Set(current);
                                      if (next.has(cat)) {
                                        if (next.size <= 1) return v;
                                        next.delete(cat);
                                      } else {
                                        next.add(cat);
                                      }
                                      const arr = [...next];
                                      return {
                                        ...v,
                                        businessCategories: arr,
                                        businessCategory: arr[0] || v.businessCategory,
                                      };
                                    });
                                  }}
                                  className="w-4 h-4 shrink-0 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                                />
                                {cat}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Business Description</label>
                      <textarea
                        rows="4"
                        value={vendor.description}
                        onChange={(e) => setVendor((v) => ({ ...v, description: e.target.value }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        placeholder="Tell customers about your business..."
                      />
                    </div>
                    <button
                      type="button"
                      onClick={saveBusinessSettings}
                      className="mt-4 btn bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      Save Changes
                    </button>
                  </div>

                  {/* Bank Details */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Payment & Bank Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                        <input
                          type="text"
                          value={bankDetails.bankName}
                          onChange={(e) =>
                            setBankDetails((b) => ({ ...b, bankName: e.target.value }))
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                        <input
                          type="text"
                          value={bankDetails.accountNumber}
                          onChange={(e) =>
                            setBankDetails((b) => ({ ...b, accountNumber: e.target.value }))
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">IFSC Code</label>
                        <input
                          type="text"
                          value={bankDetails.ifsc}
                          onChange={(e) =>
                            setBankDetails((b) => ({ ...b, ifsc: e.target.value }))
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">UPI ID</label>
                        <input
                          type="text"
                          value={bankDetails.upi}
                          onChange={(e) =>
                            setBankDetails((b) => ({ ...b, upi: e.target.value }))
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={saveBankSettings}
                      className="mt-4 btn bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      Update Bank Details
                    </button>
                  </div>

                  {/* Notification Preferences */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Notification Preferences</h3>
                    <div className="space-y-3">
                      {[
                        { key: 'emailOrders', label: 'Email notifications for new orders' },
                        { key: 'smsUrgent', label: 'SMS alerts for urgent updates' },
                        { key: 'lowStock', label: 'Low stock alerts' },
                        { key: 'reviewAlerts', label: 'Customer review notifications' },
                        { key: 'monthlyReport', label: 'Monthly sales report' },
                      ].map(({ key, label }) => (
                        <label key={key} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={notificationPrefs[key]}
                            onChange={(e) =>
                              setNotificationPrefs((p) => ({ ...p, [key]: e.target.checked }))
                            }
                            className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                          />
                          <span className="ml-3 text-sm text-gray-700">{label}</span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={saveNotificationPrefs}
                      className="mt-4 btn bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      Save Preferences
                    </button>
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

export default VendorDashboard;
