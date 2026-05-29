const mongoose = require("mongoose");

const destinationSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true,
			trim: true,
		},
		category: {
			type: String,
			required: true,
			enum: [
				"Hill Station",
				"Wildlife",
				"Waterfall",
				"Spiritual",
				"Adventure",
				"Cultural",
				"City",
			],
		},
		description: {
			type: String,
			required: true,
		},
		detailedDescription: {
			type: String,
		},
		location: {
			address: String,
			/** Human-readable label from map search / reverse geocode */
			placeName: String,
			district: String,
			coordinates: {
				latitude: Number,
				longitude: Number,
			},
		},
		distance: {
			fromRanchi: String,
			fromPatna: String,
		},
		bestTimeToVisit: {
			months: [String],
			season: String,
		},
		activities: [String],
		images: [
			{
				url: String,
				caption: String,
			},
		],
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
		entryFee: {
			indian: Number,
			foreigner: Number,
			camera: Number,
		},
		timings: {
			opening: String,
			closing: String,
		},
		facilities: [String],
		nearbyAttractions: [
			{
				name: String,
				distance: String,
			},
		],
		howToReach: {
			byAir: String,
			byRail: String,
			byRoad: String,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		viewCount: {
			type: Number,
			default: 0,
		},
		/** Shown in Home “Popular Destinations” when true */
		isFeaturedOnHome: {
			type: Boolean,
			default: false,
			index: true,
		},
		featuredOrder: {
			type: Number,
			default: 0,
		},
	},
	{
		timestamps: true,
	},
);

// Index for search
destinationSchema.index({
	name: "text",
	description: "text",
	category: "text",
});

module.exports = mongoose.model("Destination", destinationSchema);
