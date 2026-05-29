const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const ProductReview = require("../models/ProductReview");
const VendorNotification = require("../models/VendorNotification");
const { protect } = require("../middleware/auth");

const router = express.Router();

function mergeItems(items) {
	const map = new Map();
	for (const row of items) {
		const productId = String(row.productId || row.product || "").trim();
		if (!productId || !mongoose.Types.ObjectId.isValid(productId)) continue;
		const q = Math.max(1, Math.floor(Number(row.quantity) || 1));
		map.set(productId, (map.get(productId) || 0) + q);
	}
	return [...map.entries()].map(([productId, quantity]) => ({ productId, quantity }));
}

function generateOrderNumber() {
	return `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

async function decrementStock(product, qty) {
	const id = product._id;
	if (product.type === "handicraft") {
		const r = await Product.findOneAndUpdate(
			{
				_id: id,
				type: "handicraft",
				isActive: true,
				stock: { $gte: qty },
			},
			{ $inc: { stock: -qty, salesCount: qty } },
			{ new: true },
		);
		return r ? { kind: "handicraft", id, qty } : null;
	}
	if (product.type === "homestay") {
		const r = await Product.findOneAndUpdate(
			{
				_id: id,
				type: "homestay",
				isActive: true,
				stock: { $gte: qty },
			},
			{ $inc: { stock: -qty, salesCount: qty } },
			{ new: true },
		);
		return r ? { kind: "homestay", id, qty } : null;
	}
	if (product.type === "event") {
		const r = await Product.findOneAndUpdate(
			{
				_id: id,
				type: "event",
				isActive: true,
				spotsAvailable: { $gte: qty },
				stock: { $gte: qty },
			},
			{ $inc: { spotsAvailable: -qty, stock: -qty, salesCount: qty } },
			{ new: true },
		);
		return r ? { kind: "event", id, qty } : null;
	}
	return null;
}

function normalizeDeliveryAddress(addr) {
	if (!addr || typeof addr !== "object") return null;
	return {
		line1: String(addr.line1 || "").trim(),
		line2: String(addr.line2 || "").trim(),
		city: String(addr.city || "").trim(),
		district: String(addr.district || "").trim(),
		pincode: String(addr.pincode || "").trim(),
		phone: String(addr.phone || "").trim(),
	};
}

function validateDeliveryAddress(addr) {
	if (!addr) return "Delivery address is required";
	const missing = [];
	if (!addr.line1) missing.push("address line");
	if (!addr.city) missing.push("city");
	if (!addr.district) missing.push("district");
	if (!addr.pincode) missing.push("PIN code");
	if (!addr.phone) missing.push("phone");
	if (missing.length) return `Please fill: ${missing.join(", ")}`;
	return null;
}

async function rollbackStock(ops) {
	for (const op of [...ops].reverse()) {
		if (!op) continue;
		if (op.kind === "handicraft" || op.kind === "homestay") {
			await Product.findByIdAndUpdate(op.id, {
				$inc: { stock: op.qty, salesCount: -op.qty },
			});
		} else if (op.kind === "event") {
			await Product.findByIdAndUpdate(op.id, {
				$inc: { spotsAvailable: op.qty, stock: op.qty, salesCount: -op.qty },
			});
		}
	}
}

// POST checkout — authenticated customers (and other roles placing orders)
router.post("/checkout", protect, async (req, res) => {
	try {
		const raw = req.body?.items;
		if (!Array.isArray(raw) || raw.length === 0) {
			return res.status(400).json({
				success: false,
				message: "Provide items: [{ productId, quantity }]",
			});
		}

		const merged = mergeItems(raw);
		if (merged.length === 0) {
			return res.status(400).json({
				success: false,
				message: "No valid line items",
			});
		}

		const fulfillmentType =
			req.body?.fulfillmentType === "delivery" ? "delivery" : "pickup";
		const customerNotes = String(req.body?.customerNotes || "").trim().slice(0, 500);
		let deliveryAddress = null;
		if (fulfillmentType === "delivery") {
			deliveryAddress = normalizeDeliveryAddress(req.body?.deliveryAddress);
			const err = validateDeliveryAddress(deliveryAddress);
			if (err) {
				return res.status(400).json({ success: false, message: err });
			}
		}

		const lines = [];
		for (const { productId, quantity } of merged) {
			const p = await Product.findById(productId);
			if (!p || !p.isActive) {
				return res.status(400).json({
					success: false,
					message: `Product not available: ${productId}`,
				});
			}
			if (!p.vendor) {
				return res.status(400).json({
					success: false,
					message: `Product has no vendor: ${p.name}`,
				});
			}

			let unitPrice = 0;
			if (p.type === "handicraft") unitPrice = Number(p.price) || 0;
			else if (p.type === "homestay") unitPrice = Number(p.pricePerNight) || 0;
			else unitPrice = p.price != null ? Number(p.price) : 0;

			lines.push({
				product: p,
				quantity,
				unitPrice,
				productName: p.name,
				vendorId: p.vendor.toString(),
			});
		}

		const byVendor = new Map();
		for (const line of lines) {
			if (!byVendor.has(line.vendorId)) byVendor.set(line.vendorId, []);
			byVendor.get(line.vendorId).push(line);
		}

		const rollbackOps = [];
		const createdOrders = [];
		try {
			for (const line of lines) {
				const op = await decrementStock(line.product, line.quantity);
				if (!op) {
					await rollbackStock(rollbackOps);
					return res.status(400).json({
						success: false,
						message: `Insufficient availability for "${line.productName}"`,
					});
				}
				rollbackOps.push(op);
			}

			for (const [vendorId, vendorLines] of byVendor) {
				const items = vendorLines.map((l) => ({
					product: l.product._id,
					productName: l.productName,
					quantity: l.quantity,
					unitPrice: l.unitPrice,
				}));
				const totalAmount = items.reduce(
					(s, i) => s + i.quantity * i.unitPrice,
					0,
				);

				const order = await Order.create({
					orderNumber: generateOrderNumber(),
					vendor: vendorId,
					customer: req.user._id,
					customerName: req.user.name,
					customerEmail: req.user.email,
					items,
					totalAmount,
					status: "pending",
					paymentStatus: "paid",
					fulfillmentType,
					deliveryAddress: fulfillmentType === "delivery" ? deliveryAddress : {},
					customerNotes,
					vendorFulfillmentNotes: "",
				});
				createdOrders.push(order);

				const summary = items
					.map((i) => `${i.productName} ×${i.quantity}`)
					.join(", ");
				const fulfillLabel =
					fulfillmentType === "delivery" ? "Delivery" : "Store pickup";
				await VendorNotification.create({
					vendor: vendorId,
					type: "order",
					title: "New marketplace order",
					message: `${req.user.name || "A customer"} placed order ${order.orderNumber} (${fulfillLabel}): ${summary}`,
					read: false,
				});
			}

			res.status(201).json({
				success: true,
				data: {
					orders: createdOrders.map((o) => ({
						id: o._id,
						orderNumber: o.orderNumber,
						vendor: o.vendor,
						totalAmount: o.totalAmount,
						status: o.status,
						items: o.items,
						fulfillmentType: o.fulfillmentType,
						deliveryAddress: o.deliveryAddress,
						customerNotes: o.customerNotes,
					})),
				},
			});
		} catch (err) {
			if (createdOrders.length) {
				await Order.deleteMany({
					_id: { $in: createdOrders.map((o) => o._id) },
				});
			}
			await rollbackStock(rollbackOps);
			throw err;
		}
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message || "Checkout failed",
		});
	}
});

function deriveOrderExperience(productTypes) {
	const types = new Set(productTypes.filter(Boolean));
	if (types.size === 0) return "physical";
	if (types.size === 1 && types.has("homestay")) return "homestay_booking";
	if (types.size === 1 && types.has("event")) return "event_booking";
	if (types.size === 1 && types.has("handicraft")) return "physical";
	return "mixed";
}

// Customer's orders
router.get("/my", protect, async (req, res) => {
	try {
		const orders = await Order.find({ customer: req.user._id })
			.sort({ createdAt: -1 })
			.populate("vendor", "name email")
			.populate({
				path: "items.product",
				select: "type vendorBusinessCategory",
			})
			.lean();

		const orderIds = orders.map((o) => o._id);
		const existingReviews =
			orderIds.length === 0
				? []
				: await ProductReview.find({
						user: req.user._id,
						order: { $in: orderIds },
					})
						.select("product order")
						.lean();
		const reviewedKeys = new Set(
			existingReviews.map((r) => `${String(r.order)}:${String(r.product)}`),
		);

		res.json({
			success: true,
			count: orders.length,
			data: orders.map((o) => {
				const items = (o.items || []).map((i) => {
					const p = i.product;
					const productType =
						p && typeof p === "object" && p.type ? p.type : null;
					const productRef = p && p._id ? p._id : i.product;
					const pid = String(productRef);
					return {
						product: productRef,
						productName: i.productName,
						quantity: i.quantity,
						unitPrice: i.unitPrice,
						lineTotal: i.quantity * i.unitPrice,
						productType,
						hasReview: reviewedKeys.has(`${String(o._id)}:${pid}`),
					};
				});
				const experience = deriveOrderExperience(items.map((it) => it.productType));
				return {
					id: o._id,
					orderNumber: o.orderNumber,
					status: o.status,
					paymentStatus: o.paymentStatus,
					totalAmount: o.totalAmount,
					createdAt: o.createdAt,
					fulfillmentType: o.fulfillmentType || "pickup",
					deliveryAddress: o.deliveryAddress || null,
					customerNotes: o.customerNotes || "",
					vendorFulfillmentNotes: o.vendorFulfillmentNotes || "",
					experience,
					vendor: o.vendor
						? { id: o.vendor._id, name: o.vendor.name, email: o.vendor.email }
						: null,
					items,
				};
			}),
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
