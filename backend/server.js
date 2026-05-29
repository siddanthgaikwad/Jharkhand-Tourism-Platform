const express = require("express");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use("/uploads", express.static(uploadsDir));

// Middleware
app.use(helmet());
app.use(
	cors({
		origin: process.env.FRONTEND_URL || "http://localhost:3000",
		credentials: true,
	}),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Rate limiting
const limiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 300, // limit each IP to 300 requests per windowMs
	standardHeaders: true,
	legacyHeaders: false,
});
app.use("/api/", limiter);

// Routes
app.use("/api/destinations", require("./routes/destinations"));
app.use("/api/site-settings", require("./routes/siteSettings"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/marketplace", require("./routes/marketplace"));
app.use("/api/itinerary", require("./routes/itinerary"));
app.use("/api/chatbot", require("./routes/chatbot"));
app.use("/api/feedback", require("./routes/feedback"));
app.use("/api/contact", require("./routes/contact"));
app.use("/api/analytics", require("./routes/analytics"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/vendor", require("./routes/vendor"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/reviews", require("./routes/reviews"));

// Health check
app.get("/api/health", (req, res) => {
	res.json({ status: "OK", message: "Jharkhand Tourism API is running" });
});

// Error handling middleware
app.use((err, req, res, next) => {
	console.error(err.stack);
	res.status(err.status || 500).json({
		success: false,
		message: err.message || "Internal Server Error",
		...(process.env.NODE_ENV === "development" && { stack: err.stack }),
	});
});

// 404 handler
app.use((req, res) => {
	res.status(404).json({
		success: false,
		message: "Route not found",
	});
});

// MongoDB Connection
mongoose
	.connect(process.env.MONGODB_URI)
	.then(() => {
		console.log("✅ MongoDB Connected Successfully");
	})
	.catch((err) => {
		console.error("❌ MongoDB Connection Error:", err.message);
		process.exit(1);
	});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
	console.log(`🚀 Server running on port ${PORT}`);
	console.log(`📍 Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;
