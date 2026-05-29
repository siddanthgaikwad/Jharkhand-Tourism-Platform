import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
	FaArrowLeft,
	FaMapMarkerAlt,
	FaStar,
	FaCamera,
	FaClock,
	FaRupeeSign,
	FaPlane,
	FaTrain,
	FaBus,
	FaListUl,
	FaCompass,
	FaExternalLinkAlt,
} from "react-icons/fa";
import { apiFetch } from "../services/api";
import DestinationMapView from "../components/DestinationMapView";

const PLACEHOLDER_IMG =
	"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80";

function formatBestTime(d) {
	if (!d?.bestTimeToVisit) return "—";
	if (d.bestTimeToVisit.season) return d.bestTimeToVisit.season;
	if (
		Array.isArray(d.bestTimeToVisit.months) &&
		d.bestTimeToVisit.months.length
	) {
		return d.bestTimeToVisit.months.join(", ");
	}
	return "—";
}

const DestinationDetail = () => {
	const { id } = useParams();
	const navigate = useNavigate();
	const [destination, setDestination] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		if (!id) {
			setLoading(false);
			setError("Invalid link.");
			return;
		}
		let cancelled = false;
		(async () => {
			setLoading(true);
			setError("");
			try {
				const json = await apiFetch(`/destinations/${id}`, {
					skipAuth: true,
				});
				if (cancelled) return;
				setDestination(json.data || null);
				if (!json.data) setError("Destination not found.");
			} catch (e) {
				if (!cancelled) {
					setDestination(null);
					setError(e.message || "Could not load this destination.");
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [id]);

	const heroImage =
		Array.isArray(destination?.images) && destination.images[0]?.url
			? destination.images[0].url
			: PLACEHOLDER_IMG;

	const ratingAvg =
		destination?.rating?.average != null
			? Math.round(destination.rating.average * 10) / 10
			: 0;

	const locationLine =
		destination?.distance?.fromRanchi ||
		destination?.location?.district ||
		destination?.location?.address ||
		"Jharkhand";

	const locationDisplay =
		destination?.location?.placeName ||
		destination?.location?.address ||
		destination?.location?.district ||
		locationLine;

	const mapLat = destination?.location?.coordinates?.latitude;
	const mapLng = destination?.location?.coordinates?.longitude;
	const hasMapCoords =
		mapLat != null &&
		mapLng != null &&
		Number.isFinite(Number(mapLat)) &&
		Number.isFinite(Number(mapLng));
	const googleMapsUrl = hasMapCoords
		? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${Number(mapLat)},${Number(mapLng)}`)}`
		: null;

	if (loading) {
		return (
			<div className="min-h-screen pt-24 pb-16 flex flex-col items-center justify-center text-gray-600">
				<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4" />
				<p>Loading destination…</p>
			</div>
		);
	}

	if (error || !destination) {
		return (
			<div className="min-h-screen pt-24 pb-16">
				<div className="container mx-auto px-4 max-w-2xl text-center">
					<p className="text-gray-700 mb-6">{error || "Not found."}</p>
					<button
						type="button"
						onClick={() => navigate("/destinations")}
						className="btn btn-primary"
					>
						Back to destinations
					</button>
				</div>
			</div>
		);
	}

	const gallery =
		Array.isArray(destination.images) && destination.images.length > 1
			? destination.images.slice(1)
			: [];

	return (
		<div className="min-h-screen pt-20 pb-16">
			<div className="container mx-auto px-4 mb-6">
				<Link
					to="/destinations"
					className="inline-flex items-center gap-2 text-primary-600 font-medium hover:text-primary-700"
				>
					<FaArrowLeft className="shrink-0" />
					All destinations
				</Link>
			</div>

			<section
				className="relative h-[22rem] md:h-[28rem] flex items-end"
				style={{
					backgroundImage: `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.65)), url(${heroImage})`,
					backgroundSize: "cover",
					backgroundPosition: "center",
				}}
			>
				<div className="container mx-auto px-4 pb-10 text-white w-full">
					<span className="inline-block bg-white/20 backdrop-blur px-3 py-1 rounded-full text-sm font-medium mb-3">
						{destination.category}
					</span>
					<h1 className="font-display text-4xl md:text-5xl font-bold mb-3">
						{destination.name}
					</h1>
					<div className="flex flex-wrap items-center gap-4 text-sm md:text-base">
						<span className="inline-flex items-center gap-1 bg-white/15 px-3 py-1 rounded-full">
							<FaStar className="text-yellow-300" />
							{ratingAvg}{" "}
							{destination.rating?.count != null
								? `(${destination.rating.count} reviews)`
								: ""}
						</span>
						<span className="inline-flex items-center gap-2">
							<FaMapMarkerAlt className="text-primary-200 shrink-0" />
							{locationLine}
						</span>
					</div>
				</div>
			</section>

			<div className="container mx-auto px-4 py-12 max-w-4xl">
				<div className="prose prose-lg max-w-none">
					<p className="text-gray-700 text-lg leading-relaxed whitespace-pre-line">
						{destination.description}
					</p>
					{destination.detailedDescription ? (
						<div className="mt-8 pt-8 border-t border-gray-200">
							<h2 className="font-display text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
								<FaCompass className="text-primary-600" />
								About this place
							</h2>
							<p className="text-gray-700 leading-relaxed whitespace-pre-line">
								{destination.detailedDescription}
							</p>
						</div>
					) : null}
				</div>

				<div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
					<div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
						<h3 className="font-display font-bold text-lg text-gray-900 mb-3 flex items-center gap-2">
							<FaCamera className="text-primary-600" />
							Best time to visit
						</h3>
						<p className="text-gray-600">{formatBestTime(destination)}</p>
					</div>
					<div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
						<h3 className="font-display font-bold text-lg text-gray-900 mb-3 flex items-center gap-2">
							<FaMapMarkerAlt className="text-primary-600" />
							Location
						</h3>
						<p className="text-gray-700 leading-relaxed">{locationDisplay}</p>
						{googleMapsUrl && (
							<a
								href={googleMapsUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:text-primary-800 underline-offset-2 hover:underline"
							>
								<FaExternalLinkAlt className="shrink-0" aria-hidden />
								Open in Google Maps
							</a>
						)}
					</div>
					{(destination.timings?.opening || destination.timings?.closing) && (
						<div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
							<h3 className="font-display font-bold text-lg text-gray-900 mb-3 flex items-center gap-2">
								<FaClock className="text-primary-600" />
								Timings
							</h3>
							<p className="text-gray-600">
								{destination.timings?.opening || "—"} —{" "}
								{destination.timings?.closing || "—"}
							</p>
						</div>
					)}
					{(destination.entryFee?.indian != null ||
						destination.entryFee?.foreigner != null) && (
						<div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
							<h3 className="font-display font-bold text-lg text-gray-900 mb-3 flex items-center gap-2">
								<FaRupeeSign className="text-primary-600" />
								Entry fee
							</h3>
							<ul className="text-gray-600 space-y-1 text-sm">
								{destination.entryFee?.indian != null && (
									<li>Indian nationals: ₹{destination.entryFee.indian}</li>
								)}
								{destination.entryFee?.foreigner != null && (
									<li>Foreign visitors: ₹{destination.entryFee.foreigner}</li>
								)}
								{destination.entryFee?.camera != null && (
									<li>Camera: ₹{destination.entryFee.camera}</li>
								)}
							</ul>
						</div>
					)}
				</div>

				{destination.location?.coordinates?.latitude != null &&
					destination.location?.coordinates?.longitude != null && (
						<div className="mt-10 bg-white rounded-xl shadow-md p-6 border border-gray-100">
							<DestinationMapView
								latitude={destination.location.coordinates.latitude}
								longitude={destination.location.coordinates.longitude}
								title="Map"
							/>
						</div>
					)}

				{Array.isArray(destination.activities) && destination.activities.length > 0 && (
					<div className="mt-10">
						<h3 className="font-display font-bold text-xl text-gray-900 mb-4 flex items-center gap-2">
							<FaListUl className="text-primary-600" />
							Activities
						</h3>
						<div className="flex flex-wrap gap-2">
							{destination.activities.map((a, i) => (
								<span
									key={i}
									className="text-sm bg-primary-50 text-primary-700 px-4 py-2 rounded-full"
								>
									{a}
								</span>
							))}
						</div>
					</div>
				)}

				{Array.isArray(destination.facilities) && destination.facilities.length > 0 && (
					<div className="mt-10">
						<h3 className="font-display font-bold text-xl text-gray-900 mb-4">
							Facilities
						</h3>
						<ul className="list-disc list-inside text-gray-600 space-y-1">
							{destination.facilities.map((f, i) => (
								<li key={i}>{f}</li>
							))}
						</ul>
					</div>
				)}

				{(destination.howToReach?.byAir ||
					destination.howToReach?.byRail ||
					destination.howToReach?.byRoad) && (
					<div className="mt-10">
						<h3 className="font-display font-bold text-xl text-gray-900 mb-4">
							How to reach
						</h3>
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							{destination.howToReach?.byAir && (
								<div className="bg-gray-50 rounded-lg p-4">
									<FaPlane className="text-primary-600 mb-2" />
									<p className="font-semibold text-gray-900 text-sm mb-1">By air</p>
									<p className="text-gray-600 text-sm">{destination.howToReach.byAir}</p>
								</div>
							)}
							{destination.howToReach?.byRail && (
								<div className="bg-gray-50 rounded-lg p-4">
									<FaTrain className="text-primary-600 mb-2" />
									<p className="font-semibold text-gray-900 text-sm mb-1">By rail</p>
									<p className="text-gray-600 text-sm">{destination.howToReach.byRail}</p>
								</div>
							)}
							{destination.howToReach?.byRoad && (
								<div className="bg-gray-50 rounded-lg p-4">
									<FaBus className="text-primary-600 mb-2" />
									<p className="font-semibold text-gray-900 text-sm mb-1">By road</p>
									<p className="text-gray-600 text-sm">{destination.howToReach.byRoad}</p>
								</div>
							)}
						</div>
					</div>
				)}

				{Array.isArray(destination.nearbyAttractions) &&
					destination.nearbyAttractions.length > 0 && (
						<div className="mt-10">
							<h3 className="font-display font-bold text-xl text-gray-900 mb-4">
								Nearby attractions
							</h3>
							<ul className="space-y-2">
								{destination.nearbyAttractions.map((n, i) => (
									<li
										key={i}
										className="flex justify-between gap-4 border-b border-gray-100 pb-2 text-gray-700"
									>
										<span>{n.name}</span>
										{n.distance && (
											<span className="text-gray-500 text-sm shrink-0">{n.distance}</span>
										)}
									</li>
								))}
							</ul>
						</div>
					)}

				{gallery.length > 0 && (
					<div className="mt-12">
						<h3 className="font-display font-bold text-xl text-gray-900 mb-4">
							Gallery
						</h3>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							{gallery.map((img, i) => (
								<figure key={i} className="rounded-xl overflow-hidden shadow-md bg-gray-100">
									<img
										src={img.url}
										alt={img.caption || `${destination.name} — photo ${i + 2}`}
										className="w-full h-56 object-cover"
									/>
									{img.caption && (
										<figcaption className="text-sm text-gray-600 px-3 py-2">
											{img.caption}
										</figcaption>
									)}
								</figure>
							))}
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default DestinationDetail;
