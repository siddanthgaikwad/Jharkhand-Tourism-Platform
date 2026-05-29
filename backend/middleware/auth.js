const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.protect = async (req, res, next) => {
	const header = req.headers.authorization;
	if (!header || !header.startsWith("Bearer ")) {
		return res.status(401).json({
			success: false,
			message: "Not authorized — no token",
		});
	}
	try {
		const decoded = jwt.verify(
			header.slice(7),
			process.env.JWT_SECRET,
		);
		const user = await User.findById(decoded.id).select("-password");
		if (!user) {
			return res.status(401).json({
				success: false,
				message: "User not found",
			});
		}
		req.user = user;
		next();
	} catch (err) {
		return res.status(401).json({
			success: false,
			message: "Invalid or expired token",
		});
	}
};

exports.vendorOnly = (req, res, next) => {
	if (req.user.role !== "vendor") {
		return res.status(403).json({
			success: false,
			message: "Vendor access only",
		});
	}
	next();
};

exports.adminOnly = (req, res, next) => {
	if (req.user.role !== "admin") {
		return res.status(403).json({
			success: false,
			message: "Admin access only",
		});
	}
	next();
};
