const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const router = express.Router();
const Itinerary = require("../models/Itinerary");
const Destination = require("../models/Destination");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { generateItineraryWithGemini } = require("../services/geminiItinerary");
const { generateItineraryWithGroq } = require("../services/groqItinerary");

/** Attach tourist user when Bearer token is valid (optional for POST /generate). */
async function getOptionalTouristUser(req) {
	const header = req.headers.authorization;
	if (!header || !header.startsWith("Bearer ")) return null;
	try {
		const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
		const user = await User.findById(decoded.id).select("_id role");
		if (!user || user.role !== "user") return null;
		return user;
	} catch {
		return null;
	}
}

function clampInt(n, min, max, fallback) {
	const v = Math.floor(Number(n));
	if (!Number.isFinite(v)) return fallback;
	return Math.min(max, Math.max(min, v));
}

// Generate: (1) Gemini if GEMINI_API_KEY, else (2) Groq if GROQ_API_KEY, else (3) DB template
router.post("/generate", async (req, res) => {
	try {
		const { days: rawDays, travelers: rawT, budget, interests, startDate } =
			req.body;

		const days = clampInt(rawDays, 1, 10, 3);
		const travelers = clampInt(rawT, 1, 20, 2);

		if (!budget || !interests || interests.length === 0) {
			return res.status(400).json({
				success: false,
				message: "Missing required fields",
			});
		}

		if (!["low", "medium", "high"].includes(budget)) {
			return res.status(400).json({
				success: false,
				message: "Invalid budget",
			});
		}

		const planParams = {
			days,
			travelers,
			budget,
			interests,
			startDate,
		};

		let itinerary;
		let aiSource = null;

		if (process.env.GEMINI_API_KEY && String(process.env.GEMINI_API_KEY).trim()) {
			try {
				const geminiPlan = await generateItineraryWithGemini(planParams);
				itinerary = {
					title: geminiPlan.title,
					days,
					travelers,
					budget,
					interests,
					startDate: startDate ? new Date(startDate) : undefined,
					dailyPlan: geminiPlan.dailyPlan,
					destinations: [],
					estimatedCost: geminiPlan.estimatedCost,
				};
				aiSource = "gemini";
			} catch (err) {
				console.warn("[itinerary] Gemini failed:", err.message);
			}
		}

		if (
			!itinerary &&
			process.env.GROQ_API_KEY &&
			String(process.env.GROQ_API_KEY).trim()
		) {
			try {
				const groqPlan = await generateItineraryWithGroq(planParams);
				itinerary = {
					title: groqPlan.title,
					days,
					travelers,
					budget,
					interests,
					startDate: startDate ? new Date(startDate) : undefined,
					dailyPlan: groqPlan.dailyPlan,
					destinations: [],
					estimatedCost: groqPlan.estimatedCost,
				};
				aiSource = "groq";
			} catch (err) {
				console.warn("[itinerary] Groq failed:", err.message);
			}
		}

		if (!itinerary) {
			const destinations = await Destination.find({ isActive: true })
				.sort("-rating.average")
				.limit(30)
				.lean();

			const interestDestinations = await Destination.find({
				isActive: true,
				$or: interests.map((interest) => ({
					activities: new RegExp(interest, "i"),
				})),
			})
				.limit(days * 2)
				.sort("-rating.average");

			itinerary = generateItineraryLogic(
				days,
				travelers,
				budget,
				interests,
				interestDestinations.length ? interestDestinations : destinations,
				startDate,
			);
			aiSource = "template";
		}

		if (aiSource) {
			console.log(`[itinerary] Generated via ${aiSource}`);
		}

		const tourist = await getOptionalTouristUser(req);
		const savedItinerary = await Itinerary.create({
			...itinerary,
			generatedBy: "ai",
			...(tourist ? { userId: tourist._id } : {}),
		});

		res.json({
			success: true,
			data: savedItinerary,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Helper function to generate itinerary logic
function generateItineraryLogic(
	days,
	travelers,
	budget,
	interests,
	destinations,
	startDate,
) {
	const title = `${days}-Day Jharkhand ${interests[0] === "nature" ? "Nature" : "Cultural"} Adventure`;

	// Budget multipliers
	const budgetMultiplier = {
		low: 0.7,
		medium: 1,
		high: 1.5,
	};

	const baseCosts = {
		accommodation: 2000 * days * budgetMultiplier[budget],
		food: 1500 * days * travelers * budgetMultiplier[budget],
		transport: 1000 * days * budgetMultiplier[budget],
		activities: 800 * days * travelers * budgetMultiplier[budget],
	};

	const dailyPlan = [];

	for (let i = 1; i <= days; i++) {
		dailyPlan.push({
			day: i,
			title: i === 1 ? "Arrival & Exploration" : `Day ${i} Adventure`,
			activities: [
				{
					time: "09:00 AM",
					title: destinations[i - 1]?.name || "Local Exploration",
					description:
						destinations[i - 1]?.description ||
						"Discover local attractions",
					location:
						destinations[i - 1]?.location?.district || "Jharkhand",
					estimatedCost: 500,
					duration: "3 hours",
				},
				{
					time: "01:00 PM",
					title: "Traditional Lunch",
					description: "Experience authentic Jharkhand cuisine",
					estimatedCost: 400 * travelers,
					duration: "1 hour",
				},
				{
					time: "03:00 PM",
					title: interests.includes("culture")
						? "Cultural Experience"
						: "Nature Walk",
					description: interests.includes("culture")
						? "Visit tribal village"
						: "Scenic nature trail",
					estimatedCost: 300,
					duration: "2 hours",
				},
			],
		});
	}

	return {
		title,
		days,
		travelers,
		budget,
		interests,
		startDate,
		dailyPlan,
		destinations: destinations.slice(0, days).map((d) => d._id),
		estimatedCost: {
			...baseCosts,
			total: Object.values(baseCosts).reduce((a, b) => a + b, 0),
		},
	};
}

// List itineraries for the logged-in tourist
router.get("/my", protect, async (req, res) => {
	try {
		if (req.user.role !== "user") {
			return res.json({ success: true, data: [] });
		}
		const itineraries = await Itinerary.find({ userId: req.user._id })
			.populate("destinations", "name category images")
			.sort("-createdAt")
			.limit(50);

		res.json({
			success: true,
			data: itineraries,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Link an existing plan to the logged-in tourist (e.g. guest generated then signs in)
router.put("/:id/assign", protect, async (req, res) => {
	try {
		if (req.user.role !== "user") {
			return res.status(403).json({
				success: false,
				message: "Only tourist accounts can save plans to their profile",
			});
		}
		const { id } = req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({ success: false, message: "Invalid id" });
		}
		const itinerary = await Itinerary.findById(id);
		if (!itinerary) {
			return res.status(404).json({ success: false, message: "Itinerary not found" });
		}
		if (
			itinerary.userId &&
			String(itinerary.userId) !== String(req.user._id)
		) {
			return res.status(403).json({
				success: false,
				message: "This plan belongs to another account",
			});
		}
		itinerary.userId = req.user._id;
		await itinerary.save();

		const populated = await Itinerary.findById(itinerary._id).populate(
			"destinations",
			"name category images location",
		);

		res.json({
			success: true,
			data: populated,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Save itinerary
router.post("/save", async (req, res) => {
	try {
		const itinerary = await Itinerary.create(req.body);

		res.status(201).json({
			success: true,
			data: itinerary,
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

// Get single itinerary (public — shareable link)
router.get("/:id", async (req, res) => {
	try {
		const { id } = req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid itinerary id",
			});
		}
		const itinerary = await Itinerary.findById(id).populate(
			"destinations",
			"name category images location",
		);

		if (!itinerary) {
			return res.status(404).json({
				success: false,
				message: "Itinerary not found",
			});
		}

		res.json({
			success: true,
			data: itinerary,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
