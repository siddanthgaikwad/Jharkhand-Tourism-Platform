import React, { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
	FaShoppingBag,
	FaHome,
	FaCalendar,
	FaStar,
	FaHeart,
	FaRegHeart,
	FaShoppingCart,
	FaMapMarkerAlt,
} from "react-icons/fa";
import { apiFetch } from "../services/api";
import {
	readCart,
	cartLineCount,
	addOrMergeLine,
} from "../utils/cartStorage";
import {
	readWishlist,
	toggleWishlistProduct,
} from "../utils/wishlistStorage";
import {
	mapHandicraft,
	mapHomestay,
	mapEvent,
} from "../utils/marketplaceMappers";

const Marketplace = () => {
	const location = useLocation();
	const [activeTab, setActiveTab] = useState("handicrafts");
	const [cart, setCart] = useState(() => readCart());
	const [handicrafts, setHandicrafts] = useState([]);
	const [homestays, setHomestays] = useState([]);
	const [events, setEvents] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [toast, setToast] = useState("");
	const [qtyById, setQtyById] = useState({});
	const [nightsById, setNightsById] = useState({});
	const [wishlistedIds, setWishlistedIds] = useState(() => {
		try {
			return new Set(readWishlist().map((w) => String(w.productId)));
		} catch {
			return new Set();
		}
	});

	const fetchPath = useMemo(() => {
		if (activeTab === "handicrafts") return "/marketplace/products";
		if (activeTab === "homestays") return "/marketplace/homestays";
		return "/marketplace/events";
	}, [activeTab]);

	useEffect(() => {
		const tab = location.state?.tab;
		if (tab === "handicrafts" || tab === "homestays" || tab === "events") {
			setActiveTab(tab);
		}
	}, [location.state]);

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
		const syncWish = () =>
			setWishlistedIds(new Set(readWishlist().map((w) => String(w.productId))));
		window.addEventListener("jh-wishlist-updated", syncWish);
		window.addEventListener("storage", syncWish);
		return () => {
			window.removeEventListener("jh-wishlist-updated", syncWish);
			window.removeEventListener("storage", syncWish);
		};
	}, []);

	useEffect(() => {
		let cancelled = false;

		async function load() {
			setLoading(true);
			setError("");
			try {
				const json = await apiFetch(fetchPath, { skipAuth: true });
				const raw = json.data || [];
				if (cancelled) return;

				if (activeTab === "handicrafts") {
					setHandicrafts(raw.map(mapHandicraft));
				} else if (activeTab === "homestays") {
					setHomestays(raw.map(mapHomestay));
				} else {
					setEvents(raw.map(mapEvent));
				}
			} catch (e) {
				if (!cancelled) {
					setError(
						e.message ||
							"Could not load listings. Is the API running?",
					);
					if (activeTab === "handicrafts") setHandicrafts([]);
					else if (activeTab === "homestays") setHomestays([]);
					else setEvents([]);
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		}

		load();
		return () => {
			cancelled = true;
		};
	}, [fetchPath, activeTab]);

	useEffect(() => {
		if (!toast) return;
		const t = setTimeout(() => setToast(""), 2200);
		return () => clearTimeout(t);
	}, [toast]);

	const cartCount = cartLineCount(cart);

	const toggleWishlistHandicraft = (item, e) => {
		e.preventDefault();
		e.stopPropagation();
		const { added } = toggleWishlistProduct({
			productId: item.id,
			name: item.name,
			image: item.image,
			type: "handicraft",
		});
		setWishlistedIds(new Set(readWishlist().map((w) => String(w.productId))));
		setToast(added ? "Saved to your wishlist" : "Removed from wishlist");
	};

	const addHandicraft = (item) => {
		const max = Math.max(1, item.stock || 0);
		if (max <= 0) {
			setToast("This item is out of stock.");
			return;
		}
		const raw = qtyById[item.id] ?? 1;
		const qty = Math.min(Math.max(1, Number(raw) || 1), max);
		if (!item.vendorId) {
			setToast("This listing cannot be ordered (missing vendor).");
			return;
		}
		addOrMergeLine({
			productId: item.id,
			vendorId: item.vendorId,
			name: item.name,
			productType: "handicraft",
			unitPrice: item.price,
			quantity: qty,
			image: item.image,
		});
		setCart(readCart());
		setToast(`${item.name} added to cart`);
	};

	const addHomestay = (h) => {
		const max = Math.max(1, h.stock || 0);
		if (max <= 0) {
			setToast("No rooms available.");
			return;
		}
		const raw = nightsById[h.id] ?? 1;
		const nights = Math.min(Math.max(1, Number(raw) || 1), max);
		if (!h.vendorId) {
			setToast("This listing cannot be booked (missing vendor).");
			return;
		}
		addOrMergeLine({
			productId: h.id,
			vendorId: h.vendorId,
			name: h.name,
			productType: "homestay",
			unitPrice: h.pricePerNight,
			quantity: nights,
			image: h.image,
			meta: `${nights} night${nights > 1 ? "s" : ""}`,
		});
		setCart(readCart());
		setToast(`Homestay booking (${nights} night${nights > 1 ? "s" : ""}) added`);
	};

	const addEvent = (ev) => {
		if ((ev.spots || 0) <= 0) {
			setToast("No spots left for this event.");
			return;
		}
		if (!ev.vendorId) {
			setToast("This event cannot be registered (missing vendor).");
			return;
		}
		addOrMergeLine({
			productId: ev.id,
			vendorId: ev.vendorId,
			name: ev.name,
			productType: "event",
			unitPrice: ev.price,
			quantity: 1,
			image: ev.image,
			meta: ev.date,
		});
		setCart(readCart());
		setToast(`Registered for ${ev.name}`);
	};

	return (
		<div className="min-h-screen pt-20 pb-28">
			{/* Hero Section */}
			<section
				className="relative h-96 flex items-center justify-center"
				style={{
					backgroundImage:
						"linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url(https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=1920&q=80)",
					backgroundSize: "cover",
					backgroundPosition: "center",
				}}
			>
				<div className="container mx-auto px-4 text-center text-white">
					<h1 className="font-display text-5xl md:text-6xl font-bold mb-4">
						Local Marketplace
					</h1>
					<p className="text-xl md:text-2xl">
						Support local artisans and experience authentic
						Jharkhand culture
					</p>
					<div className="mt-6 flex flex-wrap justify-center gap-3">
						<Link
							to="/marketplace/checkout"
							className="inline-flex items-center px-6 py-3 rounded-lg bg-white text-primary-700 font-semibold hover:bg-primary-50 transition-colors"
						>
							<FaShoppingCart className="mr-2" />
							Cart{cartCount > 0 ? ` (${cartCount})` : ""}
						</Link>
					</div>
				</div>
			</section>

			{toast && (
				<div className="fixed top-24 left-1/2 -translate-x-1/2 z-[60] bg-gray-900 text-white text-sm px-4 py-2 rounded-lg shadow-lg">
					{toast}
				</div>
			)}

			{/* Tabs */}
			<section className="py-8 bg-white shadow-md sticky top-20 z-40">
				<div className="container mx-auto px-4">
					<div className="flex justify-center space-x-4">
						<button
							type="button"
							onClick={() => setActiveTab("handicrafts")}
							className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
								activeTab === "handicrafts"
									? "bg-primary-600 text-white"
									: "bg-gray-100 text-gray-700 hover:bg-gray-200"
							}`}
						>
							<FaShoppingBag />
							<span>Handicrafts</span>
						</button>
						<button
							type="button"
							onClick={() => setActiveTab("homestays")}
							className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
								activeTab === "homestays"
									? "bg-primary-600 text-white"
									: "bg-gray-100 text-gray-700 hover:bg-gray-200"
							}`}
						>
							<FaHome />
							<span>Homestays</span>
						</button>
						<button
							type="button"
							onClick={() => setActiveTab("events")}
							className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
								activeTab === "events"
									? "bg-primary-600 text-white"
									: "bg-gray-100 text-gray-700 hover:bg-gray-200"
							}`}
						>
							<FaCalendar />
							<span>Events</span>
						</button>
					</div>
				</div>
			</section>

			{/* Content */}
			<section className="py-12 bg-gray-50">
				<div className="container mx-auto px-4">
					{error && (
						<div className="mb-8 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
							{error}
						</div>
					)}

					{loading ? (
						<div className="flex flex-col items-center justify-center py-24 text-gray-600">
							<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4" />
							<p>Loading listings from the server…</p>
						</div>
					) : (
						<>
							{/* Handicrafts */}
							{activeTab === "handicrafts" && (
								<>
									{handicrafts.length === 0 ? (
										<p className="text-center text-gray-600 py-12">
											No handicrafts listed yet. Vendors can add
											products from the vendor dashboard.
										</p>
									) : (
										<div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
											{handicrafts.map((item) => (
												<article
													key={item.id}
													className="card group flex w-full min-w-0 flex-col"
												>
													<div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-gray-100">
														<Link
															to={`/marketplace/${item.id}`}
															className="absolute inset-0 z-0 block focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
															aria-label={`View ${item.name}`}
														>
															<img
																src={item.image}
																alt=""
																className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
															/>
														</Link>
														<div
															className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
															aria-hidden
														/>
														<span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary-800 shadow-sm backdrop-blur-sm">
															Handicraft
														</span>
														<button
															type="button"
															onClick={(e) => toggleWishlistHandicraft(item, e)}
															className={`absolute right-3 top-3 z-10 rounded-full p-2.5 shadow-md backdrop-blur-sm transition-colors ${
																wishlistedIds.has(String(item.id))
																	? "bg-primary-600 text-white hover:bg-primary-700"
																	: "bg-white/95 text-gray-500 hover:bg-primary-600 hover:text-white"
															}`}
															aria-pressed={wishlistedIds.has(String(item.id))}
															aria-label={
																wishlistedIds.has(String(item.id))
																	? "Remove from wishlist"
																	: "Save to wishlist"
															}
														>
															{wishlistedIds.has(String(item.id)) ? (
																<FaHeart className="text-sm" aria-hidden />
															) : (
																<FaRegHeart className="text-sm" aria-hidden />
															)}
														</button>
														<div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
															<span className="max-w-[65%] truncate text-xs font-medium text-white drop-shadow-md">
																{item.location}
															</span>
															<span className="flex shrink-0 items-center gap-1 rounded-lg bg-black/45 px-2 py-1 text-xs font-bold text-white backdrop-blur-sm">
																<FaStar className="text-amber-300" aria-hidden />
																{item.rating}
															</span>
														</div>
													</div>
													<div className="flex flex-1 flex-col p-5 md:p-6">
														<h3 className="font-display text-lg font-bold leading-snug text-gray-900 transition-colors group-hover:text-primary-700 md:text-xl">
															<Link to={`/marketplace/${item.id}`}>{item.name}</Link>
														</h3>
														<p className="mt-1.5 text-xs font-semibold uppercase tracking-wide text-primary-600">
															{item.artisan}
														</p>
														<p className="mt-3 text-sm leading-relaxed text-gray-600 line-clamp-3">
															{item.description}
														</p>
														<div className="mt-4 flex flex-wrap items-center gap-2">
															<span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-gray-100 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600">
																<FaMapMarkerAlt className="shrink-0 text-primary-500" aria-hidden />
																<span className="truncate">{item.location}</span>
															</span>
															<span
																className={`inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
																	item.stock > 0
																		? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100"
																		: "bg-red-50 text-red-800 ring-1 ring-red-100"
																}`}
															>
																{item.stock > 0 ? `${item.stock} in stock` : "Out of stock"}
															</span>
														</div>
														<div className="mt-4 grid gap-3 border-t border-gray-100 pt-4">
															<p className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
																<span className="text-xs font-medium uppercase tracking-wide text-gray-500">
																	From
																</span>
																<span className="text-2xl font-bold tabular-nums text-primary-600 md:text-3xl">
																	₹{item.price.toLocaleString("en-IN")}
																</span>
															</p>
															<Link
																to={`/marketplace/${item.id}`}
																className="btn btn-outline flex min-h-[2.75rem] w-full items-center justify-center border-gray-200 px-4 text-sm font-semibold hover:border-primary-600"
															>
																View details
															</Link>
															<div className="grid min-h-[2.75rem] grid-cols-[2.75rem_minmax(0,1fr)] gap-2">
																<label className="sr-only" htmlFor={`qty-${item.id}`}>
																	Quantity
																</label>
																<input
																	id={`qty-${item.id}`}
																	type="number"
																	min={1}
																	max={Math.max(1, item.stock)}
																	value={qtyById[item.id] ?? 1}
																	onChange={(e) =>
																		setQtyById((prev) => ({
																			...prev,
																			[item.id]: e.target.value,
																		}))
																	}
																	className="min-h-[2.75rem] w-full rounded-xl border border-gray-200 px-1 text-center text-sm font-medium tabular-nums shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
																/>
																<button
																	type="button"
																	onClick={() => addHandicraft(item)}
																	disabled={item.stock <= 0}
																	className="inline-flex min-h-[2.75rem] w-full min-w-0 flex-row flex-nowrap items-center justify-center gap-2 rounded-lg bg-primary-600 px-3 text-sm font-semibold text-white shadow-md transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
																>
																	<FaShoppingCart className="h-4 w-4 shrink-0" aria-hidden />
																	<span className="whitespace-nowrap">Add to cart</span>
																</button>
															</div>
														</div>
													</div>
												</article>
											))}
										</div>
									)}
								</>
							)}

							{/* Homestays */}
							{activeTab === "homestays" && (
								<>
									{homestays.length === 0 ? (
										<p className="text-center text-gray-600 py-12">
											No homestays available right now.
										</p>
									) : (
										<div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
											{homestays.map((homestay) => (
												<article
													key={homestay.id}
													className="card group flex h-full flex-col"
												>
													<div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-gray-100 md:aspect-[5/3]">
														<Link
															to={`/marketplace/${homestay.id}`}
															className="absolute inset-0 z-0 block focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
															aria-label={`View ${homestay.name}`}
														>
															<img
																src={homestay.image}
																alt=""
																className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
															/>
														</Link>
														<div
															className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent"
															aria-hidden
														/>
														<span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-800 shadow-sm backdrop-blur-sm">
															Homestay
														</span>
														<div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
															<span className="flex max-w-[70%] items-center gap-1.5 truncate text-xs font-medium text-white drop-shadow-md">
																<FaMapMarkerAlt className="shrink-0 text-teal-200" aria-hidden />
																<span className="truncate">{homestay.location}</span>
															</span>
															<span className="flex shrink-0 items-center gap-1 rounded-lg bg-black/45 px-2 py-1 text-xs font-bold text-white backdrop-blur-sm">
																<FaStar className="text-amber-300" aria-hidden />
																{homestay.rating}
															</span>
														</div>
													</div>
													<div className="flex flex-1 flex-col p-5 md:p-6">
														<h3 className="font-display text-xl font-bold leading-snug text-gray-900 transition-colors group-hover:text-primary-700 md:text-2xl">
															<Link to={`/marketplace/${homestay.id}`}>{homestay.name}</Link>
														</h3>
														<p className="mt-2 text-sm font-medium text-gray-700">
															Hosted by{" "}
															<span className="text-primary-700">{homestay.host}</span>
														</p>
														<p className="mt-2 text-sm text-gray-600">
															Up to{" "}
															<span className="font-semibold text-gray-900">{homestay.guests}</span>{" "}
															guests
														</p>
														<div className="mt-3 flex flex-wrap gap-2">
															{homestay.amenities.map((amenity, index) => (
																<span
																	key={`${homestay.id}-a-${index}`}
																	className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 ring-1 ring-primary-100"
																>
																	{amenity}
																</span>
															))}
														</div>
														<p
															className={`mt-4 inline-flex w-fit items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
																homestay.stock > 0
																	? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100"
																	: "bg-red-50 text-red-800 ring-1 ring-red-100"
															}`}
														>
															{homestay.stock > 0
																? `${homestay.stock} night(s) available`
																: "Fully booked"}
														</p>
														<div className="mt-5 flex flex-col gap-3 border-t border-gray-100 pt-5">
															<div className="flex flex-wrap items-baseline justify-between gap-2">
																<span className="text-xs font-medium uppercase tracking-wide text-gray-500">
																	Per night
																</span>
																<div className="text-right">
																	<span className="text-3xl font-bold tabular-nums text-primary-600">
																		₹{homestay.pricePerNight.toLocaleString("en-IN")}
																	</span>
																	<span className="ml-1 text-sm font-medium text-gray-500">/ night</span>
																</div>
															</div>
															<div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
																<Link
																	to={`/marketplace/${homestay.id}`}
																	className="btn btn-outline flex-1 justify-center border-gray-200 py-2.5 text-sm font-semibold hover:border-primary-600"
																>
																	View details
																</Link>
																<div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:justify-end">
																	<label
																		htmlFor={`nights-${homestay.id}`}
																		className="text-xs font-medium text-gray-600 sm:sr-only"
																	>
																		Nights
																	</label>
																	<input
																		id={`nights-${homestay.id}`}
																		type="number"
																		min={1}
																		max={Math.max(1, homestay.stock)}
																		value={nightsById[homestay.id] ?? 1}
																		onChange={(e) =>
																			setNightsById((prev) => ({
																				...prev,
																				[homestay.id]: e.target.value,
																			}))
																		}
																		className="w-16 rounded-xl border border-gray-200 px-2 py-2.5 text-center text-sm font-medium shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
																	/>
																	<button
																		type="button"
																		onClick={() => addHomestay(homestay)}
																		disabled={homestay.stock <= 0}
																		className="btn btn-primary min-w-0 flex-1 justify-center py-2.5 text-sm font-semibold disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none sm:flex-initial sm:px-6"
																	>
																		Book now
																	</button>
																</div>
															</div>
														</div>
													</div>
												</article>
											))}
										</div>
									)}
								</>
							)}

							{/* Events */}
							{activeTab === "events" && (
								<>
									{events.length === 0 ? (
										<p className="text-center text-gray-600 py-12">
											No upcoming events in the database. Add
											events with a future date via the API or
											admin tools.
										</p>
									) : (
										<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
											{events.map((event) => (
												<article key={event.id} className="card group flex h-full flex-col">
													<div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-gray-100">
														<Link
															to={`/marketplace/${event.id}`}
															className="absolute inset-0 z-0 block focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
															aria-label={`View ${event.name}`}
														>
															<img
																src={event.image}
																alt=""
																className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
															/>
														</Link>
														<div
															className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
															aria-hidden
														/>
														<span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-violet-800 shadow-sm backdrop-blur-sm">
															Event
														</span>
														<div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-end justify-between gap-2">
															<span className="max-w-full rounded-lg bg-black/45 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
																{event.date}
															</span>
															<span className="rounded-lg bg-black/45 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
																{event.spots} spots
															</span>
														</div>
													</div>
													<div className="flex flex-1 flex-col p-5 md:p-6">
														<h3 className="font-display text-lg font-bold leading-snug text-gray-900 transition-colors group-hover:text-primary-700 md:text-xl">
															<Link to={`/marketplace/${event.id}`}>{event.name}</Link>
														</h3>
														<p className="mt-3 flex-1 text-sm leading-relaxed text-gray-600 line-clamp-4">
															{event.description}
														</p>
														<div className="mt-4 flex flex-col gap-2 text-sm text-gray-600">
															<span className="inline-flex items-start gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
																<FaCalendar className="mt-0.5 shrink-0 text-primary-500" aria-hidden />
																<span className="font-medium text-gray-800">{event.date}</span>
															</span>
															<span className="inline-flex items-start gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
																<FaMapMarkerAlt className="mt-0.5 shrink-0 text-primary-500" aria-hidden />
																<span>{event.location}</span>
															</span>
														</div>
														<div className="mt-5 flex flex-col gap-3 border-t border-gray-100 pt-5">
															<div className="flex items-baseline justify-between gap-2">
																<span className="text-xs font-medium uppercase tracking-wide text-gray-500">
																	{event.price > 0 ? "Ticket" : "Entry"}
																</span>
																<span className="text-2xl font-bold tabular-nums text-primary-600">
																	{event.price > 0
																		? `₹${event.price.toLocaleString("en-IN")}`
																		: "Free"}
																</span>
															</div>
															<div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
																<Link
																	to={`/marketplace/${event.id}`}
																	className="btn btn-outline flex-1 justify-center border-gray-200 py-2.5 text-sm font-semibold hover:border-primary-600"
																>
																	View details
																</Link>
																<button
																	type="button"
																	onClick={() => addEvent(event)}
																	disabled={event.spots <= 0}
																	className="btn btn-primary flex-1 justify-center py-2.5 text-sm font-semibold disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none sm:flex-initial sm:min-w-[8rem]"
																>
																	Register
																</button>
															</div>
														</div>
													</div>
												</article>
											))}
										</div>
									)}
								</>
							)}
						</>
					)}
				</div>
			</section>

			{cartCount > 0 && (
				<div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] py-3 px-4">
					<div className="container mx-auto flex flex-wrap items-center justify-between gap-3">
						<p className="text-gray-700 text-sm">
							<span className="font-semibold">{cartCount}</span>{" "}
							item(s) in cart
						</p>
						<Link
							to="/marketplace/checkout"
							className="btn btn-primary inline-flex items-center"
						>
							<FaShoppingCart className="mr-2" />
							Checkout
						</Link>
					</div>
				</div>
			)}
		</div>
	);
};

export default Marketplace;
