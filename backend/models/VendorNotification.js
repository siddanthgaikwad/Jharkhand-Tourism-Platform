const mongoose = require("mongoose");

const vendorNotificationSchema = new mongoose.Schema(
	{
		vendor: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},
		type: {
			type: String,
			enum: ["order", "review", "stock", "payment", "system"],
			default: "system",
		},
		title: { type: String, required: true },
		message: { type: String, required: true },
		read: { type: Boolean, default: false },
	},
	{ timestamps: true },
);

vendorNotificationSchema.index({ vendor: 1, createdAt: -1 });

module.exports = mongoose.model("VendorNotification", vendorNotificationSchema);
