const mongoose = require("mongoose");

const itinerarySchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
		},
		title: {
			type: String,
			required: true,
		},
		days: {
			type: Number,
			required: true,
			min: 1,
			max: 30,
		},
		travelers: {
			type: Number,
			required: true,
			min: 1,
		},
		budget: {
			type: String,
			enum: ["low", "medium", "high"],
			required: true,
		},
		interests: [
			{
				type: String,
				enum: [
					"nature",
					"culture",
					"adventure",
					"spiritual",
					"food",
					"wildlife",
				],
			},
		],
		startDate: Date,
		endDate: Date,
		dailyPlan: [
			{
				day: Number,
				title: String,
				activities: [
					{
						time: String,
						title: String,
						description: String,
						location: String,
						estimatedCost: Number,
						duration: String,
						/** UI hint from AI: hotel|food|nature|culture|adventure|map|spiritual|default */
						iconHint: { type: String, trim: true },
					},
				],
			},
		],
		destinations: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "Destination",
			},
		],
		estimatedCost: {
			accommodation: Number,
			food: Number,
			transport: Number,
			activities: Number,
			total: Number,
		},
		accommodations: [
			{
				name: String,
				type: String,
				location: String,
				nights: Number,
				pricePerNight: Number,
			},
		],
		transport: [
			{
				mode: String,
				from: String,
				to: String,
				cost: Number,
			},
		],
		generatedBy: {
			type: String,
			enum: ["ai", "manual"],
			default: "ai",
		},
		isPublic: {
			type: Boolean,
			default: false,
		},
		rating: {
			type: Number,
			min: 0,
			max: 5,
		},
		feedback: String,
	},
	{
		timestamps: true,
	},
);

module.exports = mongoose.model("Itinerary", itinerarySchema);
