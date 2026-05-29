const express = require("express");
const router = express.Router();
const ContactMessage = require("../models/ContactMessage");

router.post("/", async (req, res) => {
	try {
		const { name, email, phone, subject, message } = req.body;
		if (!name || !email || !subject || !message) {
			return res.status(400).json({
				success: false,
				message: "Name, email, subject, and message are required.",
			});
		}
		const doc = await ContactMessage.create({
			name: String(name).trim(),
			email: String(email).trim(),
			phone: phone != null && String(phone).trim() ? String(phone).trim() : undefined,
			subject: String(subject).trim(),
			message: String(message).trim(),
		});
		res.status(201).json({
			success: true,
			message: "Thank you — we have received your message.",
			data: { id: doc._id },
		});
	} catch (error) {
		res.status(400).json({ success: false, message: error.message });
	}
});

module.exports = router;
