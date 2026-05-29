const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
	{
		vendor: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			index: true,
		},
		/** Which vendor business category this listing belongs to (e.g. Handicrafts, Homestay) */
		vendorBusinessCategory: {
			type: String,
			trim: true,
			index: true,
		},
		name: {
			type: String,
			required: true,
			trim: true,
		},
		type: {
			type: String,
			required: true,
			enum: ["handicraft", "homestay", "event"],
		},
		artisan: {
			name: String,
			contact: String,
			village: String,
			tribe: String,
		},
		description: {
			type: String,
			required: true,
		},
		price: {
			type: Number,
			required: function () {
				return this.type !== "event";
			},
		},
		pricePerNight: {
			type: Number,
			required: function () {
				return this.type === "homestay";
			},
		},
		images: [
			{
				url: String,
				caption: String,
			},
		],
		category: String,
		location: {
			address: String,
			district: String,
			coordinates: {
				latitude: Number,
				longitude: Number,
			},
		},
		rating: {
			average: {
				type: Number,
				default: 0,
				min: 0,
				max: 5,
			},
			count: {
				type: Number,
				default: 0,
			},
		},
		// For homestays
		amenities: [String],
		maxGuests: Number,
		rooms: Number,
		// For events
		eventDate: Date,
		eventEndDate: Date,
		spotsAvailable: Number,
		// Common fields
		stock: {
			type: Number,
			default: 1,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		isFeatured: {
			type: Boolean,
			default: false,
		},
		viewCount: {
			type: Number,
			default: 0,
		},
		salesCount: {
			type: Number,
			default: 0,
		},
	},
	{
		timestamps: true,
	},
);

productSchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);
