import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
	FaMapMarkerAlt,
	FaCamera,
	FaStar,
	FaSearch,
	FaFilter,
} from "react-icons/fa";
import { apiFetch } from "../services/api";

const DEFAULT_HERO_IMG =
	"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=80";

function mapDestination(d) {
	const img =
		Array.isArray(d.images) && d.images[0]?.url
			? d.images[0].url
			: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80";
	const rating =
		d.rating?.average != null
			? Math.round(d.rating.average * 10) / 10
			: 0;
	let bestTime = "—";
	if (d.bestTimeToVisit?.season) {
		bestTime = d.bestTimeToVisit.season;
	} else if (
		Array.isArray(d.bestTimeToVisit?.months) &&
		d.bestTimeToVisit.months.length
	) {
		bestTime = d.bestTimeToVisit.months.join(", ");
	}
	const distance =
		d.distance?.fromRanchi ||
		d.location?.district ||
		(d.location?.address ? `Near ${d.location.address}` : "Jharkhand");
	const rawId = d._id ?? d.id;
	return {
		id: rawId != null ? String(rawId) : "",
		name: d.name,
		category: d.category,
		description: d.description,
		image: img,
		rating,
		bestTime,
		activities: Array.isArray(d.activities) ? d.activities : [],
		distance,
	};
}

const Destinations = () => {
	const location = useLocation();
	const navigate = useNavigate();
	const [searchTerm, setSearchTerm] = useState(() => new URLSearchParams(location.search).get("search") || "");
	useEffect(() => { setSearchTerm(new URLSearchParams(location.search).get("search") || ""); }, [location.search]);
	const [selectedCategory, setSelectedCategory] = useState("all");
	const [destinations, setDestinations] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [heroTitle, setHeroTitle] = useState("Explore Destinations");
	const [heroSubtitle, setHeroSubtitle] = useState(
		"Discover the natural wonders and cultural treasures of Jharkhand",
	);
	const [heroImage, setHeroImage] = useState(DEFAULT_HERO_IMG);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			setLoading(true);
			setError("");
			try {
				const [settingsJson, destJson] = await Promise.all([
					apiFetch("/site-settings/public", { skipAuth: true }),
					apiFetch("/destinations", { skipAuth: true }),
				]);
				if (cancelled) return;
				const s = settingsJson.data;
				if (s?.destinationsHeroTitle) setHeroTitle(s.destinationsHeroTitle);
				if (s?.destinationsHeroSubtitle) setHeroSubtitle(s.destinationsHeroSubtitle);
				if (s?.destinationsHeroImageUrl) setHeroImage(s.destinationsHeroImageUrl);
				const raw = destJson.data || [];
				setDestinations(raw.map(mapDestination));
			} catch (e) {
				if (!cancelled) {
					setError(e.message || "Could not load destinations.");
					setDestinations([]);
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	// Old share links: /destinations#dest-<id> → /destinations/<id>
	useEffect(() => {
		const raw = (location.hash || "").trim();
		const m = /^#dest-(.+)$/.exec(raw);
		if (!m || !m[1]) return;
		navigate(`/destinations/${m[1]}`, { replace: true });
	}, [location.hash, navigate]);

	const categories = [
		"all",
		...Array.from(new Set(destinations.map((d) => d.category))).sort(),
	];

	const filteredDestinations = destinations.filter((dest) => {
		const matchesSearch = dest.name
			.toLowerCase()
			.includes(searchTerm.toLowerCase());
		const matchesCategory =
			selectedCategory === "all" || dest.category === selectedCategory;
		return matchesSearch && matchesCategory;
	});

	return (
		<div className="min-h-screen pt-20">
			<section
				className="relative h-96 flex items-center justify-center"
				style={{
					backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url(${heroImage})`,
					backgroundSize: "cover",
					backgroundPosition: "center",
				}}
			>
				<div className="container mx-auto px-4 text-center text-white">
					<h1 className="font-display text-5xl md:text-6xl font-bold mb-4">
						{heroTitle}
					</h1>
					<p className="text-xl md:text-2xl max-w-3xl mx-auto">{heroSubtitle}</p>
				</div>
			</section>

			<section className="py-8 bg-white shadow-md sticky top-20 z-40">
				<div className="container mx-auto px-4">
					<div className="flex flex-col md:flex-row gap-4 items-center">
						<div className="flex-1 relative">
							<FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
							<input
								type="text"
								placeholder="Search destinations..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
							/>
						</div>

						<div className="flex items-center gap-2 flex-wrap">
							<FaFilter className="text-gray-600" />
							{categories.map((category) => (
								<button
									key={category}
									type="button"
									onClick={() => setSelectedCategory(category)}
									className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
										selectedCategory === category
											? "bg-primary-600 text-white"
											: "bg-gray-100 text-gray-700 hover:bg-gray-200"
									}`}
								>
									{category === "all" ? "All" : category}
								</button>
							))}
						</div>
					</div>
				</div>
			</section>

			<section className="py-12 bg-gray-50">
				<div className="container mx-auto px-4">
					{error && (
						<div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
							{error}
						</div>
					)}

					{loading ? (
						<div className="flex flex-col items-center justify-center py-24 text-gray-600">
							<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4" />
							<p>Loading destinations…</p>
						</div>
					) : (
						<>
							<div className="mb-6">
								<p className="text-gray-600">
									Showing {filteredDestinations.length} of{" "}
									{destinations.length} destinations
								</p>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
								{filteredDestinations.map((destination) => (
									<div
										key={destination.id}
										className="card group cursor-pointer overflow-hidden"
									>
										<div className="relative h-64 overflow-hidden">
											<img
												src={destination.image}
												alt={destination.name}
												className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
											/>
											<div className="absolute top-4 right-4 bg-white px-3 py-1 rounded-full text-sm font-medium text-primary-600">
												{destination.category}
											</div>
											<div className="absolute top-4 left-4 bg-white px-3 py-1 rounded-full flex items-center space-x-1">
												<FaStar className="text-yellow-400" />
												<span className="font-semibold">
													{destination.rating}
												</span>
											</div>
										</div>

										<div className="p-6">
											<h3 className="text-2xl font-display font-bold mb-2">
												{destination.name}
											</h3>
											<p className="text-gray-600 mb-4 line-clamp-3">
												{destination.description}
											</p>

											<div className="space-y-2 mb-4">
												<div className="flex items-center text-sm text-gray-600">
													<FaMapMarkerAlt className="text-primary-600 mr-2 shrink-0" />
													{destination.distance}
												</div>
												<div className="flex items-center text-sm text-gray-600">
													<FaCamera className="text-primary-600 mr-2 shrink-0" />
													Best time: {destination.bestTime}
												</div>
											</div>

											<div className="flex flex-wrap gap-2 mb-4">
												{destination.activities.map((activity, index) => (
													<span
														key={index}
														className="text-xs bg-primary-50 text-primary-600 px-3 py-1 rounded-full"
													>
														{activity}
													</span>
												))}
											</div>

											<Link
												to={`/destinations/${destination.id}`}
												className="block w-full btn btn-primary text-center"
											>
												View details
											</Link>
										</div>
									</div>
								))}
							</div>

							{filteredDestinations.length === 0 && (
								<div className="text-center py-16">
									<p className="text-gray-500 text-lg">
										No destinations found matching your criteria
									</p>
								</div>
							)}
						</>
					)}
				</div>
			</section>
		</div>
	);
};

export default Destinations;
