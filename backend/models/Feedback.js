const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
		},
		userName: String,
		userEmail: String,
		destinationId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Destination",
		},
		productId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Product",
		},
		itineraryId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Itinerary",
		},
		type: {
			type: String,
			enum: [
				"destination",
				"product",
				"itinerary",
				"general",
				"complaint",
			],
			required: true,
		},
		rating: {
			type: Number,
			required: true,
			min: 1,
			max: 5,
		},
		title: String,
		comment: {
			type: String,
			required: true,
		},
		images: [String],
		sentimentScore: {
			type: Number,
			min: -1,
			max: 1,
		},
		sentimentLabel: {
			type: String,
			enum: ["positive", "neutral", "negative"],
		},
		categories: [
			{
				type: String,
				enum: [
					"service",
					"cleanliness",
					"value",
					"location",
					"food",
					"staff",
					"facilities",
				],
			},
		],
		isVerified: {
			type: Boolean,
			default: false,
		},
		isPublished: {
			type: Boolean,
			default: true,
		},
		helpfulCount: {
			type: Number,
			default: 0,
		},
		response: {
			text: String,
			respondedBy: String,
			respondedAt: Date,
		},
	},
	{
		timestamps: true,
	},
);

// Analyze sentiment (placeholder - would use actual AI service)
feedbackSchema.pre("save", function (next) {
	if (this.isNew && this.rating && this.comment) {
		// Simple sentiment analysis based on rating
		if (this.rating >= 4) {
			this.sentimentScore = 0.7;
			this.sentimentLabel = "positive";
		} else if (this.rating >= 3) {
			this.sentimentScore = 0;
			this.sentimentLabel = "neutral";
		} else {
			this.sentimentScore = -0.7;
			this.sentimentLabel = "negative";
		}
	}
	next();
});

module.exports = mongoose.model("Feedback", feedbackSchema);
