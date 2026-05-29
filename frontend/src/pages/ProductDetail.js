import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
	FaArrowLeft,
	FaShoppingCart,
	FaMapMarkerAlt,
	FaStar,
	FaExternalLinkAlt,
	FaHeart,
	FaRegHeart,
} from "react-icons/fa";
import { apiFetch } from "../services/api";
import DestinationMapView from "../components/DestinationMapView";
import {
	mapHandicraft,
	mapHomestay,
	mapEvent,
	DEFAULT_MARKETPLACE_IMAGE,
} from "../utils/marketplaceMappers";
import { readCart, cartLineCount, addOrMergeLine } from "../utils/cartStorage";
import { readWishlist, toggleWishlistProduct } from "../utils/wishlistStorage";

function vendorDisplayName(v) {
	if (!v || typeof v !== "object") return "";
	return (
		v.vendorProfile?.businessName?.trim() ||
		v.name?.trim() ||
		""
	);
}

function tabForType(type) {
	if (type === "homestay") return "homestays";
	if (type === "event") return "events";
	return "handicrafts";
}

const ProductDetail = () => {
	const { id } = useParams();
	const navigate = useNavigate();
	const [raw, setRaw] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [toast, setToast] = useState("");
	const [qty, setQty] = useState(1);
	const [nights, setNights] = useState(1);
	const [cart, setCart] = useState(() => readCart());
	const [reviews, setReviews] = useState([]);
	const [reviewsLoading, setReviewsLoading] = useState(false);
	const [reviewsError, setReviewsError] = useState("");
	const [wishlisted, setWishlisted] = useState(() =>
		readWishlist().some((w) => String(w.productId) === String(id)),
	);

	const summary = useMemo(() => {
		if (!raw || !raw.type) return null;
		if (raw.type === "handicraft") return { kind: "handicraft", ...mapHandicraft(raw) };
		if (raw.type === "homestay") return { kind: "homestay", ...mapHomestay(raw) };
		if (raw.type === "event") return { kind: "event", ...mapEvent(raw) };
		return null;
	}, [raw]);

	const vendorName = useMemo(() => {
		if (!raw?.vendor) return "";
		const v = raw.vendor;
		if (typeof v === "object" && v !== null) return vendorDisplayName(v) || raw.artisan?.name || "";
		return raw.artisan?.name || "";
	}, [raw]);

	const lat = raw?.location?.coordinates?.latitude;
	const lng = raw?.location?.coordinates?.longitude;
	const hasMap =
		lat != null &&
		lng != null &&
		Number.isFinite(Number(lat)) &&
		Number.isFinite(Number(lng));
	const googleMapsUrl = hasMap
		? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${Number(lat)},${Number(lng)}`)}`
		: null;

	useEffect(() => {
		const sync = () => setCart(readCart());
		window.addEventListener("jh-cart-updated", sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener("jh-cart-updated", sync);
			window.removeEventListener("storage", sync);
		};
	}, []);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			setLoading(true);
			setError("");
			setRaw(null);
			try {
				const json = await apiFetch(`/marketplace/${id}`, { skipAuth: true });
				const p = json.data;
				if (cancelled) return;
				if (!p || !p._id) {
					setError("Listing not found.");
					setRaw(null);
				} else {
					setRaw(p);
				}
			} catch (e) {
				if (!cancelled) setError(e.message || "Could not load this listing.");
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [id]);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			setReviewsLoading(true);
			setReviewsError("");
			setReviews([]);
			try {
				const json = await apiFetch(`/reviews/product/${id}`, { skipAuth: true });
				if (cancelled) return;
				setReviews(Array.isArray(json.data) ? json.data : []);
			} catch (e) {
				if (!cancelled) {
					setReviewsError(e.message || "Could not load reviews.");
					setReviews([]);
				}
			} finally {
				if (!cancelled) setReviewsLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [id]);

	useEffect(() => {
		setWishlisted(
			readWishlist().some((w) => String(w.productId) === String(id)),
		);
	}, [id]);

	useEffect(() => {
		const sync = () =>
			setWishlisted(
				readWishlist().some((w) => String(w.productId) === String(id)),
			);
		window.addEventListener("jh-wishlist-updated", sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener("jh-wishlist-updated", sync);
			window.removeEventListener("storage", sync);
		};
	}, [id]);

	useEffect(() => {
		if (!toast) return;
		const t = setTimeout(() => setToast(""), 2200);
		return () => clearTimeout(t);
	}, [toast]);

	const cartCount = cartLineCount(cart);

	const addHandicraft = () => {
		if (!summary || summary.kind !== "handicraft") return;
		const max = Math.max(1, summary.stock || 0);
		if (max <= 0) {
			setToast("This item is out of stock.");
			return;
		}
		const q = Math.min(Math.max(1, Number(qty) || 1), max);
		if (!summary.vendorId) {
			setToast("This listing cannot be ordered (missing vendor).");
			return;
		}
		addOrMergeLine({
			productId: summary.id,
			vendorId: summary.vendorId,
			name: summary.name,
			productType: "handicraft",
			unitPrice: summary.price,
			quantity: q,
			image: summary.image,
		});
		setCart(readCart());
		setToast(`${summary.name} added to cart`);
	};

	const addHomestay = () => {
		if (!summary || summary.kind !== "homestay") return;
		const max = Math.max(1, summary.stock || 0);
		if (max <= 0) {
			setToast("No rooms available.");
			return;
		}
		const n = Math.min(Math.max(1, Number(nights) || 1), max);
		if (!summary.vendorId) {
			setToast("This listing cannot be booked (missing vendor).");
			return;
		}
		addOrMergeLine({
			productId: summary.id,
			vendorId: summary.vendorId,
			name: summary.name,
			productType: "homestay",
			unitPrice: summary.pricePerNight,
			quantity: n,
			image: summary.image,
			meta: `${n} night${n > 1 ? "s" : ""}`,
		});
		setCart(readCart());
		setToast(`Homestay booking (${n} night${n > 1 ? "s" : ""}) added`);
	};

	const toggleWishlist = () => {
		if (!summary) return;
		const { added } = toggleWishlistProduct({
			productId: summary.id,
			name: summary.name,
			image: summary.image,
			type: summary.kind,
		});
		setWishlisted(added);
		setToast(added ? "Saved to your wishlist" : "Removed from wishlist");
	};

	const addEvent = () => {
		if (!summary || summary.kind !== "event") return;
		if ((summary.spots || 0) <= 0) {
			setToast("No spots left for this event.");
			return;
		}
		if (!summary.vendorId) {
			setToast("This event cannot be registered (missing vendor).");
			return;
		}
		addOrMergeLine({
			productId: summary.id,
			vendorId: summary.vendorId,
			name: summary.name,
			productType: "event",
			unitPrice: summary.price,
			quantity: 1,
			image: summary.image,
			meta: summary.date,
		});
		setCart(readCart());
		setToast(`Registered for ${summary.name}`);
	};

	if (loading) {
		return (
			<div className="min-h-screen pt-24 pb-16 flex flex-col items-center justify-center text-gray-600">
				<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4" />
				<p>Loading listing…</p>
			</div>
		);
	}

	if (error || !raw || !summary) {
		return (
			<div className="min-h-screen pt-24 pb-16 px-4">
				<div className="max-w-lg mx-auto text-center">
					<p className="text-gray-700 mb-4">{error || "This listing is not available."}</p>
					<button
						type="button"
						onClick={() => navigate("/marketplace")}
						className="btn btn-primary inline-flex items-center gap-2"
					>
						<FaArrowLeft />
						Back to marketplace
					</button>
				</div>
			</div>
		);
	}

	const hero = summary.image || DEFAULT_MARKETPLACE_IMAGE;
	const ratingCount =
		raw?.rating?.count != null ? Number(raw.rating.count) : reviews.length;
	const typeLabel =
		summary.kind === "handicraft"
			? "Handicraft"
			: summary.kind === "homestay"
				? "Homestay"
				: "Event";

	return (
		<div className="min-h-screen pt-20 pb-28 bg-gray-50">
			{toast && (
				<div className="fixed top-24 left-1/2 -translate-x-1/2 z-[60] bg-gray-900 text-white text-sm px-4 py-2 rounded-lg shadow-lg">
					{toast}
				</div>
			)}

			<div className="bg-white border-b border-gray-100">
				<div className="container mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
					<Link
						to="/marketplace"
						state={{ tab: tabForType(raw.type) }}
						className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:text-primary-800"
					>
						<FaArrowLeft />
						Marketplace
					</Link>
					<div className="flex flex-wrap items-center gap-2">
						<button
							type="button"
							onClick={toggleWishlist}
							className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
								wishlisted
									? "border-primary-200 bg-primary-50 text-primary-800"
									: "border-gray-200 bg-white text-gray-700 hover:border-primary-300"
							}`}
							aria-pressed={wishlisted}
							aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
						>
							{wishlisted ? (
								<FaHeart className="text-primary-600" aria-hidden />
							) : (
								<FaRegHeart className="text-gray-500" aria-hidden />
							)}
							Wishlist
						</button>
						<Link
							to="/marketplace/checkout"
							className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:border-primary-300 hover:text-primary-700"
						>
							<FaShoppingCart aria-hidden />
							Cart{cartCount > 0 ? ` (${cartCount})` : ""}
						</Link>
					</div>
				</div>
			</div>

			<section className="relative h-72 md:h-96">
				<img src={hero} alt="" className="absolute inset-0 w-full h-full object-cover" />
				<div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
				<div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">
					<div className="container mx-auto max-w-4xl">
						<span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-white/90 text-primary-800 mb-3">
							{typeLabel}
						</span>
						<h1 className="font-display text-3xl md:text-5xl font-bold text-white drop-shadow-sm">
							{summary.name}
						</h1>
						{vendorName ? (
							<p className="mt-2 text-white/90 text-sm md:text-base">
								{summary.kind === "homestay" ? "Hosted by " : "Offered by "}
								<span className="font-semibold">{vendorName}</span>
							</p>
						) : null}
					</div>
				</div>
			</section>

			<div className="container mx-auto px-4 py-10 max-w-4xl">
				<div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 md:p-8 space-y-8">
					<div className="flex flex-wrap items-start justify-between gap-4">
						<div className="flex flex-wrap items-center gap-2 text-yellow-500">
							<FaStar aria-hidden />
							<span className="text-gray-900 font-semibold text-lg">{summary.rating}</span>
							<span className="text-gray-500 text-sm">
								{ratingCount > 0
									? `(${ratingCount} review${ratingCount === 1 ? "" : "s"})`
									: "(no reviews yet)"}
							</span>
						</div>
						{summary.kind === "handicraft" && (
							<div className="text-right">
								<p className="text-3xl font-bold text-primary-600">
									₹{Number(summary.price || 0).toLocaleString("en-IN")}
								</p>
								<p className="text-sm text-gray-500">
									{summary.stock > 0 ? `${summary.stock} in stock` : "Out of stock"}
								</p>
							</div>
						)}
						{summary.kind === "homestay" && (
							<div className="text-right">
								<p className="text-3xl font-bold text-primary-600">
									₹{Number(summary.pricePerNight || 0).toLocaleString("en-IN")}
									<span className="text-base font-normal text-gray-600"> / night</span>
								</p>
								<p className="text-sm text-gray-500">
									Up to {summary.guests} guests
									{summary.rooms != null ? ` · ${summary.rooms} room(s)` : ""}
								</p>
							</div>
						)}
						{summary.kind === "event" && (
							<div className="text-right">
								<p className="text-3xl font-bold text-primary-600">
									{summary.price > 0
										? `₹${Number(summary.price).toLocaleString("en-IN")}`
										: "Free"}
								</p>
								<p className="text-sm text-gray-500">{summary.spots} spots available</p>
							</div>
						)}
					</div>

					<div>
						<h2 className="font-display font-bold text-xl text-gray-900 mb-2">About</h2>
						<p className="text-gray-700 whitespace-pre-line leading-relaxed">
							{raw.description || "No description provided."}
						</p>
					</div>

					{summary.kind === "handicraft" && (
						<p className="text-sm text-gray-600">
							<span className="font-semibold text-gray-800">Artisan: </span>
							{summary.artisan}
							{summary.category ? (
								<>
									{" "}
									· <span className="font-semibold">Type: </span>
									{summary.category}
								</>
							) : null}
						</p>
					)}

					{summary.kind === "homestay" && summary.amenities?.length > 0 && (
						<div>
							<h3 className="font-semibold text-gray-900 mb-2">Amenities</h3>
							<div className="flex flex-wrap gap-2">
								{summary.amenities
									.filter((a) => a !== "—")
									.map((a, i) => (
										<span
											key={i}
											className="text-xs bg-primary-50 text-primary-700 px-3 py-1 rounded-full"
										>
											{a}
										</span>
									))}
							</div>
						</div>
					)}

					{summary.kind === "event" && (
						<div className="space-y-1 text-gray-700">
							<p>
								<span className="font-semibold">When: </span>
								{summary.date}
							</p>
						</div>
					)}

					<div className="flex items-start gap-2 text-gray-700">
						<FaMapMarkerAlt className="text-primary-600 mt-1 shrink-0" />
						<div>
							<p className="font-semibold text-gray-900">Location</p>
							<p>{summary.location}</p>
							{googleMapsUrl && (
								<a
									href={googleMapsUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline mt-2"
								>
									<FaExternalLinkAlt className="shrink-0" aria-hidden />
									Open in Google Maps
								</a>
							)}
						</div>
					</div>

					{hasMap && (
						<DestinationMapView
							latitude={Number(lat)}
							longitude={Number(lng)}
							title="Location on map"
						/>
					)}

					<div className="border-t border-gray-100 pt-6">
						<h2 className="font-display font-bold text-xl text-gray-900 mb-1">Customer reviews</h2>
						<p className="text-sm text-gray-500 mb-4">
							Ratings from guests who purchased this listing after delivery.
						</p>
						{reviewsLoading && (
							<p className="text-sm text-gray-500 py-4">Loading reviews…</p>
						)}
						{!reviewsLoading && reviewsError && (
							<p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
								{reviewsError}
							</p>
						)}
						{!reviewsLoading && !reviewsError && reviews.length === 0 && (
							<p className="text-sm text-gray-600 py-2">No reviews yet. Be the first after your order arrives.</p>
						)}
						{!reviewsLoading && reviews.length > 0 && (
							<ul className="space-y-4">
								{reviews.map((r) => (
									<li
										key={r.id}
										className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 md:p-5"
									>
										<div className="flex flex-wrap items-center justify-between gap-2 gap-y-1">
											<div className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
												{[1, 2, 3, 4, 5].map((n) => (
													<FaStar
														key={n}
														className={`text-sm ${
															n <= r.rating ? "text-amber-400" : "text-gray-200"
														}`}
														aria-hidden
													/>
												))}
											</div>
											<time
												className="text-xs text-gray-500 tabular-nums"
												dateTime={r.createdAt}
											>
												{r.createdAt
													? new Date(r.createdAt).toLocaleDateString("en-IN", {
															day: "numeric",
															month: "short",
															year: "numeric",
														})
													: ""}
											</time>
										</div>
										<p className="mt-2 text-sm font-semibold text-gray-900">{r.author}</p>
										{r.comment ? (
											<p className="mt-1 text-sm text-gray-700 leading-relaxed whitespace-pre-line">
												{r.comment}
											</p>
										) : (
											<p className="mt-1 text-sm text-gray-500 italic">No written comment.</p>
										)}
										{r.vendorReply ? (
											<div className="mt-3 rounded-lg border border-primary-100 bg-white px-3 py-2.5 text-sm">
												<p className="font-semibold text-primary-800">Vendor reply</p>
												<p className="mt-1 text-gray-700 whitespace-pre-line">{r.vendorReply}</p>
											</div>
										) : null}
									</li>
								))}
							</ul>
						)}
					</div>

					<div className="border-t border-gray-100 pt-6">
						<h3 className="font-semibold text-gray-900 mb-3">Order</h3>
						{summary.kind === "handicraft" && (
							<div className="flex flex-wrap items-center gap-3">
								<label className="text-sm text-gray-600" htmlFor="detail-qty">
									Quantity
								</label>
								<input
									id="detail-qty"
									type="number"
									min={1}
									max={Math.max(1, summary.stock)}
									value={qty}
									onChange={(e) => setQty(e.target.value)}
									className="w-24 border border-gray-300 rounded-lg px-2 py-2 text-sm"
								/>
								<button
									type="button"
									onClick={addHandicraft}
									disabled={summary.stock <= 0}
									className="btn btn-primary disabled:opacity-50"
								>
									<FaShoppingCart className="mr-2" />
									Add to cart
								</button>
							</div>
						)}
						{summary.kind === "homestay" && (
							<div className="flex flex-wrap items-center gap-3">
								<label className="text-sm text-gray-600" htmlFor="detail-nights">
									Nights
								</label>
								<input
									id="detail-nights"
									type="number"
									min={1}
									max={Math.max(1, summary.stock)}
									value={nights}
									onChange={(e) => setNights(e.target.value)}
									className="w-24 border border-gray-300 rounded-lg px-2 py-2 text-sm"
								/>
								<button
									type="button"
									onClick={addHomestay}
									disabled={summary.stock <= 0}
									className="btn btn-primary disabled:opacity-50"
								>
									Book now
								</button>
							</div>
						)}
						{summary.kind === "event" && (
							<button
								type="button"
								onClick={addEvent}
								disabled={summary.spots <= 0}
								className="btn btn-primary disabled:opacity-50"
							>
								Register for event
							</button>
						)}
					</div>
				</div>
			</div>

			{cartCount > 0 && (
				<div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] py-3 px-4">
					<div className="container mx-auto flex flex-wrap items-center justify-between gap-3 max-w-4xl">
						<p className="text-gray-700 text-sm">
							<span className="font-semibold">{cartCount}</span> item(s) in cart
						</p>
						<Link to="/marketplace/checkout" className="btn btn-primary inline-flex items-center">
							<FaShoppingCart className="mr-2" />
							Checkout
						</Link>
					</div>
				</div>
			)}
		</div>
	);
};

export default ProductDetail;
