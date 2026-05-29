const mongoose = require("mongoose");

const productReviewSchema = new mongoose.Schema(
	{
		product: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Product",
			required: true,
			index: true,
		},
		user: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
		},
		/** Marketplace order this review belongs to (one review per product per fulfilled order). */
		order: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Order",
			index: true,
		},
		rating: { type: Number, required: true, min: 1, max: 5 },
		comment: { type: String, trim: true, default: "" },
		vendorReply: { type: String, trim: true, default: "" },
	},
	{ timestamps: true },
);

productReviewSchema.index({ product: 1, createdAt: -1 });

module.exports = mongoose.model("ProductReview", productReviewSchema);
