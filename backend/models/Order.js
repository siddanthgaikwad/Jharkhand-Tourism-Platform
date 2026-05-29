const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
	product: {
		type: mongoose.Schema.Types.ObjectId,
		ref: "Product",
		required: true,
	},
	productName: { type: String, required: true },
	quantity: { type: Number, required: true, min: 1 },
	unitPrice: { type: Number, required: true, min: 0 },
});

const orderSchema = new mongoose.Schema(
	{
		orderNumber: {
			type: String,
			required: true,
			unique: true,
		},
		vendor: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},
		customer: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
		},
		customerName: { type: String, trim: true },
		customerEmail: { type: String, trim: true },
		items: [orderItemSchema],
		totalAmount: { type: Number, required: true, min: 0 },
		status: {
			type: String,
			enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
			default: "pending",
		},
		paymentStatus: {
			type: String,
			enum: ["pending", "paid", "failed", "refunded"],
			default: "paid",
		},
		/** How the customer receives items */
		fulfillmentType: {
			type: String,
			enum: ["delivery", "pickup"],
			default: "pickup",
		},
		deliveryAddress: {
			line1: { type: String, trim: true },
			line2: { type: String, trim: true },
			city: { type: String, trim: true },
			district: { type: String, trim: true },
			pincode: { type: String, trim: true },
			phone: { type: String, trim: true },
		},
		customerNotes: { type: String, trim: true },
		/** Tracking, pickup instructions, courier — set by vendor */
		vendorFulfillmentNotes: { type: String, trim: true },
	},
	{ timestamps: true },
);

orderSchema.index({ vendor: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
