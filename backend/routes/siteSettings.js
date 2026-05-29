const express = require("express");
const router = express.Router();
const SiteSettings = require("../models/SiteSettings");

async function getOrCreateSettings() {
	let doc = await SiteSettings.findOne({ key: "main" });
	if (!doc) {
		doc = await SiteSettings.create({ key: "main" });
	}
	return doc;
}

function mapPublic(doc) {
	return {
		destinationsHeroTitle: doc.destinationsHeroTitle,
		destinationsHeroSubtitle: doc.destinationsHeroSubtitle,
		destinationsHeroImageUrl: doc.destinationsHeroImageUrl,
	};
}

// Public — used by Destinations page hero
router.get("/public", async (req, res) => {
	try {
		const doc = await getOrCreateSettings();
		res.json({ success: true, data: mapPublic(doc) });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

module.exports = router;
