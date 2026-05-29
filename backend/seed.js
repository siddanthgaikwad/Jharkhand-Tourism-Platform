const mongoose = require("mongoose");
const Destination = require("./models/Destination");
require("dotenv").config();

const destinations = [
	{
		name: "Netarhat",
		category: "Hill Station",
		description:
			"Known as the Queen of Chotanagpur, Netarhat offers breathtaking sunrise and sunset views from its hilltop location at 1128 meters.",
		detailedDescription:
			"Netarhat is a picturesque hill station located in Latehar district. Famous for its stunning sunrise at Magnolia Point and sunset at Netarhat Residential School viewpoint. The place is surrounded by dense forests and offers a cool climate throughout the year.",
		location: {
			address: "Netarhat, Latehar District",
			district: "Latehar",
			coordinates: {
				latitude: 23.4697,
				longitude: 84.2633,
			},
		},
		distance: {
			fromRanchi: "156 km",
			fromPatna: "280 km",
		},
		bestTimeToVisit: {
			months: [
				"October",
				"November",
				"December",
				"January",
				"February",
				"March",
			],
			season: "Winter",
		},
		activities: [
			"Trekking",
			"Photography",
			"Camping",
			"Nature Walk",
			"Bird Watching",
		],
		images: [
			{
				url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80",
				caption: "Sunrise at Netarhat",
			},
		],
		rating: {
			average: 4.8,
			count: 245,
		},
		entryFee: {
			indian: 0,
			foreigner: 0,
			camera: 0,
		},
		facilities: ["Parking", "Restaurants", "Hotels", "Guides Available"],
		nearbyAttractions: [
			{ name: "Lodh Falls", distance: "60 km" },
			{ name: "Betla National Park", distance: "90 km" },
		],
		howToReach: {
			byAir: "Ranchi Airport (156 km) is the nearest airport",
			byRail: "Ranchi Railway Station (156 km) is the nearest railhead",
			byRoad: "Well connected by road from Ranchi via NH-75",
		},
	},
	{
		name: "Betla National Park",
		category: "Wildlife",
		description:
			"One of the first tiger reserves in India, home to tigers, elephants, leopards, and over 174 species of birds.",
		detailedDescription:
			"Betla National Park, also known as Palamau Tiger Reserve, is spread over 1026 sq km. It is one of the earliest tiger reserves established under Project Tiger in 1974. The park features dense forests, grasslands, and several water bodies.",
		location: {
			address: "Betla, Latehar District",
			district: "Latehar",
			coordinates: {
				latitude: 23.8697,
				longitude: 84.1917,
			},
		},
		distance: {
			fromRanchi: "170 km",
			fromPatna: "250 km",
		},
		bestTimeToVisit: {
			months: [
				"November",
				"December",
				"January",
				"February",
				"March",
				"April",
			],
			season: "Winter",
		},
		activities: [
			"Safari",
			"Wildlife Photography",
			"Bird Watching",
			"Nature Walk",
		],
		images: [
			{
				url: "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80",
				caption: "Betla National Park Wildlife",
			},
		],
		rating: {
			average: 4.7,
			count: 189,
		},
		entryFee: {
			indian: 200,
			foreigner: 1000,
			camera: 500,
		},
		timings: {
			opening: "6:00 AM",
			closing: "5:00 PM",
		},
		facilities: ["Safari Booking", "Forest Lodges", "Guides", "Canteen"],
		howToReach: {
			byAir: "Ranchi Airport (170 km)",
			byRail: "Daltonganj Railway Station (25 km)",
			byRoad: "Well connected via NH-75 and NH-99",
		},
	},
	{
		name: "Hundru Falls",
		category: "Waterfall",
		description:
			"A spectacular 98-meter high waterfall on the Subarnarekha River, one of the highest waterfalls in Jharkhand.",
		detailedDescription:
			"Hundru Falls is formed where the Subarnarekha river takes a plunge from a height of 98 meters. During monsoon, the waterfall becomes even more spectacular with increased water flow. The surrounding area is rocky and forested.",
		location: {
			address: "Hundru, Ranchi District",
			district: "Ranchi",
			coordinates: {
				latitude: 23.4395,
				longitude: 85.5983,
			},
		},
		distance: {
			fromRanchi: "45 km",
			fromPatna: "320 km",
		},
		bestTimeToVisit: {
			months: ["July", "August", "September", "October"],
			season: "Monsoon and Post-Monsoon",
		},
		activities: ["Photography", "Picnic", "Nature Walk", "Rock Climbing"],
		images: [
			{
				url: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?w=800&q=80",
				caption: "Hundru Waterfalls",
			},
		],
		rating: {
			average: 4.6,
			count: 312,
		},
		entryFee: {
			indian: 50,
			foreigner: 200,
			camera: 100,
		},
		facilities: [
			"Parking",
			"Food Stalls",
			"Changing Rooms",
			"Safety Rails",
		],
		nearbyAttractions: [
			{ name: "Jonha Falls", distance: "40 km" },
			{ name: "Ranchi Hill", distance: "50 km" },
		],
	},
];

async function seedDatabase() {
	try {
		await mongoose.connect(
			process.env.MONGODB_URI ||
				"mongodb://localhost:27017/jharkhand_tourism",
			{
				useNewUrlParser: true,
				useUnifiedTopology: true,
			},
		);

		console.log("✅ MongoDB Connected");

		// Clear existing data
		await Destination.deleteMany({});
		console.log("🗑️  Cleared existing destinations");

		// Insert new data
		const result = await Destination.insertMany(destinations);
		console.log(`✅ Inserted ${result.length} destinations`);

		console.log("🎉 Database seeding completed successfully!");
		process.exit(0);
	} catch (error) {
		console.error("❌ Error seeding database:", error);
		process.exit(1);
	}
}

seedDatabase();
