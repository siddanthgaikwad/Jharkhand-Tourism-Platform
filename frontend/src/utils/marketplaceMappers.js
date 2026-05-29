export const DEFAULT_MARKETPLACE_IMAGE =
	"https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=800&q=80";

export function mapHandicraft(p) {
	return {
		id: p._id,
		vendorId: p.vendor ? String(p.vendor._id || p.vendor) : "",
		name: p.name,
		artisan: p.artisan?.name || "Local artisan",
		price: p.price,
		stock: p.stock ?? 0,
		image: p.images?.[0]?.url || DEFAULT_MARKETPLACE_IMAGE,
		rating:
			p.rating?.average != null
				? Math.round(p.rating.average * 10) / 10
				: 0,
		description: p.description,
		location:
			p.location?.district ||
			p.location?.address ||
			"Jharkhand",
		category: p.category || "Handicraft",
	};
}

export function mapHomestay(p) {
	return {
		id: p._id,
		vendorId: p.vendor ? String(p.vendor._id || p.vendor) : "",
		name: p.name,
		host: p.artisan?.name || "Host",
		pricePerNight: p.pricePerNight ?? 0,
		stock: p.stock ?? 0,
		image: p.images?.[0]?.url || DEFAULT_MARKETPLACE_IMAGE,
		rating:
			p.rating?.average != null
				? Math.round(p.rating.average * 10) / 10
				: 0,
		amenities:
			Array.isArray(p.amenities) && p.amenities.length
				? p.amenities
				: ["—"],
		location:
			p.location?.district ||
			p.location?.address ||
			"Jharkhand",
		guests: p.maxGuests ?? 2,
		rooms: p.rooms,
	};
}

export function mapEvent(p) {
	const start = p.eventDate ? new Date(p.eventDate) : null;
	const end = p.eventEndDate ? new Date(p.eventEndDate) : null;
	let dateStr = "";
	if (start && !Number.isNaN(start.getTime())) {
		dateStr =
			end && !Number.isNaN(end.getTime()) && end.getTime() !== start.getTime()
				? `${start.toLocaleDateString("en-IN", {
						day: "numeric",
						month: "short",
						year: "numeric",
					})} – ${end.toLocaleDateString("en-IN", {
						day: "numeric",
						month: "short",
						year: "numeric",
					})}`
				: start.toLocaleDateString("en-IN", {
						day: "numeric",
						month: "short",
						year: "numeric",
					});
	} else {
		dateStr = "Date TBA";
	}
	return {
		id: p._id,
		vendorId: p.vendor ? String(p.vendor._id || p.vendor) : "",
		name: p.name,
		date: dateStr,
		eventDateIso: p.eventDate,
		eventEndDateIso: p.eventEndDate,
		image: p.images?.[0]?.url || DEFAULT_MARKETPLACE_IMAGE,
		rating:
			p.rating?.average != null
				? Math.round(p.rating.average * 10) / 10
				: 0,
		price: p.price ?? 0,
		description: p.description,
		location:
			p.location?.district ||
			p.location?.address ||
			"Jharkhand",
		spots: p.spotsAvailable ?? p.stock ?? 0,
	};
}
