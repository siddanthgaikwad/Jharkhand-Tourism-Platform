const express = require("express");
const router = express.Router();
const Feedback = require("../models/Feedback");

// Submit feedback
router.post("/", async (req, res) => {
	try {
		const feedback = await Feedback.create(req.body);

		res.status(201).json({
			success: true,
			data: feedback,
			message: "Thank you for your feedback!",
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

// Get all feedback (with filters)
router.get("/", async (req, res) => {
	try {
		const { type, rating, sentimentLabel } = req.query;

		let query = { isPublished: true };

		if (type) query.type = type;
		if (rating) query.rating = parseInt(rating);
		if (sentimentLabel) query.sentimentLabel = sentimentLabel;

		const feedback = await Feedback.find(query)
			.populate("destinationId", "name category")
			.populate("productId", "name type")
			.sort("-createdAt")
			.limit(50);

		res.json({
			success: true,
			count: feedback.length,
			data: feedback,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get feedback for specific destination/product
router.get("/:type/:id", async (req, res) => {
	try {
		const { type, id } = req.params;

		let query = { isPublished: true };

		if (type === "destination") {
			query.destinationId = id;
		} else if (type === "product") {
			query.productId = id;
		}

		const feedback = await Feedback.find(query)
			.sort("-createdAt")
			.limit(20);

		// Calculate average rating
		const avgRating =
			feedback.length > 0
				? feedback.reduce((sum, f) => sum + f.rating, 0) /
					feedback.length
				: 0;

		// Sentiment distribution
		const sentimentDist = {
			positive: feedback.filter((f) => f.sentimentLabel === "positive")
				.length,
			neutral: feedback.filter((f) => f.sentimentLabel === "neutral")
				.length,
			negative: feedback.filter((f) => f.sentimentLabel === "negative")
				.length,
		};

		res.json({
			success: true,
			data: {
				feedback,
				stats: {
					total: feedback.length,
					averageRating: avgRating.toFixed(1),
					sentimentDistribution: sentimentDist,
				},
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get feedback analytics
router.get("/analytics", async (req, res) => {
	try {
		const totalFeedback = await Feedback.countDocuments();

		const sentimentStats = await Feedback.aggregate([
			{
				$group: {
					_id: "$sentimentLabel",
					count: { $sum: 1 },
					avgRating: { $avg: "$rating" },
				},
			},
		]);

		const recentFeedback = await Feedback.find({ isPublished: true })
			.sort("-createdAt")
			.limit(10)
			.select("userName rating comment sentimentLabel createdAt");

		res.json({
			success: true,
			data: {
				total: totalFeedback,
				sentimentStats,
				recent: recentFeedback,
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Mark feedback as helpful
router.post("/:id/helpful", async (req, res) => {
	try {
		const feedback = await Feedback.findByIdAndUpdate(
			req.params.id,
			{ $inc: { helpfulCount: 1 } },
			{ new: true },
		);

		if (!feedback) {
			return res.status(404).json({
				success: false,
				message: "Feedback not found",
			});
		}

		res.json({
			success: true,
			data: feedback,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
