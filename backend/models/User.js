const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true,
			trim: true,
		},
		email: {
			type: String,
			required: true,
			unique: true,
			lowercase: true,
			trim: true,
		},
		password: {
			type: String,
			required: true,
			minlength: 6,
			select: false,
		},
		phone: String,
		role: {
			type: String,
			enum: ["user", "vendor", "admin"],
			default: "user",
		},
		vendorProfile: {
			businessName: String,
			/** @deprecated use businessCategories — kept for older records */
			businessCategory: { type: String, default: "Handicrafts" },
			businessCategories: {
				type: [String],
				default: undefined,
			},
			description: { type: String, default: "" },
			bankDetails: {
				bankName: String,
				accountNumber: String,
				ifsc: String,
				upi: String,
			},
			notificationPrefs: {
				emailOrders: { type: Boolean, default: true },
				smsUrgent: { type: Boolean, default: true },
				lowStock: { type: Boolean, default: true },
				reviewAlerts: { type: Boolean, default: true },
				monthlyReport: { type: Boolean, default: false },
			},
		},
		profilePicture: String,
		preferences: {
			interests: [String],
			budget: String,
			language: {
				type: String,
				default: "en",
			},
		},
		savedDestinations: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "Destination",
			},
		],
		savedItineraries: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "Itinerary",
			},
		],
		bookings: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "Booking",
			},
		],
		isVerified: {
			type: Boolean,
			default: false,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		lastLogin: Date,
	},
	{
		timestamps: true,
	},
);

// Hash password before saving
userSchema.pre("save", async function (next) {
	if (!this.isModified("password")) {
		return next();
	}
	this.password = await bcrypt.hash(this.password, 10);
	next();
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
	return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
