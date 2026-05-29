const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const { protect } = require("../middleware/auth");
const Order = require("../models/Order");
const Product = require("../models/Product");
const ProductReview = require("../models/ProductReview");
const VendorNotification = require("../models/VendorNotification");

/** Public-facing reviewer label (first name + last initial). */
function displayAuthorName(fullName) {
	const s = (fullName || "").trim();
	if (!s) return "Customer";
	const parts = s.split(/\s+/).filter(Boolean);
	if (parts.length === 1) return parts[0];
	const last = parts[parts.length - 1];
	const initial = last && last[0] ? `${last[0].toUpperCase()}.` : "";
	return `${parts[0]} ${initial}`.trim();
}

async function refreshProductRating(productId) {
	const pid = new mongoose.Types.ObjectId(productId);
	const agg = await ProductReview.aggregate([
		{ $match: { product: pid } },
		{
			$group: {
				_id: null,
				avg: { $avg: "$rating" },
				count: { $sum: 1 },
			},
		},
	]);
	const avg =
		agg[0] && agg[0].count ? Math.round(agg[0].avg * 10) / 10 : 0;
	const count = agg[0]?.count || 0;
	await Product.updateOne(
		{ _id: pid },
		{ $set: { "rating.average": avg, "rating.count": count } },
	);
}

/**
 * List reviews for an active marketplace listing (public).
 */
router.get("/product/:productId", async (req, res) => {
	try {
		const { productId } = req.params;
		if (!mongoose.Types.ObjectId.isValid(productId)) {
			return res.status(400).json({ success: false, message: "Invalid product id" });
		}

		const product = await Product.findOne({
			_id: productId,
			isActive: true,
		}).select("_id");

		if (!product) {
			return res.status(404).json({ success: false, message: "Product not found" });
		}

		const reviews = await ProductReview.find({ product: productId })
			.sort({ createdAt: -1 })
			.limit(50)
			.populate("user", "name")
			.lean();

		const data = reviews.map((r) => ({
			id: String(r._id),
			rating: r.rating,
			comment: r.comment || "",
			vendorReply: r.vendorReply || "",
			createdAt: r.createdAt,
			author: displayAuthorName(r.user?.name),
		}));

		res.json({ success: true, count: data.length, data });
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message || "Could not load reviews",
		});
	}
});

/**
 * Customer review after a fulfilled (delivered) marketplace order.
 * Body: { orderId, productId, rating (1–5), comment? }
 */
router.post("/", protect, async (req, res) => {
	try {
		if (req.user.role !== "user") {
			return res.status(403).json({
				success: false,
				message: "Only customers can leave marketplace reviews",
			});
		}

		const { orderId, productId, rating, comment } = req.body;
		if (!orderId || !productId || rating == null) {
			return res.status(400).json({
				success: false,
				message: "orderId, productId, and rating are required",
			});
		}
		if (!mongoose.Types.ObjectId.isValid(orderId) || !mongoose.Types.ObjectId.isValid(productId)) {
			return res.status(400).json({ success: false, message: "Invalid id" });
		}
		const r = Number(rating);
		if (!Number.isInteger(r) || r < 1 || r > 5) {
			return res.status(400).json({
				success: false,
				message: "rating must be an integer from 1 to 5",
			});
		}

		const order = await Order.findOne({
			_id: orderId,
			customer: req.user._id,
		});
		if (!order) {
			return res.status(404).json({ success: false, message: "Order not found" });
		}
		if (order.status !== "delivered") {
			return res.status(400).json({
				success: false,
				message: "You can only review after the order is marked fulfilled",
			});
		}

		const pid = String(productId);
		const line = (order.items || []).find(
			(i) => String(i.product) === pid,
		);
		if (!line) {
			return res.status(400).json({
				success: false,
				message: "This product is not part of that order",
			});
		}

		const dup = await ProductReview.findOne({
			user: req.user._id,
			product: productId,
			order: orderId,
		});
		if (dup) {
			return res.status(400).json({
				success: false,
				message: "You already left a review for this item on this order",
			});
		}

		const product = await Product.findById(productId).select("vendor name isActive");
		if (!product || !product.isActive) {
			return res.status(404).json({ success: false, message: "Product not found" });
		}

		const review = await ProductReview.create({
			product: productId,
			user: req.user._id,
			order: orderId,
			rating: r,
			comment: (comment && String(comment).trim()) || "",
		});

		await refreshProductRating(productId);

		if (product.vendor) {
			await VendorNotification.create({
				vendor: product.vendor,
				type: "review",
				title: "New customer review",
				message: `${req.user.name || "A customer"} rated "${product.name}" ${r}/5.`,
				read: false,
			});
		}

		res.status(201).json({
			success: true,
			data: {
				id: review._id.toString(),
				productId: String(productId),
				orderId: String(orderId),
				rating: review.rating,
				comment: review.comment,
			},
		});
	} catch (error) {
		res.status(400).json({ success: false, message: error.message || "Could not save review" });
	}
});

module.exports = router;
