const mongoose = require("mongoose");

const siteSettingsSchema = new mongoose.Schema(
	{
		key: { type: String, unique: true, default: "main" },
		destinationsHeroTitle: {
			type: String,
			default: "Explore Destinations",
			trim: true,
		},
		destinationsHeroSubtitle: {
			type: String,
			default:
				"Discover the natural wonders and cultural treasures of Jharkhand",
			trim: true,
		},
		destinationsHeroImageUrl: {
			type: String,
			default:
				"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=80",
			trim: true,
		},
	},
	{ timestamps: true },
);

module.exports = mongoose.model("SiteSettings", siteSettingsSchema);
