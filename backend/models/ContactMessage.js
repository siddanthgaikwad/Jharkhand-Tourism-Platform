const mongoose = require("mongoose");

const contactMessageSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true, maxlength: 200 },
		email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
		phone: { type: String, trim: true, maxlength: 50 },
		subject: { type: String, required: true, trim: true, maxlength: 80 },
		message: { type: String, required: true, trim: true, maxlength: 10000 },
		read: { type: Boolean, default: false },
	},
	{ timestamps: true },
);

contactMessageSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ContactMessage", contactMessageSchema);
