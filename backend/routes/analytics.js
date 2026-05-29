const express = require("express");
const router = express.Router();
const Destination = require("../models/Destination");
const Product = require("../models/Product");
const Itinerary = require("../models/Itinerary");
const Feedback = require("../models/Feedback");

// Get overview analytics
router.get("/overview", async (req, res) => {
	try {
		const [
			totalDestinations,
			totalProducts,
			totalItineraries,
			totalFeedback,
			avgRating,
		] = await Promise.all([
			Destination.countDocuments({ isActive: true }),
			Product.countDocuments({ isActive: true }),
			Itinerary.countDocuments(),
			Feedback.countDocuments(),
			Feedback.aggregate([
				{ $group: { _id: null, avgRating: { $avg: "$rating" } } },
			]),
		]);

		res.json({
			success: true,
			data: {
				destinations: totalDestinations,
				products: totalProducts,
				itineraries: totalItineraries,
				feedback: totalFeedback,
				averageRating: avgRating[0]?.avgRating.toFixed(1) || 0,
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get visitor statistics
router.get("/visitors", async (req, res) => {
	try {
		// Get total views from destinations
		const destinations = await Destination.find({ isActive: true });
		const totalViews = destinations.reduce(
			(sum, dest) => sum + (dest.viewCount || 0),
			0,
		);

		// Get monthly trend (simplified - in production use proper date aggregation)
		const monthlyData = [
			{ month: "Jan", visitors: Math.floor(totalViews * 0.08) },
			{ month: "Feb", visitors: Math.floor(totalViews * 0.09) },
			{ month: "Mar", visitors: Math.floor(totalViews * 0.11) },
			{ month: "Apr", visitors: Math.floor(totalViews * 0.1) },
			{ month: "May", visitors: Math.floor(totalViews * 0.09) },
			{ month: "Jun", visitors: Math.floor(totalViews * 0.08) },
			{ month: "Jul", visitors: Math.floor(totalViews * 0.12) },
			{ month: "Aug", visitors: Math.floor(totalViews * 0.13) },
		];

		res.json({
			success: true,
			data: {
				total: totalViews,
				monthly: monthlyData,
				growth: 12.5, // Percentage growth
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get popular destinations
router.get("/popular-destinations", async (req, res) => {
	try {
		const destinations = await Destination.find({ isActive: true })
			.sort("-viewCount")
			.limit(10)
			.select("name category viewCount rating");

		res.json({
			success: true,
			data: destinations,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get revenue analytics
router.get("/revenue", async (req, res) => {
	try {
		const products = await Product.find({ isActive: true });

		const totalRevenue = products.reduce((sum, product) => {
			return (
				sum +
				(product.price || product.pricePerNight || 0) *
					(product.salesCount || 0)
			);
		}, 0);

		const categoryRevenue = {
			handicrafts: 0,
			homestays: 0,
			events: 0,
		};

		products.forEach((product) => {
			const revenue =
				(product.price || product.pricePerNight || 0) *
				(product.salesCount || 0);
			if (product.type === "handicraft")
				categoryRevenue.handicrafts += revenue;
			if (product.type === "homestay")
				categoryRevenue.homestays += revenue;
			if (product.type === "event") categoryRevenue.events += revenue;
		});

		res.json({
			success: true,
			data: {
				total: totalRevenue,
				byCategory: categoryRevenue,
				growth: 18.3, // Percentage growth
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get sentiment analysis
router.get("/sentiment", async (req, res) => {
	try {
		const sentimentData = await Feedback.aggregate([
			{
				$group: {
					_id: "$sentimentLabel",
					count: { $sum: 1 },
					avgRating: { $avg: "$rating" },
				},
			},
		]);

		const totalFeedback = await Feedback.countDocuments();

		const distribution = {
			positive: 0,
			neutral: 0,
			negative: 0,
		};

		sentimentData.forEach((item) => {
			distribution[item._id] = {
				count: item.count,
				percentage: ((item.count / totalFeedback) * 100).toFixed(1),
				avgRating: item.avgRating.toFixed(1),
			};
		});

		res.json({
			success: true,
			data: {
				total: totalFeedback,
				distribution,
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
