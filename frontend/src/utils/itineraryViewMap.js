import React from "react";
import {
	FaMapMarkedAlt,
	FaHeart,
	FaMountain,
	FaUtensils,
	FaHotel,
} from "react-icons/fa";

export function activityIconHint(hint) {
	const h = String(hint || "default").toLowerCase();
	switch (h) {
		case "hotel":
			return <FaHotel className="text-primary-600" aria-hidden />;
		case "food":
			return <FaUtensils className="text-primary-600" aria-hidden />;
		case "nature":
			return <FaMountain className="text-primary-600" aria-hidden />;
		case "culture":
			return <FaHeart className="text-primary-600" aria-hidden />;
		case "adventure":
			return <FaMapMarkedAlt className="text-primary-600" aria-hidden />;
		case "spiritual":
			return (
				<span className="text-primary-600 text-xl leading-none" aria-hidden>
					🕉️
				</span>
			);
		case "map":
			return <FaMapMarkedAlt className="text-primary-600" aria-hidden />;
		default:
			return <FaMapMarkedAlt className="text-primary-600" aria-hidden />;
	}
}

/** Map API / Mongoose itinerary document to UI shape (expects dailyPlan). */
export function mapApiItineraryToView(data) {
	const dailyPlan = Array.isArray(data.dailyPlan) ? data.dailyPlan : [];
	return {
		id: data._id,
		title: data.title || "Your Jharkhand trip",
		days: dailyPlan.map((d) => ({
			day: d.day,
			title: d.title || `Day ${d.day}`,
			activities: (Array.isArray(d.activities) ? d.activities : []).map(
				(a) => ({
					time: a.time,
					title: a.title,
					description: a.description,
					icon: activityIconHint(a.iconHint),
				}),
			),
		})),
		estimatedCost: data.estimatedCost || {
			accommodation: 0,
			food: 0,
			transport: 0,
			activities: 0,
			total: 0,
		},
	};
}
