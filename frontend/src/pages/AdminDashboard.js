import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import * as FaIcons from "react-icons/fa";
import { apiFetch } from "../services/api";
import DestinationMapPicker from "../components/DestinationMapPicker";
import DestinationMapView from "../components/DestinationMapView";
import FeaturedHomeSequence from "../components/FeaturedHomeSequence";

const {
  FaUsers,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaImage,
  FaArrowLeft,
  FaEye,
  FaShoppingBag,
  FaChartLine,
  FaStar,
  FaArrowUp,
  FaArrowDown,
  FaSave,
  FaHome,
  FaCog,
  FaBell,
  FaSearch,
  FaChevronLeft,
  FaChevronRight,
  FaGlobe,
  FaComments,
  FaWallet,
  FaChartBar,
  FaChartPie,
  FaSignOutAlt,
  FaBars,
  FaTimes,
  FaCheckCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaTimesCircle,
  FaTh,
  FaList,
  FaDownload,
  FaUpload,
  FaSpinner,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaMap,
  FaClock,
  FaThumbsUp,
  FaPlus,
  FaEdit,
  FaTrash,
} = FaIcons;

const CONTACT_SUBJECT_LABELS = {
  general: "General inquiry",
  booking: "Booking assistance",
  partnership: "Partnership opportunity",
  feedback: "Feedback",
  complaint: "Complaint",
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [feedbackFilter, setFeedbackFilter] = useState("all");
  const [adminSearch, setAdminSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [viewMode, setViewMode] = useState("grid");
  const notifRef = useRef(null);

  // Real data states
  const [stats, setStats] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [popularDests, setPopularDests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  const [editingUser, setEditingUser] = useState(null);
  const [userEditForm, setUserEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "user",
    password: "",
  });
  const [userEditSaving, setUserEditSaving] = useState(false);

  // Destination detail view
  const [viewingDest, setViewingDest] = useState(null);

  // Hero settings
  const [heroTitle, setHeroTitle] = useState("Explore Destinations");
  const [heroSubtitle, setHeroSubtitle] = useState("Discover the natural wonders and cultural treasures of Jharkhand");
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [savingHero, setSavingHero] = useState(false);
  const [exploreMsg, setExploreMsg] = useState("");
  const [exploreError, setExploreError] = useState("");

  // Destination form
  const [showAddDest, setShowAddDest] = useState(false);
  /** When set, the add form is in "edit" mode and saves via PUT /admin/destinations/:id */
  const [editingDestId, setEditingDestId] = useState(null);
  const [savingDest, setSavingDest] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [destForm, setDestForm] = useState({
    name: "",
    category: "Hill Station",
    description: "",
    images: [], // array of { url, caption }
    district: "",
    openingTime: "",
    closingTime: "",
    entryFeeIndian: "",
    entryFeeForeigner: "",
    entryFeeCamera: "",
    activities: "",
    facilities: "",
    newImageUrl: "",
    mapLat: null,
    mapLng: null,
    mapPlaceName: "",
    detailedDescription: "",
  });
  const [destFormError, setDestFormError] = useState("");
  const [destFormSuccess, setDestFormSuccess] = useState("");

  const addToast = useCallback((message, type = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const avgRatingDisplay = (s) => {
    if (s?.reviewCount > 0 && s?.averageRating != null && String(s.averageRating).length) {
      return `${s.averageRating} / 5`;
    }
    return "No reviews yet";
  };

  const openUserEditor = (user) => {
    setEditingUser(user);
    setUserEditForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role === "vendor" ? "vendor" : user.role === "admin" ? "admin" : "user",
      password: "",
    });
  };

  const closeUserEditor = () => {
    setEditingUser(null);
    setUserEditForm({ name: "", email: "", phone: "", role: "user", password: "" });
  };

  const saveUserEdit = async (e) => {
    e.preventDefault();
    if (!editingUser?._id) return;
    setUserEditSaving(true);
    try {
      const body = {
        name: userEditForm.name.trim(),
        email: userEditForm.email.trim(),
        phone: userEditForm.phone.trim() || undefined,
        role: userEditForm.role,
      };
      if (userEditForm.password.trim().length >= 6) {
        body.password = userEditForm.password.trim();
      }
      await apiFetch(`/admin/users/${editingUser._id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      addToast("User updated successfully", "success");
      await fetchAllData();
      closeUserEditor();
    } catch (err) {
      addToast(err.message || "Could not update user", "error");
    } finally {
      setUserEditSaving(false);
    }
  };

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, destRes, ordersRes, usersRes, feedbackRes, contactRes, popularRes] = await Promise.allSettled([
        apiFetch("/admin/stats"),
        apiFetch("/admin/destinations"),
        apiFetch("/admin/orders"),
        apiFetch("/admin/users"),
        apiFetch("/admin/feedback"),
        apiFetch("/admin/contact-messages"),
        apiFetch("/analytics/popular-destinations"),
      ]);

      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (destRes.status === "fulfilled") setDestinations(destRes.value.data || []);
      if (ordersRes.status === "fulfilled") setOrders(ordersRes.value.data || []);
      if (usersRes.status === "fulfilled") setUsers(usersRes.value.data || []);
      if (feedbackRes.status === "fulfilled") setFeedback(feedbackRes.value.data || []);
      if (contactRes.status === "fulfilled") setContactMessages(contactRes.value.data || []);
      if (popularRes.status === "fulfilled") setPopularDests(popularRes.value.data || []);
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    } finally {
      setLoading(false);
      setStatsLoading(false);
    }
  }, []);

  const loadSiteSettings = useCallback(async () => {
    try {
      const res = await apiFetch("/admin/site-settings");
      const sd = res.data;
      if (sd?.destinationsHeroTitle) setHeroTitle(sd.destinationsHeroTitle);
      if (sd?.destinationsHeroSubtitle) setHeroSubtitle(sd.destinationsHeroSubtitle);
      if (sd?.destinationsHeroImageUrl) setHeroImageUrl(sd.destinationsHeroImageUrl);
    } catch (e) {
      // silent fail — defaults are fine
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userType = localStorage.getItem("userType");
    if (!token || userType !== "admin") {
      navigate("/login");
      return;
    }
    fetchAllData();
    loadSiteSettings();
  }, [navigate, fetchAllData, loadSiteSettings]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const saveHero = async (e) => {
    e.preventDefault();
    setExploreMsg("");
    setExploreError("");
    setSavingHero(true);
    try {
      await apiFetch("/admin/site-settings", {
        method: "PUT",
        body: JSON.stringify({
          destinationsHeroTitle: heroTitle,
          destinationsHeroSubtitle: heroSubtitle,
          destinationsHeroImageUrl: heroImageUrl,
        }),
      });
      setExploreMsg("Saved. Visitors will see this on the Destinations page.");
      addToast("Hero settings saved successfully", "success");
    } catch (err) {
      setExploreError(err.message || "Could not save.");
      addToast("Failed to save settings", "error");
    } finally {
      setSavingHero(false);
    }
  };

  const patchDestination = async (id, body) => {
    try {
      await apiFetch(`/admin/destinations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      await fetchAllData();
      addToast("Destination updated", "success");
    } catch (err) {
      addToast("Update failed: " + (err.message || "Unknown error"), "error");
    }
  };

  const featuredForHome = useMemo(
    () =>
      destinations
        .filter((d) => d.isFeaturedOnHome)
        .sort((a, b) => (a.featuredOrder ?? 0) - (b.featuredOrder ?? 0)),
    [destinations],
  );

  const [savingFeaturedOrder, setSavingFeaturedOrder] = useState(false);

  const commitFeaturedHomeOrder = useCallback(
    async (orderedDestinations) => {
      setSavingFeaturedOrder(true);
      try {
        await apiFetch("/admin/destinations-featured-order", {
          method: "PATCH",
          body: JSON.stringify({
            orderedIds: orderedDestinations.map((d) => d._id),
          }),
        });
        await fetchAllData();
        addToast("Homepage featured order saved", "success");
      } catch (err) {
        addToast(err.message || "Could not save homepage order", "error");
      } finally {
        setSavingFeaturedOrder(false);
      }
    },
    [fetchAllData, addToast],
  );

  const handleDestFormChange = (field, value) => {
    setDestForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetDestForm = () => {
    setEditingDestId(null);
    setDestForm({
      name: "",
      category: "Hill Station",
      description: "",
      detailedDescription: "",
      images: [],
      district: "",
      openingTime: "",
      closingTime: "",
      entryFeeIndian: "",
      entryFeeForeigner: "",
      entryFeeCamera: "",
      activities: "",
      facilities: "",
      newImageUrl: "",
      mapLat: null,
      mapLng: null,
      mapPlaceName: "",
    });
    setDestFormError("");
    setDestFormSuccess("");
  };

  const openEditDestination = (row) => {
    const coords = row.location?.coordinates;
    setEditingDestId(String(row._id));
    setDestForm({
      name: row.name || "",
      category: row.category || "Hill Station",
      description: row.description || "",
      detailedDescription: row.detailedDescription || "",
      images: Array.isArray(row.images)
        ? row.images.map((img) => ({ url: img.url, caption: img.caption || "" }))
        : [],
      district: row.location?.district || row.location?.address || "",
      openingTime: row.timings?.opening || "",
      closingTime: row.timings?.closing || "",
      entryFeeIndian: row.entryFee?.indian != null ? String(row.entryFee.indian) : "",
      entryFeeForeigner: row.entryFee?.foreigner != null ? String(row.entryFee.foreigner) : "",
      entryFeeCamera: row.entryFee?.camera != null ? String(row.entryFee.camera) : "",
      activities: Array.isArray(row.activities) ? row.activities.join(", ") : "",
      facilities: Array.isArray(row.facilities) ? row.facilities.join(", ") : "",
      newImageUrl: "",
      mapLat:
        coords?.latitude != null && Number.isFinite(Number(coords.latitude))
          ? Number(coords.latitude)
          : null,
      mapLng:
        coords?.longitude != null && Number.isFinite(Number(coords.longitude))
          ? Number(coords.longitude)
          : null,
      mapPlaceName: row.location?.placeName || row.location?.address || "",
    });
    setDestFormError("");
    setDestFormSuccess("");
    setShowAddDest(true);
  };

  const createDestination = async (e) => {
    e.preventDefault();
    setDestFormError("");
    setDestFormSuccess("");
    setSavingDest(true);

    if (!destForm.name.trim()) {
      setDestFormError("Destination name is required");
      setSavingDest(false);
      return;
    }
    if (!destForm.description.trim()) {
      setDestFormError("Description is required");
      setSavingDest(false);
      return;
    }

    try {
      const basePayload = {
        name: destForm.name.trim(),
        category: destForm.category,
        description: destForm.description.trim(),
        detailedDescription: destForm.detailedDescription?.trim() || undefined,
        images: destForm.images.length > 0
          ? destForm.images.map((img, i) => ({ url: img.url, caption: img.caption || `${destForm.name} ${i + 1}` }))
          : [],
        location: (() => {
          const loc = {};
          if (destForm.district.trim()) {
            loc.district = destForm.district.trim();
          }
          if (destForm.mapPlaceName?.trim()) {
            loc.placeName = destForm.mapPlaceName.trim();
          }
          const addrLine = destForm.mapPlaceName?.trim() || destForm.district.trim();
          if (addrLine) {
            loc.address = addrLine;
          }
          if (
            destForm.mapLat != null &&
            destForm.mapLng != null &&
            Number.isFinite(Number(destForm.mapLat)) &&
            Number.isFinite(Number(destForm.mapLng))
          ) {
            loc.coordinates = {
              latitude: Number(destForm.mapLat),
              longitude: Number(destForm.mapLng),
            };
          }
          return loc;
        })(),
        timings: destForm.openingTime || destForm.closingTime
          ? { opening: destForm.openingTime, closing: destForm.closingTime }
          : {},
        entryFee: (destForm.entryFeeIndian || destForm.entryFeeForeigner || destForm.entryFeeCamera)
          ? {
              indian: destForm.entryFeeIndian ? Number(destForm.entryFeeIndian) : undefined,
              foreigner: destForm.entryFeeForeigner ? Number(destForm.entryFeeForeigner) : undefined,
              camera: destForm.entryFeeCamera ? Number(destForm.entryFeeCamera) : undefined,
            }
          : {},
        activities: destForm.activities.trim()
          ? destForm.activities.split(",").map((a) => a.trim()).filter(Boolean)
          : [],
        facilities: destForm.facilities.trim()
          ? destForm.facilities.split(",").map((f) => f.trim()).filter(Boolean)
          : [],
      };

      if (editingDestId) {
        await apiFetch(`/admin/destinations/${editingDestId}`, {
          method: "PUT",
          body: JSON.stringify(basePayload),
        });
        setDestFormSuccess(`"${destForm.name}" updated successfully!`);
        addToast(`Destination "${destForm.name}" saved`, "success");
      } else {
        const createPayload = {
          ...basePayload,
          isActive: true,
          isFeaturedOnHome: false,
          featuredOrder: 0,
          viewCount: 0,
          rating: { average: 0, count: 0 },
        };
        await apiFetch("/destinations", {
          method: "POST",
          body: JSON.stringify(createPayload),
        });
        setDestFormSuccess(`"${destForm.name}" created successfully!`);
        addToast(`Destination "${destForm.name}" created`, "success");
      }

      resetDestForm();
      setShowAddDest(false);
      await fetchAllData();
    } catch (err) {
      setDestFormError(err.message || (editingDestId ? "Failed to update destination" : "Failed to create destination"));
      addToast(editingDestId ? "Failed to update destination" : "Failed to create destination", "error");
    } finally {
      setSavingDest(false);
    }
  };

  const handleDestImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        addToast(`${file.name} is not an image file`, "error");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        addToast(`${file.name} is too large (max 5MB)`, "error");
        continue;
      }

      setUploadingImage(true);
      try {
        const fd = new FormData();
        fd.append("file", file);
        const data = await apiFetch("/admin/upload-destination-image", {
          method: "POST",
          body: fd,
        });
        const url = data.url;
        if (url) {
          setDestForm((prev) => ({
            ...prev,
            images: [...prev.images, { url, caption: "" }],
          }));
          addToast(`Image uploaded successfully`, "success");
        }
      } catch (err) {
        addToast(`Failed to upload ${file.name}`, "error");
      } finally {
        setUploadingImage(false);
      }
    }
    e.target.value = "";
  };

  const handleDestImageUrlAdd = () => {
    const url = destForm.newImageUrl?.trim();
    if (!url) return;
    setDestForm((prev) => ({
      ...prev,
      images: [...prev.images, { url, caption: "" }],
      newImageUrl: "",
    }));
  };

  const removeDestImage = (index) => {
    setDestForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const updateDestImageCaption = (index, caption) => {
    setDestForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => i === index ? { ...img, caption } : img),
    }));
  };

  const deleteDestination = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This will deactivate it.`)) return;
    try {
      await apiFetch(`/admin/destinations/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: false }),
      });
      await fetchAllData();
      addToast(`"${name}" deactivated`, "success");
    } catch (err) {
      addToast("Delete failed: " + (err.message || "Unknown error"), "error");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userType");
    navigate("/login");
  };

  const sidebarLinks = [
    { id: "overview", label: "Overview", icon: FaHome },
    { id: "destinations", label: "Destinations", icon: FaMapMarkedAlt },
    { id: "marketplace", label: "Marketplace", icon: FaShoppingBag },
    { id: "users", label: "Users", icon: FaUsers },
    { id: "analytics", label: "Analytics", icon: FaChartBar },
    { id: "feedback", label: "Feedback", icon: FaComments },
    { id: "settings", label: "Site Settings", icon: FaCog },
  ];

  const notifications = [
    { id: 1, type: "success", message: `${stats?.pendingOrders || 0} orders pending review`, time: "Just now" },
    { id: 2, type: "info", message: `${stats?.totalUsers || 0} total registered users`, time: "Updated" },
    { id: 3, type: "success", message: `${stats?.activeDestinations || 0} active destinations`, time: "Live" },
    { id: 4, type: "info", message: `Revenue: ₹${(stats?.totalRevenue || 0).toLocaleString()}`, time: "All time" },
  ];

  const monthlyData = stats?.monthlyData || [];
  const maxVisitors = Math.max(...monthlyData.map((d) => d.visitors || 0), 1);
  const maxOrders = Math.max(...monthlyData.map((d) => d.orders || 0), 1);

  const ToastIcon = ({ type }) => {
    switch (type) {
      case "success": return <FaCheckCircle className="text-emerald-500" />;
      case "error": return <FaTimesCircle className="text-red-500" />;
      case "warning": return <FaExclamationTriangle className="text-amber-500" />;
      default: return <FaInfoCircle className="text-blue-500" />;
    }
  };

  const ToastContainer = () => (
    <div className="fixed top-24 right-6 z-50 flex flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-center gap-3 px-5 py-3 bg-white rounded-xl shadow-xl border-l-4"
          style={{
            borderLeftColor: toast.type === "success" ? "#10b981" : toast.type === "error" ? "#ef4444" : toast.type === "warning" ? "#f59e0b" : "#3b82f6",
            animation: "slideInRight 0.3s ease-out"
          }}
        >
          <ToastIcon type={toast.type} />
          <span className="text-sm font-medium text-gray-700">{toast.message}</span>
          <button onClick={() => setToasts((p) => p.filter((t) => t.id !== toast.id))} className="ml-2 text-gray-400 hover:text-gray-600">
            <FaTimes size={12} />
          </button>
        </div>
      ))}
    </div>
  );

  const StatusBadge = ({ status }) => {
    const map = {
      pending: { bg: "bg-amber-50", text: "text-amber-700", label: "Pending" },
      processing: { bg: "bg-blue-50", text: "text-blue-700", label: "Processing" },
      shipped: { bg: "bg-purple-50", text: "text-purple-700", label: "Shipped" },
      delivered: { bg: "bg-emerald-50", text: "text-emerald-700", label: "Delivered" },
      cancelled: { bg: "bg-red-50", text: "text-red-700", label: "Cancelled" },
      paid: { bg: "bg-emerald-50", text: "text-emerald-700", label: "Paid" },
      failed: { bg: "bg-red-50", text: "text-red-700", label: "Failed" },
      refunded: { bg: "bg-gray-50", text: "text-gray-700", label: "Refunded" },
    };
    const s = map[status] || { bg: "bg-gray-50", text: "text-gray-700", label: status };
    return <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full ${s.bg} ${s.text}`}>{s.label}</span>;
  };

  const UserRoleBadge = ({ role }) => {
    const normalized = role === "user" ? "tourist" : role;
    const map = {
      admin: { bg: "bg-red-50", text: "text-red-700", icon: FaUser, label: "Admin" },
      vendor: { bg: "bg-purple-50", text: "text-purple-700", icon: FaShoppingBag, label: "Vendor" },
      tourist: { bg: "bg-blue-50", text: "text-blue-700", icon: FaMap, label: "Tourist" },
    };
    const r = map[normalized] || map.tourist;
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full ${r.bg} ${r.text}`}>
        <r.icon size={10} /> {r.label}
      </span>
    );
  };

  const StatCard = ({ label, value, growth, icon: Icon, gradient, bg, onClick }) => (
    <button type="button" onClick={onClick} aria-label={`View ${label}`} className="text-left w-full cursor-pointer bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-lg hover:border-gray-200 transition-all group">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl ${bg} flex items-center justify-center group-hover:scale-110 transition-transform`}>
          <Icon className={`text-transparent bg-gradient-to-br ${gradient}`} size={22} />
        </div>
        {growth != null && growth !== 0 && (
          <div className={`flex items-center gap-1 text-sm font-bold px-2.5 py-1 rounded-full ${growth >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>
            {growth >= 0 ? <FaArrowUp size={12} /> : <FaArrowDown size={12} />}
            {Math.abs(growth)}%
          </div>
        )}
      </div>
      <p className="text-gray-500 text-sm font-medium mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fadeInUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-fade-in-up { animation: fadeInUp 0.4s ease-out forwards; }
        .animate-spin { animation: spin 0.8s linear infinite; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>

      <ToastContainer />

      {editingUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Edit user</h3>
              <button type="button" onClick={closeUserEditor} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Close">
                <FaTimes />
              </button>
            </div>
            <form onSubmit={saveUserEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Full name</label>
                <input
                  type="text"
                  value={userEditForm.name}
                  onChange={(e) => setUserEditForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                <input
                  type="email"
                  value={userEditForm.email}
                  onChange={(e) => setUserEditForm((f) => ({ ...f, email: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Phone</label>
                <input
                  type="tel"
                  value={userEditForm.phone}
                  onChange={(e) => setUserEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Role</label>
                <select
                  value={userEditForm.role}
                  onChange={(e) => setUserEditForm((f) => ({ ...f, role: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="user">Tourist</option>
                  <option value="vendor">Vendor</option>
                  <option value="admin">Admin</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Promote to admin or change account type as needed.</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">New password (optional)</label>
                <input
                  type="password"
                  value={userEditForm.password}
                  onChange={(e) => setUserEditForm((f) => ({ ...f, password: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="Leave blank to keep current password"
                  minLength={6}
                  autoComplete="new-password"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={closeUserEditor} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={userEditSaving}
                  className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {userEditSaving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 z-40 flex flex-col transition-all duration-300 ${sidebarCollapsed ? "w-20" : "w-64"} shadow-2xl`}>
        <div className="p-5 border-b border-gray-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <FaGlobe className="text-white text-lg" />
            </div>
            {!sidebarCollapsed && (
              <div>
                <h1 className="text-white font-bold text-lg leading-tight">Jharkhand</h1>
                <p className="text-gray-400 text-xs">Admin Portal</p>
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          <ul className="space-y-1 px-3">
            {sidebarLinks.map(({ id, label, icon: Icon }) => (
              <li key={id}>
                <button
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group ${
                    activeTab === id
                      ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/25"
                      : "text-gray-400 hover:text-white hover:bg-gray-700/50"
                  }`}
                >
                  <Icon className={`text-lg flex-shrink-0 ${activeTab === id ? "text-white" : "text-gray-500 group-hover:text-white"}`} />
                  {!sidebarCollapsed && <span className="font-medium text-sm">{label}</span>}
                  {activeTab === id && !sidebarCollapsed && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/60" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-gray-700/50 space-y-2">
          <button
            onClick={() => navigate("/")}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 transition-all"
          >
            <FaHome className="text-sm" />
            {!sidebarCollapsed && <span className="text-sm">Back to Website</span>}
          </button>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-gray-700/50 transition-all"
          >
            {sidebarCollapsed ? <FaChevronRight /> : <><FaChevronLeft /><span className="text-sm">Collapse</span></>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? "ml-20" : "ml-64"}`}>
        {/* Top Header */}
        <header className="sticky top-0 bg-white/95 backdrop-blur-xl border-b border-gray-200/80 z-30 shadow-sm">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 capitalize">
                  {activeTab === "overview" ? "Dashboard Overview" :
                   activeTab === "destinations" ? "Destinations Management" :
                   activeTab === "marketplace" ? "Marketplace & Orders" :
                   activeTab === "users" ? "User Management" :
                   activeTab === "analytics" ? "Analytics" :
                   activeTab === "feedback" ? "Feedback & Reviews" :
                   "Site Settings"}
                </h2>
                <p className="text-sm text-gray-500 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  {loading ? "Loading data..." : `Last updated: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true })} IST`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 px-4 py-2.5 bg-gray-100 rounded-xl">
                <FaSearch className="text-gray-400" />
                <input type="text" value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)} onKeyDown={(e) => { if (e.key !== "Enter") return; const q = adminSearch.toLowerCase(); if (q.includes("order") || q.includes("revenue") || q.includes("market")) { setOrderStatusFilter(q.includes("pending") ? "pending" : "all"); setActiveTab("marketplace"); } else if (q.includes("user") || q.includes("vendor") || q.includes("tourist") || q.includes("admin")) { setUserRoleFilter(q.includes("vendor") ? "vendor" : q.includes("tourist") ? "tourist" : q.includes("admin") ? "admin" : "all"); setActiveTab("users"); } else if (q.includes("feedback") || q.includes("review") || q.includes("contact")) setActiveTab("feedback"); else if (q.includes("analytic") || q.includes("visitor") || q.includes("rating")) setActiveTab("analytics"); else if (q.includes("setting")) setActiveTab("settings"); else setActiveTab("destinations"); }} placeholder="Search orders, users, destinations… (Enter)" aria-label="Search dashboard sections" className="bg-transparent outline-none text-sm text-gray-700 w-64" />
              </div>

              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition-all"
                >
                  <FaBell />
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                    {stats?.pendingOrders > 0 ? stats.pendingOrders : 0}
                  </span>
                </button>

                {showNotifications && (
                  <div className="absolute right-0 top-14 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden animate-fade-in-up">
                    <div className="px-5 py-4 border-b border-gray-100">
                      <h3 className="font-bold text-gray-900">Notifications</h3>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.map((notif) => (
                        <div key={notif.id} className="px-5 py-3.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0">
                          <div className="flex items-start gap-3">
                            <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${notif.type === "success" ? "bg-emerald-500" : notif.type === "warning" ? "bg-amber-500" : "bg-blue-500"}`} />
                            <div>
                              <p className="text-sm text-gray-700 font-medium">{notif.message}</p>
                              <p className="text-xs text-gray-400 mt-0.5">{notif.time}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-semibold text-gray-900">Admin</p>
                  <p className="text-xs text-gray-500">Super Admin</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold shadow-lg">
                  A
                </div>
              </div>

              <button onClick={handleLogout} className="p-2.5 rounded-xl bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 transition-all" title="Logout">
                <FaSignOutAlt />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">

          {/* ============ OVERVIEW TAB ============ */}
          {activeTab === "overview" && (
            <div className="space-y-6 animate-fade-in-up">
              {statsLoading ? (
                <div className="flex items-center justify-center py-20">
                  <FaSpinner className="text-orange-500 text-3xl animate-spin" />
                  <span className="ml-3 text-gray-500">Loading dashboard...</span>
                </div>
              ) : (
                <>
                  {/* KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                    <StatCard onClick={() => setActiveTab("analytics")} label="Total Visitors" value={(stats?.totalVisitors || 0).toLocaleString()} growth={stats?.visitorGrowth} icon={FaUsers} gradient="from-blue-500 to-indigo-600" bg="bg-blue-50" />
                    <StatCard onClick={() => setActiveTab("destinations")} label="Active Destinations" value={stats?.activeDestinations || 0} icon={FaMapMarkedAlt} gradient="from-emerald-500 to-teal-600" bg="bg-emerald-50" />
                    <StatCard onClick={() => { setOrderStatusFilter("all"); setActiveTab("marketplace"); }} label="Total Orders" value={(stats?.totalOrders || 0).toLocaleString()} growth={stats?.revenueGrowth} icon={FaShoppingBag} gradient="from-purple-500 to-pink-600" bg="bg-purple-50" />
                    <StatCard
                      onClick={() => setActiveTab("feedback")} label="Avg. Rating"
                      value={avgRatingDisplay(stats)}
                      icon={FaStar}
                      gradient="from-amber-500 to-orange-600"
                      bg="bg-amber-50"
                    />
                  </div>

                  {/* Secondary Stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <button type="button" onClick={() => { setUserRoleFilter("all"); setActiveTab("users"); }} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center cursor-pointer hover:shadow-md">
                      <p className="text-2xl font-bold text-gray-900">{stats?.totalUsers || 0}</p>
                      <p className="text-xs text-gray-500 mt-1">Total Users</p>
                    </button>
                    <button type="button" onClick={() => { setUserRoleFilter("vendor"); setActiveTab("users"); }} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center cursor-pointer hover:shadow-md">
                      <p className="text-2xl font-bold text-gray-900">{stats?.vendorCount || 0}</p>
                      <p className="text-xs text-gray-500 mt-1">Vendors</p>
                    </button>
                    <button type="button" onClick={() => { setOrderStatusFilter("pending"); setActiveTab("marketplace"); }} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center cursor-pointer hover:shadow-md">
                      <p className="text-2xl font-bold text-gray-900">{stats?.pendingOrders || 0}</p>
                      <p className="text-xs text-gray-500 mt-1">Pending Orders</p>
                    </button>
                    <button type="button" onClick={() => { setOrderStatusFilter("all"); setActiveTab("marketplace"); }} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center cursor-pointer hover:shadow-md">
                      <p className="text-2xl font-bold text-emerald-600">₹{((stats?.totalRevenue || 0) / 1000).toFixed(1)}k</p>
                      <p className="text-xs text-gray-500 mt-1">Total Revenue</p>
                    </button>
                  </div>

                  {/* Charts Row */}
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                    <div className="xl:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Activity Trends</h3>
                          <p className="text-sm text-gray-500">Orders per month (last 8 months)</p>
                        </div>
                        <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{monthlyData.length} months</span>
                      </div>
                      {monthlyData.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                          <FaChartBar size={32} className="mb-2 opacity-30" />
                          <p className="text-sm">No order data available yet</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {monthlyData.map((data, i) => (
                            <div key={i} className="flex items-center gap-4">
                              <span className="w-10 text-sm font-semibold text-gray-500">{data.month}</span>
                              <div className="flex-1 relative">
                                <div className="h-10 bg-gray-50 rounded-lg overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-lg flex items-center justify-end px-3 transition-all duration-700 ease-out"
                                    style={{ width: `${Math.max((data.orders / maxOrders) * 100, data.orders > 0 ? 8 : 0)}%` }}
                                  >
                                    {data.orders > 0 && (
                                      <span className="text-white text-xs font-bold whitespace-nowrap">{data.orders} orders</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <span className="text-xs text-gray-400 w-16 text-right">₹{(data.revenue || 0).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Quick Stats</h3>
                          <p className="text-sm text-gray-500">Platform overview</p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center"><FaMapMarkedAlt className="text-emerald-500" size={14} /></div>
                            <span className="text-sm text-gray-700">Active Destinations</span>
                          </div>
                          <span className="font-bold text-gray-900">{stats?.activeDestinations || 0} / {stats?.totalDestinations || 0}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center"><FaUsers className="text-purple-500" size={14} /></div>
                            <span className="text-sm text-gray-700">Vendors</span>
                          </div>
                          <span className="font-bold text-gray-900">{stats?.vendorCount || 0}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center"><FaUser className="text-blue-500" size={14} /></div>
                            <span className="text-sm text-gray-700">Tourists</span>
                          </div>
                          <span className="font-bold text-gray-900">{stats?.touristCount || 0}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center"><FaStar className="text-amber-500" size={14} /></div>
                            <span className="text-sm text-gray-700">Avg. Rating</span>
                          </div>
                          <span className="font-bold text-gray-900">{avgRatingDisplay(stats)}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center"><FaShoppingBag className="text-red-500" size={14} /></div>
                            <span className="text-sm text-gray-700">Pending Orders</span>
                          </div>
                          <span className="font-bold text-amber-600">{stats?.pendingOrders || 0}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recent Orders + Popular Destinations */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center justify-between mb-5">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Recent Orders</h3>
                          <p className="text-sm text-gray-500">{stats?.recentOrders?.length || 0} latest orders</p>
                        </div>
                        <button onClick={() => setActiveTab("marketplace")} className="text-sm text-orange-500 font-semibold hover:text-orange-600">View all</button>
                      </div>
                      {stats?.recentOrders?.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                          <FaShoppingBag size={32} className="mb-2 opacity-30" />
                          <p className="text-sm">No orders yet</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {(stats?.recentOrders || []).slice(0, 5).map((order, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
                                  <FaShoppingBag className="text-orange-500" size={14} />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900 text-sm">{order.customerName || "Guest"}</p>
                                  <p className="text-xs text-gray-500 font-mono">{order.orderNumber}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-gray-900">₹{order.totalAmount?.toLocaleString()}</p>
                                <StatusBadge status={order.status} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center justify-between mb-5">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Popular Destinations</h3>
                          <p className="text-sm text-gray-500">Most visited locations</p>
                        </div>
                        <button onClick={() => setActiveTab("destinations")} className="text-sm text-orange-500 font-semibold hover:text-orange-600">Manage</button>
                      </div>
                      {popularDests.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                          <FaMapMarkedAlt size={32} className="mb-2 opacity-30" />
                          <p className="text-sm">No destination data</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {popularDests.slice(0, 5).map((dest, i) => (
                            <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white font-bold text-sm shadow">
                                {i + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-gray-900 truncate">{dest.name}</h4>
                                <div className="flex items-center gap-3 mt-0.5">
                                  <span className="text-xs text-gray-500">{dest.category || "General"}</span>
                                  <span className="text-xs text-gray-400">{dest.viewCount?.toLocaleString() || 0} visits</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 text-amber-400">
                                <FaStar size={12} />
                                <span className="text-xs font-bold text-gray-600">{dest.rating?.average?.toFixed(1) ?? "N/A"}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recent Feedback */}
                  <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">Recent Feedback</h3>
                        <p className="text-sm text-gray-500">{feedback.length} latest reviews</p>
                      </div>
                      <button onClick={() => setActiveTab("feedback")} className="text-sm text-orange-500 font-semibold hover:text-orange-600">View all</button>
                    </div>
                    {feedback.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                        <FaComments size={32} className="mb-2 opacity-30" />
                        <p className="text-sm">No feedback yet</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {feedback.slice(0, 4).map((fb, i) => (
                          <div key={i} className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-all">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className="font-semibold text-gray-900 text-sm">{fb.userName || "Anonymous"}</h4>
                                <p className="text-xs text-gray-500">{fb.destinationId?.name || fb.type || "General"}</p>
                              </div>
                              <div className="flex items-center gap-0.5">
                                {[...Array(5)].map((_, j) => (
                                  <FaStar key={j} size={11} className={j < (fb.rating || 0) ? "text-amber-400" : "text-gray-300"} />
                                ))}
                              </div>
                            </div>
                            <p className="text-sm text-gray-600 leading-relaxed line-clamp-2">{fb.comment}</p>
                            <div className="flex items-center gap-2 mt-2">
                              {fb.sentimentLabel && (
                                <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${
                                  fb.sentimentLabel === "positive" ? "bg-emerald-50 text-emerald-700" :
                                  fb.sentimentLabel === "negative" ? "bg-red-50 text-red-700" :
                                  "bg-gray-100 text-gray-700"
                                }`}>{fb.sentimentLabel}</span>
                              )}
                              <span className="text-xs text-gray-400">{new Date(fb.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ============ DESTINATIONS TAB ============ */}
          {activeTab === "destinations" && (
            <div className="space-y-6 animate-fade-in-up">

              {/* ===== Add Destination Full Page ===== */}
              {showAddDest ? (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                  {/* Page Header */}
                  <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button onClick={() => { setShowAddDest(false); resetDestForm(); }}
                          className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all">
                          <FaArrowLeft />
                        </button>
                        <div>
                          <h3 className="font-bold text-white text-xl">{editingDestId ? "Edit destination" : "Add new destination"}</h3>
                          <p className="text-emerald-100 text-sm">
                            {editingDestId
                              ? "Update details, map pin, and images — featured status and visit counts stay the same."
                              : "Create a destination for the public site"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={createDestination} className="p-6">
                    {destFormError && (
                      <div className="mb-6 flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700">
                        <FaExclamationTriangle size={16} />
                        <span className="text-sm font-medium">{destFormError}</span>
                      </div>
                    )}
                    {destFormSuccess && (
                      <div className="mb-6 flex items-center gap-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700">
                        <FaCheckCircle size={16} />
                        <span className="text-sm font-medium">{destFormSuccess}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      {/* Left Column - Form Fields */}
                      <div className="lg:col-span-2 space-y-6">
                        {/* Basic Info Section */}
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                          <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <FaMapMarkedAlt className="text-emerald-500" /> Basic Information
                          </h4>
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                Destination Name <span className="text-red-500">*</span>
                              </label>
                              <input type="text" value={destForm.name} onChange={(e) => handleDestFormChange("name", e.target.value)}
                                placeholder="e.g. Netarhat Hill Station"
                                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                  Category <span className="text-red-500">*</span>
                                </label>
                                <select value={destForm.category} onChange={(e) => handleDestFormChange("category", e.target.value)}
                                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all">
                                  {["Hill Station", "Wildlife", "Waterfall", "Spiritual", "Adventure", "Cultural", "City"].map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">District</label>
                                <input type="text" value={destForm.district} onChange={(e) => handleDestFormChange("district", e.target.value)}
                                  placeholder="e.g. Latehar"
                                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                Description <span className="text-red-500">*</span>
                              </label>
                              <textarea value={destForm.description} onChange={(e) => handleDestFormChange("description", e.target.value)}
                                placeholder="Describe what makes this destination special..."
                                rows={4}
                                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                Longer description (optional)
                              </label>
                              <textarea value={destForm.detailedDescription || ""} onChange={(e) => handleDestFormChange("detailedDescription", e.target.value)}
                                placeholder="Extra detail for the public destination page…"
                                rows={4}
                                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Map — pin + search */}
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                          <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <FaMapMarkerAlt className="text-emerald-500" /> Location on map
                          </h4>
                          <DestinationMapPicker
                            latitude={destForm.mapLat}
                            longitude={destForm.mapLng}
                            selectedPlaceLabel={destForm.mapPlaceName || ""}
                            onChange={(next) =>
                              setDestForm((p) => ({
                                ...p,
                                mapLat: next.latitude,
                                mapLng: next.longitude,
                                ...(next.displayName !== undefined
                                  ? { mapPlaceName: next.displayName || "" }
                                  : {}),
                              }))
                            }
                          />
                        </div>

                        {/* Images Section */}
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                          <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <FaImage className="text-emerald-500" /> Images (for slideshow)
                          </h4>

                          {/* Upload Area */}
                          <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Images</label>
                            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-emerald-400 transition-all cursor-pointer bg-white"
                              onClick={() => document.getElementById("dest-image-upload").click()}>
                              <input type="file" id="dest-image-upload" multiple accept="image/*" className="hidden"
                                onChange={handleDestImageUpload} />
                              <FaUpload className="text-3xl text-gray-400 mx-auto mb-2" />
                              <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                              <p className="text-xs text-gray-500 mt-1">PNG, JPG, WebP up to 5MB each</p>
                              {uploadingImage && (
                                <div className="mt-3 flex items-center justify-center gap-2 text-emerald-600">
                                  <FaSpinner className="animate-spin" /> Uploading...
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Add by URL */}
                          <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Or add image URL</label>
                            <div className="flex gap-2">
                              <input type="url" value={destForm.newImageUrl || ""}
                                onChange={(e) => setDestForm((prev) => ({ ...prev, newImageUrl: e.target.value }))}
                                placeholder="https://example.com/image.jpg"
                                className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all text-sm"
                              />
                              <button type="button" onClick={handleDestImageUrlAdd}
                                className="px-4 py-2.5 bg-emerald-100 text-emerald-700 rounded-xl font-medium hover:bg-emerald-200 transition-all">
                                Add
                              </button>
                            </div>
                          </div>

                          {/* Image Preview Grid */}
                          {destForm.images.length > 0 && (
                            <div>
                              <p className="text-sm font-semibold text-gray-700 mb-3">{destForm.images.length} image(s) added</p>
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                {destForm.images.map((img, index) => (
                                  <div key={index} className="relative group rounded-xl overflow-hidden bg-gray-100">
                                    <img src={img.url} alt={`Image ${index + 1}`}
                                      className="w-full h-28 object-cover"
                                      onError={(e) => { e.target.src = "https://via.placeholder.com/200x150?text=Error"; }} />
                                    <button type="button" onClick={() => removeDestImage(index)}
                                      className="absolute top-1 right-1 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all">
                                      <FaTrash size={12} />
                                    </button>
                                    <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-2 py-1">
                                      <input type="text" value={img.caption}
                                        onChange={(e) => updateDestImageCaption(index, e.target.value)}
                                        placeholder="Caption"
                                        className="w-full text-xs text-white bg-transparent border-none outline-none placeholder-gray-300" />
                                    </div>
                                    {index === 0 && (
                                      <span className="absolute top-1 left-1 bg-emerald-500 text-white text-xs px-2 py-0.5 rounded-full">Cover</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Details Section */}
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                          <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <FaClock className="text-emerald-500" /> Additional Details
                          </h4>
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Opening Time</label>
                                <input type="text" value={destForm.openingTime} onChange={(e) => handleDestFormChange("openingTime", e.target.value)}
                                  placeholder="e.g. 6:00 AM"
                                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Closing Time</label>
                                <input type="text" value={destForm.closingTime} onChange={(e) => handleDestFormChange("closingTime", e.target.value)}
                                  placeholder="e.g. 6:00 PM"
                                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Entry Fees (INR)</label>
                              <div className="grid grid-cols-3 gap-3">
                                <div>
                                  <label className="block text-xs text-gray-500 mb-1">Indian</label>
                                  <input type="number" value={destForm.entryFeeIndian} onChange={(e) => handleDestFormChange("entryFeeIndian", e.target.value)}
                                    placeholder="₹0"
                                    className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs text-gray-500 mb-1">Foreigner</label>
                                  <input type="number" value={destForm.entryFeeForeigner} onChange={(e) => handleDestFormChange("entryFeeForeigner", e.target.value)}
                                    placeholder="₹0"
                                    className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs text-gray-500 mb-1">Camera</label>
                                  <input type="number" value={destForm.entryFeeCamera} onChange={(e) => handleDestFormChange("entryFeeCamera", e.target.value)}
                                    placeholder="₹0"
                                    className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                                  />
                                </div>
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Activities</label>
                              <input type="text" value={destForm.activities} onChange={(e) => handleDestFormChange("activities", e.target.value)}
                                placeholder="e.g. Trekking, Camping, Bird Watching (comma-separated)"
                                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Facilities</label>
                              <input type="text" value={destForm.facilities} onChange={(e) => handleDestFormChange("facilities", e.target.value)}
                                placeholder="e.g. Parking, Restroom, Cafeteria (comma-separated)"
                                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-end gap-3 pt-2">
                          <button type="button" onClick={() => { setShowAddDest(false); resetDestForm(); }}
                            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all">
                            Cancel
                          </button>
                          <button type="submit" disabled={savingDest}
                            className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-semibold hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-500/25 disabled:opacity-50 transition-all">
                            {savingDest ? (
                              <><FaSpinner className="animate-spin" size={16} />{editingDestId ? " Saving…" : " Creating…"}</>
                            ) : editingDestId ? (
                              <><FaSave size={16} /> Save changes</>
                            ) : (
                              <><FaPlus size={16} /> Add destination</>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Right Column - Preview */}
                      <div className="lg:col-span-1">
                        <div className="sticky top-4">
                          <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <FaEye className="text-emerald-500" /> Preview
                          </h4>
                          <div className="bg-gray-50 rounded-2xl overflow-hidden border border-gray-200">
                            {/* Card Preview */}
                            <div className="bg-white rounded-xl overflow-hidden shadow-sm">
                              <div className="relative h-40 overflow-hidden">
                                {destForm.images.length > 0 ? (
                                  <img src={destForm.images[0].url} alt="Preview"
                                    className="w-full h-full object-cover"
                                    onError={(e) => { e.target.src = "https://via.placeholder.com/400x200?text=No+Image"; }} />
                                ) : (
                                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                                    <FaImage className="text-4xl text-gray-400" />
                                  </div>
                                )}
                                <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded-full text-xs font-medium text-emerald-600">
                                  {destForm.category}
                                </div>
                                {destForm.images.length > 1 && (
                                  <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                                    +{destForm.images.length - 1} more
                                  </div>
                                )}
                              </div>
                              <div className="p-4">
                                <h5 className="font-bold text-gray-900 mb-1">
                                  {destForm.name || "Destination Name"}
                                </h5>
                                <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                                  {destForm.description || "Description will appear here..."}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                                  <FaMapMarkerAlt className="text-emerald-500" />
                                  {destForm.district || "District"}
                                </div>
                                {destForm.activities && (
                                  <div className="flex flex-wrap gap-1 mb-3">
                                    {destForm.activities.split(",").filter(Boolean).slice(0, 3).map((act, i) => (
                                      <span key={i} className="text-xs bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full">
                                        {act.trim()}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="p-4">
                              <p className="text-xs text-gray-500">This is how the destination will appear on the public Destinations page.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  {/* Page Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900">Destinations Management</h3>
                      <p className="text-gray-500">{destinations.length} destinations · {destinations.filter(d => d.isActive).length} active</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => { resetDestForm(); setShowAddDest(true); }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-semibold hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-500/25 transition-all">
                        <FaPlus size={14} />
                        Add destination
                      </button>
                    </div>
                  </div>
                </>
              )}

              {!showAddDest && !viewingDest && featuredForHome.length > 0 && (
                <FeaturedHomeSequence
                  destinations={featuredForHome}
                  onCommit={commitFeaturedHomeOrder}
                  disabled={savingFeaturedOrder || loading}
                />
              )}

              {/* ===== Destination Detail Full Page ===== */}
              {viewingDest && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                  {/* Hero Header */}
                  <div className="relative h-64 md:h-80 bg-gradient-to-br from-emerald-500 to-teal-700">
                    {viewingDest.images?.length > 0 ? (
                      <div className="absolute inset-0">
                        <img src={viewingDest.images[0].url} alt={viewingDest.name}
                          className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                      </div>
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 to-teal-800" />
                    )}
                    <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8">
                      <button onClick={() => setViewingDest(null)}
                        className="absolute top-4 left-4 p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all backdrop-blur-sm"
                        type="button"
                        title="Back to list">
                        <FaArrowLeft />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const d = viewingDest;
                          setViewingDest(null);
                          openEditDestination(d);
                        }}
                        className="absolute top-4 right-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-semibold transition-all backdrop-blur-sm"
                        title="Edit this destination"
                      >
                        <FaEdit size={14} />
                        Edit
                      </button>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="px-3 py-1 bg-white/20 backdrop-blur-sm text-white text-sm font-medium rounded-full">
                          {viewingDest.category || "Destination"}
                        </span>
                        <span className={`px-3 py-1 backdrop-blur-sm text-sm font-medium rounded-full ${
                          viewingDest.isActive !== false ? "bg-emerald-500/80 text-white" : "bg-gray-500/80 text-white"
                        }`}>
                          {viewingDest.isActive !== false ? "Active" : "Inactive"}
                        </span>
                        {viewingDest.isFeaturedOnHome && (
                          <span className="px-3 py-1 bg-amber-500/80 backdrop-blur-sm text-white text-sm font-medium rounded-full">
                            Featured
                          </span>
                        )}
                      </div>
                      <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{viewingDest.name}</h1>
                      <div className="flex items-center gap-4 text-white/90">
                        {viewingDest.location?.district && (
                          <span className="flex items-center gap-1">
                            <FaMapMarkerAlt size={14} />
                            {viewingDest.location.district}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <FaStar size={14} className="text-amber-400" />
                          {viewingDest.rating?.average?.toFixed(1) || "0.0"} ({viewingDest.rating?.count || 0} reviews)
                        </span>
                        <span className="flex items-center gap-1">
                          <FaEye size={14} />
                          {viewingDest.viewCount?.toLocaleString() || 0} visits
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6 md:p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      {/* Left Column */}
                      <div className="lg:col-span-2 space-y-6">
                        {/* Image Gallery */}
                        {viewingDest.images?.length > 1 && (
                          <div>
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                              <FaImage className="text-emerald-500" /> Gallery ({viewingDest.images.length} images)
                            </h3>
                            <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                              {viewingDest.images.map((img, i) => (
                                <div key={i} className="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
                                  <img src={img.url} alt={img.caption || `Image ${i + 1}`}
                                    className="w-full h-full object-cover"
                                    onError={(e) => { e.target.src = "https://via.placeholder.com/200x150?text=No+Image"; }} />
                                  {i === 0 && (
                                    <span className="absolute top-1 left-1 bg-emerald-500 text-white text-xs px-2 py-0.5 rounded-full">Cover</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Description */}
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                          <h3 className="font-bold text-gray-900 mb-3">About</h3>
                          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {viewingDest.description || "No description provided."}
                          </p>
                        </div>

                        {viewingDest.location?.coordinates?.latitude != null &&
                          viewingDest.location?.coordinates?.longitude != null && (
                            <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                              <DestinationMapView
                                latitude={viewingDest.location.coordinates.latitude}
                                longitude={viewingDest.location.coordinates.longitude}
                                title="Public map location"
                              />
                            </div>
                          )}

                        {/* Details Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Timings */}
                          {(viewingDest.timings?.opening || viewingDest.timings?.closing) && (
                            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                                <FaClock className="text-emerald-500" /> Timings
                              </h4>
                              <p className="text-gray-700">
                                {viewingDest.timings.opening || "—"} - {viewingDest.timings.closing || "—"}
                              </p>
                            </div>
                          )}

                          {/* Entry Fees */}
                          {(viewingDest.entryFee?.indian || viewingDest.entryFee?.foreigner || viewingDest.entryFee?.camera) && (
                            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                              <h4 className="font-semibold text-gray-900 mb-2">Entry Fees</h4>
                              <div className="space-y-1 text-sm">
                                {viewingDest.entryFee.indian != null && (
                                  <p className="text-gray-700">Indian: <span className="font-medium">₹{viewingDest.entryFee.indian}</span></p>
                                )}
                                {viewingDest.entryFee.foreigner != null && (
                                  <p className="text-gray-700">Foreigner: <span className="font-medium">₹{viewingDest.entryFee.foreigner}</span></p>
                                )}
                                {viewingDest.entryFee.camera != null && (
                                  <p className="text-gray-700">Camera: <span className="font-medium">₹{viewingDest.entryFee.camera}</span></p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Activities */}
                        {viewingDest.activities?.length > 0 && (
                          <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                            <h4 className="font-semibold text-gray-900 mb-3">Activities</h4>
                            <div className="flex flex-wrap gap-2">
                              {viewingDest.activities.map((act, i) => (
                                <span key={i} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-sm font-medium rounded-full">
                                  {act}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Facilities */}
                        {viewingDest.facilities?.length > 0 && (
                          <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                            <h4 className="font-semibold text-gray-900 mb-3">Facilities</h4>
                            <div className="flex flex-wrap gap-2">
                              {viewingDest.facilities.map((fac, i) => (
                                <span key={i} className="px-3 py-1.5 bg-gray-100 text-gray-700 text-sm font-medium rounded-full">
                                  {fac}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right Column - Quick Info */}
                      <div className="lg:col-span-1">
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 sticky top-4">
                          <h3 className="font-bold text-gray-900 mb-4">Quick Info</h3>
                          <div className="space-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-gray-100">
                              <span className="text-gray-600">Status</span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                viewingDest.isActive !== false ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-600"
                              }`}>
                                {viewingDest.isActive !== false ? "Active" : "Inactive"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-100">
                              <span className="text-gray-600">Featured</span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                viewingDest.isFeaturedOnHome ? "bg-amber-100 text-amber-700" : "bg-gray-200 text-gray-600"
                              }`}>
                                {viewingDest.isFeaturedOnHome ? "Yes" : "No"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-100">
                              <span className="text-gray-600">Featured Order</span>
                              <span className="font-medium">{viewingDest.featuredOrder ?? 0}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-100">
                              <span className="text-gray-600">Total Visits</span>
                              <span className="font-medium">{viewingDest.viewCount?.toLocaleString() || 0}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-100">
                              <span className="text-gray-600">Rating</span>
                              <span className="font-medium">{viewingDest.rating?.average?.toFixed(1) || "0.0"} / 5</span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                              <span className="text-gray-600">Reviews</span>
                              <span className="font-medium">{viewingDest.rating?.count || 0}</span>
                            </div>
                          </div>

                          <div className="mt-6 pt-4 border-t border-gray-200">
                            <p className="text-xs text-gray-500 mb-3">Quick Actions</p>
                            <div className="space-y-2">
                              <button onClick={() => {
                                patchDestination(viewingDest._id, { isFeaturedOnHome: !viewingDest.isFeaturedOnHome });
                                setViewingDest({ ...viewingDest, isFeaturedOnHome: !viewingDest.isFeaturedOnHome });
                              }}
                                className="w-full px-4 py-2 bg-amber-50 text-amber-700 rounded-xl font-medium text-sm hover:bg-amber-100 transition-all">
                                {viewingDest.isFeaturedOnHome ? "Remove from Featured" : "Add to Featured"}
                              </button>
                              <button onClick={() => {
                                patchDestination(viewingDest._id, { isActive: !viewingDest.isActive });
                                setViewingDest({ ...viewingDest, isActive: !viewingDest.isActive });
                              }}
                                className={`w-full px-4 py-2 rounded-xl font-medium text-sm transition-all ${
                                  viewingDest.isActive !== false
                                    ? "bg-red-50 text-red-700 hover:bg-red-100"
                                    : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}>
                                {viewingDest.isActive !== false ? "Deactivate" : "Activate"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Hero Settings - Only show when not in add mode and not viewing details */}
              {!showAddDest && !viewingDest && (
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center"><FaGlobe className="text-orange-500" /></div>
                  <div>
                    <h3 className="font-bold text-gray-900">Hero Settings</h3>
                    <p className="text-sm text-gray-500">Public Destinations page hero section</p>
                  </div>
                </div>

                {exploreError && (
                  <div className="mb-4 flex items-center gap-3 px-5 py-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                    <FaExclamationTriangle /><span className="text-sm font-medium">{exploreError}</span>
                  </div>
                )}
                {exploreMsg && (
                  <div className="mb-4 flex items-center gap-3 px-5 py-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700">
                    <FaCheckCircle /><span className="text-sm font-medium">{exploreMsg}</span>
                  </div>
                )}

                <form onSubmit={saveHero} className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Hero Title</label>
                      <input type="text" value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Background Image URL</label>
                      <input type="url" value={heroImageUrl} onChange={(e) => setHeroImageUrl(e.target.value)} placeholder="https://..."
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Hero Subtitle</label>
                      <textarea value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} rows={2}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm resize-none"
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={savingHero}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-orange-700 shadow-lg shadow-orange-500/25 disabled:opacity-50 transition-all">
                    <FaSave size={14} />
                    {savingHero ? "Saving..." : "Save Hero Settings"}
                  </button>
                </form>
                </div>
              )}

              {/* Destinations Table - Only show when not in add mode and not viewing details */}
              {!showAddDest && !viewingDest && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900">All Destinations</h3>
                    <p className="text-sm text-gray-500">{destinations.filter(d => d.isActive).length} active · {destinations.filter(d => !d.isActive).length} inactive</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Category</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Visits</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Featured</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Active</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {loading ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center">
                            <FaSpinner className="animate-spin mx-auto text-orange-500 text-2xl" />
                          </td>
                        </tr>
                      ) : destinations.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-16 text-center text-gray-400">
                            <div className="flex flex-col items-center gap-2">
                              <FaMapMarkedAlt size={32} className="opacity-30" />
                              <p className="text-sm">No destinations yet — click "Add Destination" to create one</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        destinations.map((row) => (
                          <tr key={row._id} className={`hover:bg-gray-50/50 transition-colors ${!row.isActive ? "opacity-50" : ""}`}>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                {row.images?.[0]?.url ? (
                                  <img src={row.images[0].url} alt={row.name}
                                    className="w-10 h-10 rounded-lg object-cover border border-gray-100"
                                    onError={(e) => { e.target.style.display = "none"; }}
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                                    <FaMapMarkedAlt className="text-emerald-500" size={14} />
                                  </div>
                                )}
                                <div>
                                  <span className="font-semibold text-gray-900">{row.name}</span>
                                  {row.location?.district && (
                                    <span className="ml-2 text-xs text-gray-400">· {row.location.district}</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2.5 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-full">{row.category || "—"}</span>
                            </td>
                            <td className="px-6 py-4 text-center"><span className="text-sm text-gray-600">{row.viewCount?.toLocaleString() || 0}</span></td>
                            <td className="px-6 py-4 text-center">
                              <button onClick={() => patchDestination(row._id, { isFeaturedOnHome: !row.isFeaturedOnHome })}
                                className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-all ${row.isFeaturedOnHome ? "bg-emerald-100 text-emerald-600" : "bg-gray-100 text-gray-400 hover:bg-gray-200"}`}
                                title={row.isFeaturedOnHome ? "Remove from featured" : "Feature on home"}>
                                {row.isFeaturedOnHome ? <FaCheckCircle size={14} /> : <FaTimesCircle size={14} />}
                              </button>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <button onClick={() => patchDestination(row._id, { isActive: !row.isActive })}
                                className={`relative inline-flex items-center justify-center w-12 h-6 rounded-full transition-all ${row.isActive !== false ? "bg-emerald-500" : "bg-gray-300"}`}
                                title={row.isActive !== false ? "Deactivate" : "Activate"}>
                                <span className={`absolute w-5 h-5 bg-white rounded-full shadow transition-all ${row.isActive !== false ? "left-6" : "left-0.5"}`} />
                              </button>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button onClick={() => openEditDestination(row)}
                                  className="p-2 rounded-lg text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 transition-all"
                                  title="Edit destination">
                                  <FaEdit size={13} />
                                </button>
                                <button onClick={() => setViewingDest(row)}
                                  className="p-2 rounded-lg text-blue-500 hover:text-blue-700 hover:bg-blue-50 transition-all"
                                  title="View details">
                                  <FaEye size={13} />
                                </button>
                                <button onClick={() => deleteDestination(row._id, row.name)}
                                  className="p-2 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-all"
                                  title="Deactivate destination">
                                  <FaTrash size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              )}
            </div>
          )}

          {/* ============ MARKETPLACE TAB ============ */}
          {activeTab === "marketplace" && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <StatCard onClick={() => { setOrderStatusFilter("all"); setActiveTab("marketplace"); }} label="Total Revenue" value={`₹${(stats?.totalRevenue || 0).toLocaleString()}`} growth={stats?.revenueGrowth} icon={FaWallet} gradient="from-emerald-500 to-teal-600" bg="bg-emerald-50" />
                <StatCard onClick={() => { setOrderStatusFilter("all"); setActiveTab("marketplace"); }} label="Total Orders" value={(stats?.totalOrders || 0).toLocaleString()} growth={stats?.revenueGrowth} icon={FaShoppingBag} gradient="from-blue-500 to-indigo-600" bg="bg-blue-50" />
                <StatCard onClick={() => { setOrderStatusFilter("pending"); setActiveTab("marketplace"); }} label="Pending Orders" value={stats?.pendingOrders || 0} icon={FaClock} gradient="from-amber-500 to-orange-600" bg="bg-amber-50" />
              </div>

              {/* Orders Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900">All Orders</h3>
                    <p className="text-sm text-gray-500">{orders.filter((o) => orderStatusFilter === "all" || o.status === orderStatusFilter).length} orders{orderStatusFilter !== "all" ? ` (${orderStatusFilter})` : ""} {orderStatusFilter !== "all" && <button type="button" className="text-orange-600 underline ml-1" onClick={() => setOrderStatusFilter("all")}>Show all</button>}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Filter:</span>
                    {["All", "pending", "processing", "delivered", "cancelled"].map((s) => (
                      <span key={s} className="text-xs text-gray-500 capitalize">{s}</span>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">Order #</th>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">Customer</th>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">Items</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase">Amount</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase">Status</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase">Payment</th>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-16 text-center text-gray-400">
                            <div className="flex flex-col items-center gap-2">
                              <FaShoppingBag size={32} className="opacity-30" />
                              <p className="text-sm">No orders found</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        orders.filter((o) => orderStatusFilter === "all" || o.status === orderStatusFilter).map((order) => (
                          <tr key={order._id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-6 py-4"><span className="font-mono text-sm font-semibold text-gray-900">{order.orderNumber}</span></td>
                            <td className="px-6 py-4">
                              <div>
                                <p className="font-semibold text-gray-900 text-sm">{order.customerName || "N/A"}</p>
                                <p className="text-xs text-gray-500">{order.customerEmail}</p>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="max-w-xs">
                                {(order.items || []).slice(0, 2).map((item, i) => (
                                  <p key={i} className="text-xs text-gray-600 truncate">{item.quantity}× {item.productName}</p>
                                ))}
                                {(order.items || []).length > 2 && (
                                  <p className="text-xs text-gray-400">+{order.items.length - 2} more</p>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center"><span className="font-bold text-gray-900">₹{order.totalAmount?.toLocaleString()}</span></td>
                            <td className="px-6 py-4 text-center"><StatusBadge status={order.status} /></td>
                            <td className="px-6 py-4 text-center"><StatusBadge status={order.paymentStatus} /></td>
                            <td className="px-6 py-4 text-left"><span className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</span></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============ USERS TAB ============ */}
          {activeTab === "users" && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
                <StatCard onClick={() => { setUserRoleFilter("all"); setActiveTab("users"); }} label="Total Users" value={(stats?.totalUsers || 0).toLocaleString()} icon={FaUsers} gradient="from-blue-500 to-indigo-600" bg="bg-blue-50" />
                <StatCard onClick={() => { setUserRoleFilter("vendor"); setActiveTab("users"); }} label="Vendors" value={stats?.vendorCount || 0} icon={FaShoppingBag} gradient="from-purple-500 to-pink-600" bg="bg-purple-50" />
                <StatCard onClick={() => { setUserRoleFilter("tourist"); setActiveTab("users"); }} label="Tourists" value={stats?.touristCount || 0} icon={FaMap} gradient="from-emerald-500 to-teal-600" bg="bg-emerald-50" />
                <StatCard onClick={() => { setUserRoleFilter("admin"); setActiveTab("users"); }} label="Admins" value={users.filter((u) => u.role === "admin").length} icon={FaUser} gradient="from-red-500 to-rose-600" bg="bg-red-50" />
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900">All Users</h3>
                  <p className="text-sm text-gray-500">{users.filter((u) => userRoleFilter === "all" || u.role === userRoleFilter).length} registered users{userRoleFilter !== "all" ? ` (${userRoleFilter})` : ""} {userRoleFilter !== "all" && <button type="button" className="text-orange-600 underline ml-1" onClick={() => setUserRoleFilter("all")}>Show all</button>}</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">User</th>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">Email</th>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">Phone</th>
                        <th className="text-center px-6 py-4 text-xs font-bold text-gray-500 uppercase">Role</th>
                        <th className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase">Joined</th>
                        <th className="text-right px-6 py-4 text-xs font-bold text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-16 text-center text-gray-400">
                            <div className="flex flex-col items-center gap-2">
                              <FaUsers size={32} className="opacity-30" />
                              <p className="text-sm">No users found</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        users.filter((u) => userRoleFilter === "all" || u.role === userRoleFilter).map((user) => (
                          <tr key={user._id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-sm shadow">
                                  {(user.name || "U")[0].toUpperCase()}
                                </div>
                                <span className="font-semibold text-gray-900">{user.name || "N/A"}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4"><span className="text-sm text-gray-600">{user.email}</span></td>
                            <td className="px-6 py-4"><span className="text-sm text-gray-600">{user.phone || "—"}</span></td>
                            <td className="px-6 py-4 text-center"><UserRoleBadge role={user.role} /></td>
                            <td className="px-6 py-4"><span className="text-xs text-gray-500">{new Date(user.createdAt).toLocaleDateString()}</span></td>
                            <td className="px-6 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => openUserEditor(user)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200"
                              >
                                <FaEdit size={12} />
                                Edit
                              </button>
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

          {/* ============ ANALYTICS TAB ============ */}
          {activeTab === "analytics" && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Order Volume Trends</h3>
                    <p className="text-sm text-gray-500">Monthly order count (last 8 months)</p>
                  </div>
                </div>
                {monthlyData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                    <FaChartBar size={40} className="mb-3 opacity-30" />
                    <p>No order data available</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {monthlyData.map((d, i) => (
                      <div key={i} className="flex items-center gap-4">
                        <span className="w-12 text-sm font-semibold text-gray-500">{d.month}</span>
                        <div className="flex-1 h-12 bg-gray-50 rounded-lg overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 rounded-lg flex items-center px-3"
                            style={{ width: `${Math.max((d.orders / maxOrders) * 100, d.orders > 0 ? 5 : 0)}%` }}>
                            {d.orders > 0 && <span className="text-white text-xs font-bold">{d.orders} orders · ₹{d.revenue?.toLocaleString()}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center">
                  <p className="text-4xl font-bold text-gray-900">{avgRatingDisplay(stats)}</p>
                  <div className="flex items-center justify-center gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <FaStar
                        key={i}
                        size={16}
                        className={
                          i <= Math.round(Number(stats?.averageRating) || 0)
                            ? "text-amber-400"
                            : "text-gray-300"
                        }
                      />
                    ))}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    From {stats?.marketplaceReviewCount ?? 0} marketplace + {stats?.feedbackRatingCount ?? 0}{" "}
                    feedback ratings
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center">
                  <p className="text-4xl font-bold text-gray-900">{feedback.length}</p>
                  <p className="text-sm text-gray-500 mt-3">Total Feedback</p>
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center">
                  <p className="text-4xl font-bold text-emerald-600">₹{((stats?.totalRevenue || 0)).toLocaleString()}</p>
                  <p className="text-sm text-gray-500 mt-3">Total Revenue</p>
                </div>
              </div>
            </div>
          )}

          {/* ============ FEEDBACK TAB ============ */}
          {activeTab === "feedback" && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Contact form (public website)</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Messages sent from the <span className="font-medium text-gray-700">Contact</span> page appear here for your team to respond.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <StatCard onClick={() => { setFeedbackFilter("contact"); document.getElementById("contact-submissions")?.scrollIntoView({ behavior: "smooth" }); }} label="Contact messages" value={contactMessages.length} icon={FaEnvelope} gradient="from-blue-500 to-indigo-600" bg="bg-blue-50" />
                <StatCard onClick={() => setFeedbackFilter("all")} label="Platform feedback" value={feedback.length} icon={FaComments} gradient="from-purple-500 to-pink-600" bg="bg-purple-50" />
                <StatCard onClick={() => setFeedbackFilter("negative")} label="Negative feedback" value={feedback.filter((f) => f.sentimentLabel === "negative").length} icon={FaExclamationTriangle} gradient="from-red-500 to-rose-600" bg="bg-red-50" />
              </div>

              <div>
                <h3 id="contact-submissions" className="text-base font-bold text-gray-900 mb-3">Contact form submissions</h3>
                <div className="space-y-4">
                  {contactMessages.length === 0 ? (
                    <div className="bg-white rounded-2xl p-10 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                      No contact form messages yet. They will appear when visitors submit the form on the Contact page.
                    </div>
                  ) : (
                    contactMessages.map((cm) => (
                      <div key={cm._id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                              {(cm.name || "?")[0].toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-semibold text-gray-900 truncate">{cm.name}</h4>
                              <p className="text-xs text-gray-500">
                                {CONTACT_SUBJECT_LABELS[cm.subject] || cm.subject || "Inquiry"}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-sky-50 text-sky-800">
                            Contact form
                          </span>
                        </div>
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{cm.message}</p>
                        <div className="mt-4 pt-3 border-t border-gray-100">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Reply to</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                            <a href={`mailto:${cm.email}`} className="inline-flex items-center gap-1.5 text-orange-600 font-medium hover:underline">
                              <FaEnvelope size={12} />
                              {cm.email}
                            </a>
                            {cm.phone && (
                              <a href={`tel:${String(cm.phone).replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 text-gray-800 hover:text-orange-600">
                                <FaPhone size={12} className="text-gray-500" />
                                {cm.phone}
                              </a>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-gray-400 mt-3">
                          {cm.createdAt ? `${new Date(cm.createdAt).toLocaleDateString()} ${new Date(cm.createdAt).toLocaleTimeString()}` : ""}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-gray-900 mb-3">Platform feedback & ratings</h3>
                <div className="space-y-4">
                {feedback.length === 0 ? (
                  <div className="bg-white rounded-2xl p-10 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                    No platform feedback entries yet.
                  </div>
                ) : (
                  feedback.filter((fb) => feedbackFilter === "all" || feedbackFilter === "contact" || fb.sentimentLabel === feedbackFilter).map((fb) => (
                    <div key={fb._id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-sm">
                              {(fb.userName || "A")[0].toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">{fb.userName || "Anonymous"}</h4>
                              <p className="text-xs text-gray-500">{fb.destinationId?.name || fb.type || "General"}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className="flex items-center gap-0.5">
                            {[...Array(5)].map((_, j) => (
                              <FaStar key={j} size={13} className={j < (fb.rating || 0) ? "text-amber-400" : "text-gray-300"} />
                            ))}
                          </div>
                          <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${
                            fb.sentimentLabel === "positive" ? "bg-emerald-50 text-emerald-700" :
                            fb.sentimentLabel === "negative" ? "bg-red-50 text-red-700" :
                            "bg-gray-100 text-gray-700"
                          }`}>{fb.sentimentLabel || "Neutral"}</span>
                        </div>
                      </div>
                      {fb.title && <h5 className="font-semibold text-gray-800 mb-1">{fb.title}</h5>}
                      <p className="text-gray-700 leading-relaxed">{fb.comment}</p>
                      <div className="mt-4 pt-3 border-t border-gray-100">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Submitter contact</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-700">
                          {(fb.userEmail || fb.userId?.email) && (
                            <a
                              href={`mailto:${fb.userEmail || fb.userId?.email}`}
                              className="inline-flex items-center gap-1.5 text-orange-600 font-medium hover:underline"
                            >
                              <FaEnvelope size={12} />
                              {fb.userEmail || fb.userId?.email}
                            </a>
                          )}
                          {fb.userId?.phone && (
                            <span className="inline-flex items-center gap-1.5 text-gray-800">
                              <FaPhone size={12} className="text-gray-500" />
                              <a href={`tel:${String(fb.userId.phone).replace(/\s/g, "")}`} className="hover:text-orange-600">
                                {fb.userId.phone}
                              </a>
                            </span>
                          )}
                          {fb.userId?.name && (
                            <span className="text-xs text-gray-500 self-center">
                              Linked account: <span className="font-medium text-gray-700">{fb.userId.name}</span>
                            </span>
                          )}
                          {!fb.userEmail && !fb.userId?.email && !fb.userId?.phone && (
                            <span className="text-xs text-gray-400">No email or phone on file for this entry.</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100">
                        <span className="text-xs text-gray-400">{new Date(fb.createdAt).toLocaleDateString()} {new Date(fb.createdAt).toLocaleTimeString()}</span>
                        {fb.helpfulCount > 0 && <span className="text-xs text-gray-400">{fb.helpfulCount} found this helpful</span>}
                      </div>
                    </div>
                  ))
                )}
                </div>
              </div>
            </div>
          )}

          {/* ============ SETTINGS TAB ============ */}
          {activeTab === "settings" && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center"><FaGlobe className="text-orange-500" /></div>
                  <div>
                    <h3 className="font-bold text-gray-900">Site Settings</h3>
                    <p className="text-sm text-gray-500">Configure your public site</p>
                  </div>
                </div>

                {exploreError && (
                  <div className="mb-4 flex items-center gap-3 px-5 py-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                    <FaExclamationTriangle /><span className="text-sm font-medium">{exploreError}</span>
                  </div>
                )}
                {exploreMsg && (
                  <div className="mb-4 flex items-center gap-3 px-5 py-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700">
                    <FaCheckCircle /><span className="text-sm font-medium">{exploreMsg}</span>
                  </div>
                )}

                <form onSubmit={saveHero} className="space-y-5 max-w-2xl">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Destinations Hero Title</label>
                    <input type="text" value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Destinations Hero Subtitle</label>
                    <textarea value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} rows={2}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Hero Background Image URL</label>
                    <input type="url" value={heroImageUrl} onChange={(e) => setHeroImageUrl(e.target.value)} placeholder="https://..."
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm"
                    />
                  </div>
                  <button type="submit" disabled={savingHero}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-orange-700 shadow-lg shadow-orange-500/25 disabled:opacity-50 transition-all">
                    <FaSave size={14} />
                    {savingHero ? "Saving..." : "Save Settings"}
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-bold text-gray-900 mb-1">Platform Statistics</h3>
                <p className="text-sm text-gray-500 mb-6">Live data from database</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Total Destinations", value: stats?.totalDestinations },
                    { label: "Active Destinations", value: stats?.activeDestinations },
                    { label: "Total Users", value: stats?.totalUsers },
                    { label: "Total Orders", value: stats?.totalOrders },
                    { label: "Vendors", value: stats?.vendorCount },
                    { label: "Tourists", value: stats?.touristCount },
                    { label: "Total Revenue", value: `₹${(stats?.totalRevenue || 0).toLocaleString()}` },
                    { label: "Avg. Rating", value: avgRatingDisplay(stats) },
                  ].map((s, i) => (
                    <div key={i} className="p-4 bg-gray-50 rounded-xl text-center">
                      <p className="text-xl font-bold text-gray-900">{loading ? "—" : s.value}</p>
                      <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
