const express = require("express");
const router = express.Router();
const Destination = require("../models/Destination");

// Get all destinations
router.get("/", async (req, res) => {
	try {
		const { category, search, sort = "-viewCount" } = req.query;

		let query = { isActive: true };

		if (category && category !== "all") {
			query.category = category;
		}

		if (search) {
			query.$text = { $search: search };
		}

		const destinations = await Destination.find(query)
			.sort(sort)
			.select("-__v");

		res.json({
			success: true,
			count: destinations.length,
			data: destinations,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Featured on home page (must be before /:id)
router.get("/featured/home", async (req, res) => {
	try {
		const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 6));
		let list = await Destination.find({
			isActive: true,
			isFeaturedOnHome: true,
		})
			.sort({ featuredOrder: 1, viewCount: -1 })
			.limit(limit)
			.select("-__v")
			.lean();

		if (list.length === 0) {
			list = await Destination.find({ isActive: true })
				.sort("-viewCount")
				.limit(limit)
				.select("-__v")
				.lean();
		}

		res.json({
			success: true,
			count: list.length,
			data: list,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Search destinations (must be before /:id)
router.get("/search", async (req, res) => {
	try {
		const { q } = req.query;

		if (!q) {
			return res.status(400).json({
				success: false,
				message: "Search query is required",
			});
		}

		const destinations = await Destination.find({
			$text: { $search: q },
			isActive: true,
		})
			.select("-__v")
			.limit(10);

		res.json({
			success: true,
			count: destinations.length,
			data: destinations,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get single destination
router.get("/:id", async (req, res) => {
	try {
		const destination = await Destination.findById(req.params.id);

		if (!destination) {
			return res.status(404).json({
				success: false,
				message: "Destination not found",
			});
		}

		// Increment view count
		destination.viewCount += 1;
		await destination.save();

		res.json({
			success: true,
			data: destination,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Create destination (Admin only - add auth middleware in production)
router.post("/", async (req, res) => {
	try {
		const destination = await Destination.create(req.body);

		res.status(201).json({
			success: true,
			data: destination,
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

// Update destination (Admin only)
router.put("/:id", async (req, res) => {
	try {
		const destination = await Destination.findByIdAndUpdate(
			req.params.id,
			req.body,
			{ new: true, runValidators: true },
		);

		if (!destination) {
			return res.status(404).json({
				success: false,
				message: "Destination not found",
			});
		}

		res.json({
			success: true,
			data: destination,
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
