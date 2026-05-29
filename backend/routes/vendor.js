const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const router = express.Router();
const { protect, vendorOnly } = require("../middleware/auth");
const Product = require("../models/Product");
const Order = require("../models/Order");
const ProductReview = require("../models/ProductReview");
const VendorNotification = require("../models/VendorNotification");
const User = require("../models/User");

router.use(protect);
router.use(vendorOnly);

const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}

const listingImageUpload = multer({
	storage: multer.diskStorage({
		destination: (req, file, cb) => cb(null, uploadsDir),
		filename: (req, file, cb) => {
			const ext = path.extname(file.originalname || "").toLowerCase();
			const safe = [".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(ext) ? ext : ".jpg";
			cb(null, `listing-${req.user._id}-${Date.now()}${safe}`);
		},
	}),
	limits: { fileSize: 5 * 1024 * 1024 },
	fileFilter: (req, file, cb) => {
		if (file.mimetype && file.mimetype.startsWith("image/")) {
			cb(null, true);
		} else {
			cb(new Error("Only image files are allowed"));
		}
	},
});

router.post("/upload-listing-image", (req, res, next) => {
	listingImageUpload.single("file")(req, res, (err) => {
		if (err) {
			return res.status(400).json({
				success: false,
				message: err.message || "Upload failed",
			});
		}
		next();
	});
}, (req, res) => {
	if (!req.file) {
		return res.status(400).json({ success: false, message: "No file uploaded" });
	}
	const publicUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
	res.json({ success: true, url: publicUrl });
});

const ALLOWED_BUSINESS_CATEGORIES = [
	"Handicrafts",
	"Homestay",
	"Events",
	"Tours",
];

function normalizeBusinessCategories(vp) {
	const raw =
		vp.businessCategories && Array.isArray(vp.businessCategories) && vp.businessCategories.length > 0
			? vp.businessCategories
			: vp.businessCategory
				? [vp.businessCategory]
				: ["Handicrafts"];
	const filtered = [
		...new Set(
			raw
				.map((c) => String(c).trim())
				.filter((c) => ALLOWED_BUSINESS_CATEGORIES.includes(c)),
		),
	];
	return filtered.length ? filtered : ["Handicrafts"];
}

const DEFAULT_PRODUCT_IMAGE =
	"https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=400";

function mapProduct(p) {
	const img = p.images && p.images[0] ? p.images[0].url : "";
	let unitPrice = 0;
	if (p.type === "homestay") {
		unitPrice = p.pricePerNight ?? p.price ?? 0;
	} else if (p.type === "event") {
		unitPrice = p.price ?? 0;
	} else {
		unitPrice = p.price ?? 0;
	}

	let displayUnits = p.stock ?? 0;
	if (p.type === "homestay") {
		displayUnits = p.maxGuests ?? p.stock ?? 0;
	} else if (p.type === "event") {
		displayUnits = p.spotsAvailable ?? p.stock ?? 0;
	}

	let status = "inactive";
	if (p.type === "handicraft") {
		if (p.isActive && p.stock > 0) status = "active";
		else if (p.stock <= 0) status = "out_of_stock";
	} else if (p.isActive) {
		status = "active";
	}

	const categoryLabel =
		p.category ||
		(p.type === "homestay"
			? "Homestay"
			: p.type === "event"
				? "Event"
				: "Handicraft");

	return {
		id: p._id.toString(),
		name: p.name,
		category: categoryLabel,
		productType: p.type,
		vendorBusinessCategory: p.vendorBusinessCategory || "",
		price: unitPrice,
		stock: displayUnits,
		sold: p.salesCount || 0,
		status,
		image: img || DEFAULT_PRODUCT_IMAGE,
		rating: p.rating?.average != null ? Math.round(p.rating.average * 10) / 10 : 0,
		description: (p.description && String(p.description).trim()) || "",
		district: p.location?.district || "",
		eventDate: p.eventDate ? p.eventDate.toISOString() : null,
		eventEndDate: p.eventEndDate ? p.eventEndDate.toISOString() : null,
		amenities: Array.isArray(p.amenities) ? p.amenities : [],
		rooms: p.rooms != null ? p.rooms : null,
		maxGuests: p.maxGuests != null ? p.maxGuests : null,
		spotsAvailable: p.spotsAvailable != null ? p.spotsAvailable : null,
		pricePerNight: p.type === "homestay" ? (p.pricePerNight ?? p.price ?? 0) : null,
		ticketPrice: p.type === "event" ? (p.price ?? 0) : null,
		handicraftStock: p.type === "handicraft" ? (p.stock ?? 0) : null,
	};
}

function businessCategoryToProductType(category) {
	const c = (category || "").toLowerCase();
	if (c.includes("homestay")) return "homestay";
	if (c.includes("event") || c.includes("tour")) return "event";
	return "handicraft";
}

function mapOrder(o) {
	const first = o.items && o.items[0];
	const productLine = first
		? first.productName
		: "—";
	const qty = first ? first.quantity : o.items?.reduce((s, i) => s + i.quantity, 0) || 0;
	const items = (o.items || []).map((i) => ({
		productName: i.productName,
		quantity: i.quantity,
		unitPrice: i.unitPrice,
		lineTotal: i.quantity * i.unitPrice,
	}));
	return {
		id: o._id.toString(),
		orderId: o.orderNumber,
		customer:
			o.customerName ||
			(o.customer && o.customer.name) ||
			o.customerEmail ||
			"Customer",
		customerEmail: o.customerEmail || (o.customer && o.customer.email) || "",
		product: productLine,
		quantity: qty,
		amount: o.totalAmount,
		status: o.status,
		date: o.createdAt ? o.createdAt.toISOString().slice(0, 10) : "",
		payment: o.paymentStatus || "paid",
		fulfillmentType: o.fulfillmentType || "pickup",
		deliveryAddress: o.deliveryAddress || null,
		customerNotes: o.customerNotes || "",
		vendorFulfillmentNotes: o.vendorFulfillmentNotes || "",
		items,
	};
}

function mapReview(r, productName, customerName) {
	return {
		id: r._id.toString(),
		customer: customerName || "Customer",
		product: productName || "Product",
		rating: r.rating,
		comment: r.comment || "",
		date: r.createdAt ? r.createdAt.toISOString().slice(0, 10) : "",
		vendorReply: r.vendorReply || "",
	};
}

function relativeTime(d) {
	if (!d) return "";
	const sec = Math.floor((Date.now() - new Date(d)) / 1000);
	if (sec < 60) return "just now";
	if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
	if (sec < 86400) return `${Math.floor(sec / 3600)} hours ago`;
	return `${Math.floor(sec / 86400)} days ago`;
}

async function computeStats(vendorId) {
	const products = await Product.find({ vendor: vendorId });
	const totalProducts = products.length;
	const activeProducts = products.filter((p) => {
		if (!p.isActive) return false;
		if (p.type === "handicraft") return p.stock > 0;
		return true;
	}).length;

	const orders = await Order.find({ vendor: vendorId });
	const totalOrders = orders.length;
	const pendingOrders = orders.filter((o) => o.status === "pending").length;
	const completedOrders = orders.filter((o) => o.status === "delivered").length;
	const processingOrders = orders.filter((o) => o.status === "processing").length;

	const delivered = orders.filter((o) => o.status === "delivered");
	const totalRevenue = delivered.reduce((s, o) => s + o.totalAmount, 0);

	const now = new Date();
	const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
	const monthlyRevenue = delivered
		.filter((o) => new Date(o.createdAt) >= startOfMonth)
		.reduce((s, o) => s + o.totalAmount, 0);

	const productIds = products.map((p) => p._id);
	let averageRating = 0;
	let totalReviews = 0;
	if (productIds.length) {
		const agg = await ProductReview.aggregate([
			{ $match: { product: { $in: productIds } } },
			{
				$group: {
					_id: null,
					avg: { $avg: "$rating" },
					count: { $sum: 1 },
				},
			},
		]);
		if (agg[0]) {
			averageRating = Math.round(agg[0].avg * 10) / 10;
			totalReviews = agg[0].count;
		}
	}

	const vendorRating =
		products.length > 0
			? products.reduce((s, p) => s + (p.rating?.average || 0), 0) / products.length
			: 0;

	return {
		totalProducts,
		activeProducts,
		totalOrders,
		pendingOrders,
		completedOrders,
		processingOrders,
		totalRevenue,
		monthlyRevenue,
		averageRating: totalReviews ? averageRating : Math.round(vendorRating * 10) / 10,
		totalReviews,
	};
}

async function monthlyRevenueSeries(vendorId) {
	const labels = [];
	const now = new Date();
	for (let i = 5; i >= 0; i--) {
		const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
		labels.push({
			key: `${d.getFullYear()}-${d.getMonth()}`,
			month: d.toLocaleString("en-IN", { month: "short" }),
			start: d,
			end: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999),
		});
	}

	const orders = await Order.find({
		vendor: vendorId,
		status: "delivered",
	});

	const series = labels.map(({ month, start, end }) => {
		const revenue = orders
			.filter((o) => {
				const t = new Date(o.createdAt);
				return t >= start && t <= end;
			})
			.reduce((s, o) => s + o.totalAmount, 0);
		return { month, revenue };
	});

	return series;
}

async function syncLowStockNotifications(vendorId) {
	const low = await Product.find({
		vendor: vendorId,
		type: "handicraft",
		stock: { $lte: 3, $gte: 0 },
		isActive: true,
	});
	for (const p of low) {
		const msg = `${p.name} is low on stock (${p.stock} left)`;
		const exists = await VendorNotification.findOne({
			vendor: vendorId,
			type: "stock",
			message: msg,
		});
		if (!exists) {
			await VendorNotification.create({
				vendor: vendorId,
				type: "stock",
				title: "Low stock alert",
				message: msg,
				read: false,
			});
		}
	}
}

router.get("/bootstrap", async (req, res) => {
	try {
		const vendorId = req.user._id;
		const freshUser = await User.findById(vendorId);
		await syncLowStockNotifications(vendorId);

		const [productsRaw, ordersRaw, stats, revenueByMonth] = await Promise.all([
			Product.find({ vendor: vendorId }).sort("-createdAt"),
			Order.find({ vendor: vendorId })
				.sort("-createdAt")
				.populate("customer", "name email")
				.limit(200),
			computeStats(vendorId),
			monthlyRevenueSeries(vendorId),
		]);

		const products = productsRaw.map(mapProduct);
		const orders = ordersRaw.map(mapOrder);

		const productIds = productsRaw.map((p) => p._id);
		const reviewsRaw = await ProductReview.find({ product: { $in: productIds } })
			.sort("-createdAt")
			.populate("user", "name")
			.limit(100);

		const idToName = {};
		productsRaw.forEach((p) => {
			idToName[p._id.toString()] = p.name;
		});

		const reviews = reviewsRaw.map((r) =>
			mapReview(
				r,
				idToName[r.product.toString()],
				r.user?.name,
			),
		);

		const notifs = await VendorNotification.find({ vendor: vendorId })
			.sort("-createdAt")
			.limit(100);
		const notifications = notifs.map((n) => ({
			id: n._id.toString(),
			type: n.type,
			title: n.title,
			message: n.message,
			time: relativeTime(n.createdAt),
			read: n.read,
		}));

		const vp = freshUser?.vendorProfile || {};
		const categories = normalizeBusinessCategories(vp);
		const profile = {
			businessName:
				vp.businessName || freshUser?.name || req.user.name || "My store",
			email: freshUser?.email || req.user.email,
			phone: freshUser?.phone || req.user.phone || "",
			businessCategories: categories,
			businessCategory: categories[0] || "Handicrafts",
			description: vp.description || "",
			joinDate: freshUser?.createdAt
				? freshUser.createdAt.toISOString().slice(0, 10)
				: req.user.createdAt
					? req.user.createdAt.toISOString().slice(0, 10)
					: new Date().toISOString().slice(0, 10),
			rating: stats.averageRating,
			totalSales: stats.totalRevenue,
			pendingOrders: stats.pendingOrders,
		};

		const bankDetails = {
			bankName: vp.bankDetails?.bankName || "",
			accountNumber: vp.bankDetails?.accountNumber || "",
			ifsc: vp.bankDetails?.ifsc || "",
			upi: vp.bankDetails?.upi || "",
		};

		const notificationPrefs = {
			emailOrders: vp.notificationPrefs?.emailOrders !== false,
			smsUrgent: vp.notificationPrefs?.smsUrgent !== false,
			lowStock: vp.notificationPrefs?.lowStock !== false,
			reviewAlerts: vp.notificationPrefs?.reviewAlerts !== false,
			monthlyReport: !!vp.notificationPrefs?.monthlyReport,
		};

		const recentOrders = orders.slice(0, 5);
		const topProducts = [...products]
			.sort((a, b) => b.sold - a.sold)
			.slice(0, 3);

		const recentActivity = [];
		ordersRaw.slice(0, 3).forEach((o) => {
			recentActivity.push({
				kind: "order",
				title: "Order update",
				subtitle: o.orderNumber,
				time: relativeTime(o.createdAt),
			});
		});

		res.json({
			success: true,
			data: {
				profile,
				stats,
				products,
				orders,
				reviews,
				notifications,
				revenueByMonth,
				bankDetails,
				notificationPrefs,
				recentOrders,
				topProducts,
				recentActivity,
			},
		});
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

router.post("/products", async (req, res) => {
	try {
		const user = await User.findById(req.user._id);
		const vp = user.vendorProfile || {};
		const allowedCategories = normalizeBusinessCategories(vp);
		const listingCategory = (req.body.listingCategory || "").trim();

		if (!listingCategory) {
			return res.status(400).json({
				success: false,
				message: "listingCategory is required (which business category this listing is for)",
			});
		}
		if (!allowedCategories.includes(listingCategory)) {
			return res.status(400).json({
				success: false,
				message:
					"listingCategory must be one of your selected business categories in settings",
			});
		}

		const businessCategory = listingCategory;
		const type = businessCategoryToProductType(businessCategory);
		const businessName = user.vendorProfile?.businessName || user.name;
		const body = req.body;
		const images = body.image ? [{ url: body.image }] : [];

		let product;

		if (type === "handicraft") {
			const { name, description, category: subcat, price, stock, district } = body;
			if (!name || price == null || stock == null) {
				return res.status(400).json({
					success: false,
					message: "name, price, and stock are required",
				});
			}
			product = await Product.create({
				name: name.trim(),
				type: "handicraft",
				vendorBusinessCategory: listingCategory,
				description:
					(description && String(description).trim()) ||
					`${name.trim()} — ${businessCategory} listing.`,
				price: Number(price),
				stock: Number(stock),
				category: subcat || businessCategory,
				vendor: req.user._id,
				images,
				artisan: { name: businessName },
				location: district ? { district: String(district).trim() } : {},
				isActive: true,
				rating: { average: 0, count: 0 },
			});
		} else if (type === "homestay") {
			const {
				name,
				description,
				pricePerNight,
				maxGuests,
				rooms,
				amenities,
				district,
			} = body;
			if (!name || pricePerNight == null || maxGuests == null) {
				return res.status(400).json({
					success: false,
					message: "name, price per night, and max guests are required",
				});
			}
			let amenitiesArr = [];
			if (typeof amenities === "string" && amenities.trim()) {
				amenitiesArr = amenities
					.split(",")
					.map((s) => s.trim())
					.filter(Boolean);
			} else if (Array.isArray(amenities)) {
				amenitiesArr = amenities;
			}
			const ppn = Number(pricePerNight);
			const mg = Number(maxGuests);
			const rm = rooms != null ? Number(rooms) : 1;
			product = await Product.create({
				name: name.trim(),
				type: "homestay",
				vendorBusinessCategory: listingCategory,
				description:
					(description && String(description).trim()) ||
					`${name.trim()} — homestay in Jharkhand.`,
				pricePerNight: ppn,
				price: ppn,
				stock: rm > 0 ? rm : 1,
				maxGuests: mg,
				rooms: rm,
				amenities: amenitiesArr,
				category: businessCategory,
				vendor: req.user._id,
				images,
				artisan: { name: businessName },
				location: district ? { district: String(district).trim() } : {},
				isActive: true,
				rating: { average: 0, count: 0 },
			});
		} else {
			const {
				name,
				description,
				eventDate,
				eventEndDate,
				spotsAvailable,
				price: ticketPrice,
				district,
			} = body;
			if (!name || !eventDate) {
				return res.status(400).json({
					success: false,
					message: "name and event date are required",
				});
			}
			const spots =
				spotsAvailable != null ? Number(spotsAvailable) : 100;
			product = await Product.create({
				name: name.trim(),
				type: "event",
				vendorBusinessCategory: listingCategory,
				description:
					(description && String(description).trim()) ||
					`${name.trim()} — event in Jharkhand.`,
				eventDate: new Date(eventDate),
				eventEndDate: eventEndDate ? new Date(eventEndDate) : undefined,
				spotsAvailable: spots,
				stock: spots,
				price: ticketPrice != null ? Number(ticketPrice) : 0,
				category: businessCategory,
				vendor: req.user._id,
				images,
				artisan: { name: businessName },
				location: district ? { district: String(district).trim() } : {},
				isActive: true,
				rating: { average: 0, count: 0 },
			});
		}

		await VendorNotification.create({
			vendor: req.user._id,
			type: "system",
			title: "Listing published",
			message: `${product.name} is now live in your catalogue.`,
			read: true,
		});

		res.status(201).json({ success: true, data: mapProduct(product) });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

router.put("/products/:id", async (req, res) => {
	try {
		const p = await Product.findOne({
			_id: req.params.id,
			vendor: req.user._id,
		});
		if (!p) {
			return res.status(404).json({ success: false, message: "Product not found" });
		}

		const body = req.body;

		if (body.image !== undefined) {
			p.images = body.image ? [{ url: String(body.image) }] : [];
		}
		if (body.name != null && String(body.name).trim()) {
			p.name = String(body.name).trim();
		}

		if (p.type === "handicraft") {
			const { description, category: subcat, price, stock, district } = body;
			if (description !== undefined) {
				p.description =
					(description && String(description).trim()) ||
					`${p.name} — listing.`;
			}
			if (subcat != null) p.category = subcat;
			if (price != null) p.price = Number(price);
			if (stock != null) p.stock = Number(stock);
			if (district !== undefined) {
				p.location = p.location || {};
				p.location.district = district ? String(district).trim() : "";
			}
		} else if (p.type === "homestay") {
			const { description, pricePerNight, maxGuests, rooms, amenities, district } = body;
			if (description !== undefined) {
				p.description =
					(description && String(description).trim()) ||
					`${p.name} — homestay in Jharkhand.`;
			}
			if (pricePerNight != null) {
				const ppn = Number(pricePerNight);
				p.pricePerNight = ppn;
				p.price = ppn;
			}
			if (maxGuests != null) p.maxGuests = Number(maxGuests);
			if (amenities !== undefined) {
				let amenitiesArr = [];
				if (typeof amenities === "string" && amenities.trim()) {
					amenitiesArr = amenities
						.split(",")
						.map((s) => s.trim())
						.filter(Boolean);
				} else if (Array.isArray(amenities)) {
					amenitiesArr = amenities;
				}
				p.amenities = amenitiesArr;
			}
			if (rooms != null) {
				const rm = Number(rooms);
				p.rooms = rm;
				p.stock = rm > 0 ? rm : 1;
			}
			if (district !== undefined) {
				p.location = p.location || {};
				p.location.district = district ? String(district).trim() : "";
			}
		} else if (p.type === "event") {
			const { description, eventDate, eventEndDate, spotsAvailable, price: ticketPrice, district } = body;
			if (description !== undefined) {
				p.description =
					(description && String(description).trim()) ||
					`${p.name} — event in Jharkhand.`;
			}
			if (eventDate) {
				p.eventDate = new Date(eventDate);
			}
			if (eventEndDate !== undefined) {
				p.eventEndDate = eventEndDate ? new Date(eventEndDate) : undefined;
			}
			if (spotsAvailable != null) {
				const spots = Number(spotsAvailable);
				p.spotsAvailable = spots;
				p.stock = spots;
			}
			if (ticketPrice !== undefined) {
				p.price = ticketPrice != null ? Number(ticketPrice) : 0;
			}
			if (district !== undefined) {
				p.location = p.location || {};
				p.location.district = district ? String(district).trim() : "";
			}
		}

		await p.save();
		const fresh = await Product.findById(p._id);
		res.json({ success: true, data: mapProduct(fresh) });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

router.delete("/products/:id", async (req, res) => {
	try {
		const p = await Product.findOne({
			_id: req.params.id,
			vendor: req.user._id,
		});
		if (!p) {
			return res.status(404).json({ success: false, message: "Product not found" });
		}
		await Product.deleteOne({ _id: p._id });
		res.json({ success: true, message: "Product removed" });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

router.patch("/orders/:id", async (req, res) => {
	try {
		const { status, vendorFulfillmentNotes } = req.body;
		const allowed = ["pending", "processing", "shipped", "delivered", "cancelled"];
		const order = await Order.findOne({
			_id: req.params.id,
			vendor: req.user._id,
		});
		if (!order) {
			return res.status(404).json({ success: false, message: "Order not found" });
		}
		if (status !== undefined) {
			if (!allowed.includes(status)) {
				return res.status(400).json({ success: false, message: "Invalid status" });
			}
			order.status = status;
		}
		if (vendorFulfillmentNotes !== undefined) {
			order.vendorFulfillmentNotes = String(vendorFulfillmentNotes).trim().slice(0, 2000);
		}
		if (status === undefined && vendorFulfillmentNotes === undefined) {
			return res.status(400).json({
				success: false,
				message: "Provide status and/or vendorFulfillmentNotes",
			});
		}
		await order.save();
		const fresh = await Order.findById(order._id).populate("customer", "name email");
		res.json({ success: true, data: mapOrder(fresh) });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

router.put("/reviews/:id/reply", async (req, res) => {
	try {
		const { vendorReply } = req.body;
		const review = await ProductReview.findById(req.params.id);
		if (!review) {
			return res.status(404).json({ success: false, message: "Review not found" });
		}
		const product = await Product.findById(review.product);
		if (!product || product.vendor.toString() !== req.user._id.toString()) {
			return res.status(403).json({ success: false, message: "Not your review" });
		}
		review.vendorReply = (vendorReply || "").trim();
		await review.save();
		const reviewer = await User.findById(review.user).select("name");
		res.json({
			success: true,
			data: mapReview(review, product.name, reviewer?.name),
		});
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

router.patch("/notifications/:id/read", async (req, res) => {
	try {
		const n = await VendorNotification.findOne({
			_id: req.params.id,
			vendor: req.user._id,
		});
		if (!n) {
			return res.status(404).json({ success: false, message: "Not found" });
		}
		n.read = true;
		await n.save();
		res.json({ success: true });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

router.post("/notifications/read-all", async (req, res) => {
	try {
		await VendorNotification.updateMany(
			{ vendor: req.user._id },
			{ $set: { read: true } },
		);
		res.json({ success: true });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

router.put("/profile", async (req, res) => {
	try {
		const {
			businessName,
			email,
			phone,
			businessCategory,
			businessCategories,
			description,
			bankDetails,
			notificationPrefs,
		} = req.body;

		const user = await User.findById(req.user._id);
		if (!user) {
			return res.status(404).json({ success: false, message: "User not found" });
		}

		if (email && email !== user.email) {
			const taken = await User.findOne({ email: email.toLowerCase() });
			if (taken && taken._id.toString() !== user._id.toString()) {
				return res.status(400).json({ success: false, message: "Email already in use" });
			}
			user.email = email.toLowerCase().trim();
		}
		if (phone !== undefined) user.phone = phone;
		if (businessName) {
			user.name = businessName;
			user.vendorProfile = user.vendorProfile || {};
			user.vendorProfile.businessName = businessName;
		}
		if (Array.isArray(businessCategories) && businessCategories.length > 0) {
			const cleaned = [
				...new Set(
					businessCategories
						.map((c) => String(c).trim())
						.filter((c) => ALLOWED_BUSINESS_CATEGORIES.includes(c)),
				),
			];
			if (cleaned.length === 0) {
				return res.status(400).json({
					success: false,
					message: "Select at least one valid business category",
				});
			}
			user.vendorProfile = user.vendorProfile || {};
			user.vendorProfile.businessCategories = cleaned;
			user.vendorProfile.businessCategory = cleaned[0];
		} else if (businessCategory) {
			user.vendorProfile = user.vendorProfile || {};
			user.vendorProfile.businessCategory = businessCategory;
			if (!user.vendorProfile.businessCategories?.length) {
				user.vendorProfile.businessCategories = ALLOWED_BUSINESS_CATEGORIES.includes(
					businessCategory,
				)
					? [businessCategory]
					: ["Handicrafts"];
			}
		}
		if (description !== undefined) {
			user.vendorProfile = user.vendorProfile || {};
			user.vendorProfile.description = description;
		}
		if (bankDetails && typeof bankDetails === "object") {
			user.vendorProfile = user.vendorProfile || {};
			user.vendorProfile.bankDetails = {
				...user.vendorProfile.bankDetails,
				...bankDetails,
			};
		}
		if (notificationPrefs && typeof notificationPrefs === "object") {
			user.vendorProfile = user.vendorProfile || {};
			user.vendorProfile.notificationPrefs = {
				...user.vendorProfile.notificationPrefs,
				...notificationPrefs,
			};
		}

		await user.save();
		res.json({ success: true, message: "Profile updated" });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

module.exports = router;
