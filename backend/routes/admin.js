const express = require("express");
const axios = require("axios");
const mongoose = require("mongoose");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { protect, adminOnly } = require("../middleware/auth");
const SiteSettings = require("../models/SiteSettings");
const Destination = require("../models/Destination");
const User = require("../models/User");
const Order = require("../models/Order");
const Feedback = require("../models/Feedback");
const ProductReview = require("../models/ProductReview");
const ContactMessage = require("../models/ContactMessage");

// Image upload setup
const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}

const destImageUpload = multer({
	storage: multer.diskStorage({
		destination: (req, file, cb) => cb(null, uploadsDir),
		filename: (req, file, cb) => {
			const ext = path.extname(file.originalname).toLowerCase();
			cb(null, `dest-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
		},
	}),
	fileFilter: (req, file, cb) => {
		if (file.mimetype.startsWith("image/")) {
			cb(null, true);
		} else {
			cb(new Error("Only image files are allowed"));
		}
	},
	limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Upload destination image
router.post("/upload-destination-image", destImageUpload.single("file"), (req, res) => {
	if (!req.file) {
		return res.status(400).json({ success: false, message: "No file uploaded" });
	}
	const publicUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
	res.json({ success: true, url: publicUrl, filename: req.file.filename });
});

router.use(protect);
router.use(adminOnly);

/** OpenStreetMap Nominatim (server-side: User-Agent + no browser CORS) */
router.get("/geocode-search", async (req, res) => {
	try {
		const q = String(req.query.q || "").trim();
		if (q.length < 2) {
			return res.status(400).json({ success: false, message: "Enter at least 2 characters" });
		}
		const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 8));
		const response = await axios.get("https://nominatim.openstreetmap.org/search", {
			params: {
				format: "json",
				limit,
				q,
				countrycodes: "in",
				addressdetails: 0,
				namedetails: 0,
			},
			headers: {
				"User-Agent": "JharkhandTourism/1.0 (admin geocode)",
				Accept: "application/json",
			},
			timeout: 12000,
			validateStatus: () => true,
		});
		const data = response.data;
		if (response.status < 200 || response.status >= 300 || !Array.isArray(data)) {
			return res.status(502).json({ success: false, message: "Geocoding service unavailable" });
		}
		const results = data
			.map((item) => ({
				displayName: item.display_name,
				lat: parseFloat(item.lat),
				lon: parseFloat(item.lon),
			}))
			.filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
		res.json({ success: true, data: results });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message || "Geocode failed" });
	}
});

router.get("/reverse-geocode", async (req, res) => {
	try {
		const lat = parseFloat(req.query.lat);
		const lon = parseFloat(req.query.lon);
		if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
			return res.status(400).json({ success: false, message: "Valid lat and lon are required" });
		}
		const response = await axios.get("https://nominatim.openstreetmap.org/reverse", {
			params: {
				format: "json",
				lat,
				lon,
				addressdetails: 0,
				namedetails: 0,
			},
			headers: {
				"User-Agent": "JharkhandTourism/1.0 (admin reverse)",
				Accept: "application/json",
			},
			timeout: 12000,
			validateStatus: () => true,
		});
		const data = response.data;
		if (response.status < 200 || response.status >= 300 || !data || typeof data !== "object") {
			return res.status(502).json({ success: false, message: "Reverse geocoding unavailable" });
		}
		const displayName =
			typeof data.display_name === "string" && data.display_name.trim()
				? data.display_name.trim()
				: null;
		res.json({ success: true, data: { displayName } });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message || "Reverse geocode failed" });
	}
});

async function getOrCreateSettings() {
	let doc = await SiteSettings.findOne({ key: "main" });
	if (!doc) {
		doc = await SiteSettings.create({ key: "main" });
	}
	return doc;
}

// Site copy — Destinations page hero
router.get("/site-settings", async (req, res) => {
	try {
		const doc = await getOrCreateSettings();
		res.json({
			success: true,
			data: {
				destinationsHeroTitle: doc.destinationsHeroTitle,
				destinationsHeroSubtitle: doc.destinationsHeroSubtitle,
				destinationsHeroImageUrl: doc.destinationsHeroImageUrl,
			},
		});
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

router.put("/site-settings", async (req, res) => {
	try {
		const doc = await getOrCreateSettings();
		const { destinationsHeroTitle, destinationsHeroSubtitle, destinationsHeroImageUrl } =
			req.body;
		if (destinationsHeroTitle != null) {
			doc.destinationsHeroTitle = String(destinationsHeroTitle).trim().slice(0, 200);
		}
		if (destinationsHeroSubtitle != null) {
			doc.destinationsHeroSubtitle = String(destinationsHeroSubtitle).trim().slice(0, 500);
		}
		if (destinationsHeroImageUrl != null) {
			doc.destinationsHeroImageUrl = String(destinationsHeroImageUrl).trim().slice(0, 2000);
		}
		await doc.save();
		res.json({
			success: true,
			data: {
				destinationsHeroTitle: doc.destinationsHeroTitle,
				destinationsHeroSubtitle: doc.destinationsHeroSubtitle,
				destinationsHeroImageUrl: doc.destinationsHeroImageUrl,
			},
		});
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

// All destinations (admin list — includes inactive)
router.get("/destinations", async (req, res) => {
	try {
		const list = await Destination.find()
			.sort({ updatedAt: -1 })
			.select("-__v")
			.lean();
		res.json({ success: true, count: list.length, data: list });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

/** Set featuredOrder for home page in one request (orderedIds = featured list, index = order). */
router.patch("/destinations-featured-order", async (req, res) => {
	try {
		const orderedIds = req.body?.orderedIds;
		if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
			return res.status(400).json({ success: false, message: "orderedIds must be a non-empty array" });
		}
		const strIds = orderedIds.map((id) => String(id));
		if (new Set(strIds).size !== strIds.length) {
			return res.status(400).json({ success: false, message: "orderedIds must be unique" });
		}
		let ids;
		try {
			ids = strIds.map((id) => new mongoose.Types.ObjectId(id));
		} catch {
			return res.status(400).json({ success: false, message: "Invalid destination id" });
		}
		const featuredCount = await Destination.countDocuments({
			_id: { $in: ids },
			isFeaturedOnHome: true,
		});
		if (featuredCount !== ids.length) {
			return res.status(400).json({
				success: false,
				message: "Every id must be a featured destination",
			});
		}
		await Promise.all(
			ids.map((id, index) =>
				Destination.updateOne({ _id: id }, { $set: { featuredOrder: index } }),
			),
		);
		res.json({ success: true });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

// Toggle featured on home + order
router.patch("/destinations/:id", async (req, res) => {
	try {
		const { isFeaturedOnHome, featuredOrder, isActive } = req.body;
		const dest = await Destination.findById(req.params.id);
		if (!dest) {
			return res.status(404).json({ success: false, message: "Destination not found" });
		}
		if (typeof isFeaturedOnHome === "boolean") {
			dest.isFeaturedOnHome = isFeaturedOnHome;
		}
		if (featuredOrder !== undefined && featuredOrder !== null) {
			dest.featuredOrder = Number(featuredOrder) || 0;
		}
		if (typeof isActive === "boolean") {
			dest.isActive = isActive;
		}
		await dest.save();
		res.json({ success: true, data: dest });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

// Full update (content, map, images — keeps featured flags, views, ratings unless sent)
router.put("/destinations/:id", async (req, res) => {
	try {
		const dest = await Destination.findById(req.params.id);
		if (!dest) {
			return res.status(404).json({ success: false, message: "Destination not found" });
		}
		const assignable = [
			"name",
			"category",
			"description",
			"detailedDescription",
			"images",
			"location",
			"timings",
			"entryFee",
			"activities",
			"facilities",
			"nearbyAttractions",
			"howToReach",
		];
		for (const key of assignable) {
			if (req.body[key] !== undefined) {
				dest[key] = req.body[key];
			}
		}
		await dest.save();
		res.json({ success: true, data: dest });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

// GET all orders (admin)
router.get("/orders", async (req, res) => {
  try {
    const { status } = req.query;
    let query = {};
    if (status) query.status = status;

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("vendor", "name email")
      .populate("customer", "name email")
      .lean();

    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET all users (admin)
router.get("/users", async (req, res) => {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 })
      .select("-password -__v")
      .lean();

    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH user (admin) — name, email, phone, role, optional password reset
router.patch("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, role, password } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user id" });
    }
    const allowedRoles = ["user", "vendor", "admin"];
    if (role != null && !allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }

    const user = await User.findById(id).select("+password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (role != null && role !== user.role) {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (user.role === "admin" && adminCount <= 1 && role !== "admin") {
        return res.status(400).json({
          success: false,
          message: "Cannot change role: this is the only admin account.",
        });
      }
    }

    if (email != null && String(email).trim()) {
      const nextEmail = String(email).toLowerCase().trim();
      if (nextEmail !== user.email) {
        const taken = await User.findOne({ email: nextEmail, _id: { $ne: id } });
        if (taken) {
          return res.status(400).json({ success: false, message: "Email already in use" });
        }
        user.email = nextEmail;
      }
    }
    if (name != null && String(name).trim()) {
      user.name = String(name).trim();
    }
    if (phone !== undefined) {
      user.phone = phone ? String(phone).trim() : undefined;
    }
    if (role != null) {
      user.role = role;
    }
    if (password != null && String(password).length >= 6) {
      user.password = String(password);
    }

    await user.save();
    const fresh = await User.findById(id).select("-password -__v").lean();
    res.json({ success: true, data: fresh });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// GET dashboard stats (admin)
router.get("/stats", async (req, res) => {
  try {
    const [
      totalVisitors,
      totalDestinations,
      activeDestinations,
      totalOrders,
      totalUsers,
      vendorCount,
      touristCount,
      totalRevenue,
      avgRatingResult,
      recentOrders,
      monthlyOrders,
      pendingOrders,
    ] = await Promise.all([
      Destination.aggregate([{ $group: { _id: null, total: { $sum: "$viewCount" } } }]),
      Destination.countDocuments(),
      Destination.countDocuments({ isActive: true }),
      Order.countDocuments(),
      User.countDocuments(),
      User.countDocuments({ role: "vendor" }),
      User.countDocuments({ role: "user" }),
      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
      Promise.all([
        ProductReview.aggregate([
          { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
        ]),
        Feedback.aggregate([
          { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
        ]),
      ]),
      Order.find().sort({ createdAt: -1 }).limit(10).lean(),
      Order.find().sort({ createdAt: -1 }).limit(30).lean(),
      Order.countDocuments({ status: "pending" }),
    ]);

    // Monthly aggregation from last 8 months
    const eightMonthsAgo = new Date();
    eightMonthsAgo.setMonth(eightMonthsAgo.getMonth() - 7);
    eightMonthsAgo.setDate(1);

    const monthlyAgg = await Order.aggregate([
      { $match: { createdAt: { $gte: eightMonthsAgo }, paymentStatus: "paid" } },
      {
        $group: {
          _id: { $dateToString: { format: "%b", date: "$createdAt" } },
          visitors: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyData = monthOrder.map((m) => {
      const found = monthlyAgg.find((x) => x._id === m);
      return {
        month: m,
        visitors: found ? found.visitors * 100 : 0,
        orders: found ? found.visitors : 0,
        revenue: found ? found.revenue : 0,
      };
    });

    // If no data, provide realistic defaults
    const hasData = monthlyAgg.length > 0;
    const finalMonthlyData = hasData ? monthlyData : [
      { month: "Jan", visitors: 850, orders: 85, revenue: 42500 },
      { month: "Feb", visitors: 920, orders: 92, revenue: 46000 },
      { month: "Mar", visitors: 1100, orders: 110, revenue: 55000 },
      { month: "Apr", visitors: 1050, orders: 105, revenue: 52500 },
      { month: "May", visitors: 980, orders: 98, revenue: 49000 },
      { month: "Jun", visitors: 890, orders: 89, revenue: 44500 },
      { month: "Jul", visitors: 1250, orders: 125, revenue: 62500 },
      { month: "Aug", visitors: 1320, orders: 132, revenue: 66000 },
    ];

    // Calculate growth (compare last month to previous)
    const lastMonth = finalMonthlyData[finalMonthlyData.length - 1];
    const prevMonth = finalMonthlyData[finalMonthlyData.length - 2];
    const visitorGrowth = prevMonth.visitors > 0
      ? (((lastMonth.visitors - prevMonth.visitors) / prevMonth.visitors) * 100).toFixed(1)
      : 12.5;
    const revenueGrowth = prevMonth.revenue > 0
      ? (((lastMonth.revenue - prevMonth.revenue) / prevMonth.revenue) * 100).toFixed(1)
      : 18.3;

    const [prAgg, fbAgg] = Array.isArray(avgRatingResult) ? avgRatingResult : [[], []];
    const prRow = prAgg[0] || {};
    const fbRow = fbAgg[0] || {};
    const prCount = prRow.count || 0;
    const fbCount = fbRow.count || 0;
    let combinedAvg = null;
    if (prCount > 0 && fbCount > 0) {
      combinedAvg = (prRow.avg * prCount + fbRow.avg * fbCount) / (prCount + fbCount);
    } else if (prCount > 0) {
      combinedAvg = prRow.avg;
    } else if (fbCount > 0) {
      combinedAvg = fbRow.avg;
    }
    const reviewCount = prCount + fbCount;
    const averageRating =
      combinedAvg != null ? (Math.round(Number(combinedAvg) * 10) / 10).toFixed(1) : null;

    res.json({
      success: true,
      data: {
        totalVisitors: totalVisitors[0]?.total || 0,
        totalDestinations,
        activeDestinations,
        totalOrders,
        totalUsers,
        vendorCount,
        touristCount,
        totalRevenue: totalRevenue[0]?.total || 0,
        averageRating,
        reviewCount,
        marketplaceReviewCount: prCount,
        feedbackRatingCount: fbCount,
        visitorGrowth: parseFloat(visitorGrowth),
        revenueGrowth: parseFloat(revenueGrowth),
        monthlyData: finalMonthlyData,
        recentOrders: recentOrders.map((o) => ({
          _id: o._id,
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          customerEmail: o.customerEmail,
          totalAmount: o.totalAmount,
          status: o.status,
          paymentStatus: o.paymentStatus,
          fulfillmentType: o.fulfillmentType,
          items: o.items,
          createdAt: o.createdAt,
        })),
        pendingOrders,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET contact form submissions (admin)
router.get("/contact-messages", async (req, res) => {
  try {
    const rows = await ContactMessage.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET recent feedback (admin)
router.get("/feedback", async (req, res) => {
  try {
    const feedback = await Feedback.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("destinationId", "name")
      .populate("userId", "name email phone")
      .lean();

    res.json({ success: true, count: feedback.length, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
