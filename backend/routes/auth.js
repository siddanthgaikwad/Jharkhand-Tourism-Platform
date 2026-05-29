const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

function mapUserTypeToRole(userType) {
	if (userType === "tourist") return "user";
	if (userType === "vendor") return "vendor";
	if (userType === "admin") return "admin";
	return "user";
}

function roleToUserType(role) {
	if (role === "user") return "tourist";
	if (role === "vendor") return "vendor";
	if (role === "admin") return "admin";
	return "tourist";
}

function buildUserPayload(user) {
	return {
		id: user._id,
		name: user.name,
		email: user.email,
		role: user.role,
		userType: roleToUserType(user.role),
		phone: user.phone,
		vendorProfile: user.vendorProfile,
		createdAt: user.createdAt,
	};
}

// Update profile (tourist / any logged-in user)
router.put("/profile", protect, async (req, res) => {
	try {
		const { name, phone } = req.body;
		const user = await User.findById(req.user._id);
		if (!user) {
			return res.status(404).json({ success: false, message: "User not found" });
		}
		if (name != null && String(name).trim()) {
			user.name = String(name).trim();
		}
		if (phone !== undefined) {
			user.phone = phone ? String(phone).trim() : undefined;
		}
		await user.save();
		res.json({ success: true, data: { user: buildUserPayload(user) } });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

router.post("/change-password", protect, async (req, res) => {
	try {
		const { currentPassword, newPassword } = req.body;
		if (!currentPassword || !newPassword || String(newPassword).length < 6) {
			return res.status(400).json({
				success: false,
				message: "Current password and new password (min 6 chars) required",
			});
		}
		const user = await User.findById(req.user._id).select("+password");
		if (!user) {
			return res.status(404).json({ success: false, message: "User not found" });
		}
		const ok = await user.comparePassword(currentPassword);
		if (!ok) {
			return res.status(401).json({ success: false, message: "Current password is incorrect" });
		}
		user.password = newPassword;
		await user.save();
		res.json({ success: true, message: "Password updated" });
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

// Register
router.post("/register", async (req, res) => {
	try {
		const { name, email, password, phone, userType, businessName } = req.body;

		if (!name || !email || !password) {
			return res.status(400).json({
				success: false,
				message: "Please provide name, email, and password",
			});
		}

		const existingUser = await User.findOne({ email: email.toLowerCase() });
		if (existingUser) {
			return res.status(400).json({
				success: false,
				message: "User already exists with this email",
			});
		}

		const role = mapUserTypeToRole(userType);
		if (role === "admin") {
			return res.status(403).json({
				success: false,
				message: "Admin accounts cannot be created through public registration.",
			});
		}

		const doc = {
			name,
			email: email.toLowerCase().trim(),
			password,
			phone: phone || undefined,
			role,
		};

		if (role === "vendor") {
			doc.vendorProfile = {
				businessName: businessName || name,
				businessCategory: "Handicrafts",
				businessCategories: ["Handicrafts"],
				description: "",
				bankDetails: {},
				notificationPrefs: {
					emailOrders: true,
					smsUrgent: true,
					lowStock: true,
					reviewAlerts: true,
					monthlyReport: false,
				},
			};
		}

		const user = await User.create(doc);

		const token = jwt.sign(
			{ id: user._id, role: user.role },
			process.env.JWT_SECRET,
			{ expiresIn: process.env.JWT_EXPIRE || "30d" },
		);

		res.status(201).json({
			success: true,
			data: {
				user: buildUserPayload(user),
				token,
			},
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

// Login (role is taken from the account — no client-side "login as" selection)
router.post("/login", async (req, res) => {
	try {
		const { email, password } = req.body;

		if (!email || !password) {
			return res.status(400).json({
				success: false,
				message: "Please provide email and password",
			});
		}

		const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
			"+password",
		);

		if (!user) {
			return res.status(401).json({
				success: false,
				message: "Invalid credentials",
			});
		}

		const isPasswordValid = await user.comparePassword(password);

		if (!isPasswordValid) {
			return res.status(401).json({
				success: false,
				message: "Invalid credentials",
			});
		}

		user.lastLogin = new Date();
		await user.save();

		const token = jwt.sign(
			{ id: user._id, role: user.role },
			process.env.JWT_SECRET,
			{ expiresIn: process.env.JWT_EXPIRE || "30d" },
		);

		res.json({
			success: true,
			data: {
				user: buildUserPayload(user),
				token,
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Current user (requires Bearer token)
router.get("/me", protect, async (req, res) => {
	try {
		const user = await User.findById(req.user._id).select("-password");
		if (!user) {
			return res.status(404).json({ success: false, message: "User not found" });
		}
		res.json({
			success: true,
			data: { user: buildUserPayload(user) },
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
