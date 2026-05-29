const express = require("express");
const router = express.Router();
const Product = require("../models/Product");

// Get all products (handicrafts)
router.get("/products", async (req, res) => {
	try {
		const products = await Product.find({
			type: "handicraft",
			isActive: true,
		})
			.sort("-salesCount")
			.select("-__v");

		res.json({
			success: true,
			count: products.length,
			data: products,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get all homestays
router.get("/homestays", async (req, res) => {
	try {
		const homestays = await Product.find({
			type: "homestay",
			isActive: true,
		})
			.sort("-rating.average")
			.select("-__v");

		res.json({
			success: true,
			count: homestays.length,
			data: homestays,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get all events
router.get("/events", async (req, res) => {
	try {
		const events = await Product.find({
			type: "event",
			isActive: true,
			eventDate: { $gte: new Date() },
		})
			.sort("eventDate")
			.select("-__v");

		res.json({
			success: true,
			count: events.length,
			data: events,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Get single listing (public — active listings only)
router.get("/:id", async (req, res) => {
	try {
		const product = await Product.findOne({
			_id: req.params.id,
			isActive: true,
		}).populate("vendor", "name vendorProfile.businessName");

		if (!product) {
			return res.status(404).json({
				success: false,
				message: "Product not found",
			});
		}

		product.viewCount += 1;
		await product.save();

		res.json({
			success: true,
			data: product,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Create product (Admin/Partner only)
router.post("/", async (req, res) => {
	try {
		const product = await Product.create(req.body);

		res.status(201).json({
			success: true,
			data: product,
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
