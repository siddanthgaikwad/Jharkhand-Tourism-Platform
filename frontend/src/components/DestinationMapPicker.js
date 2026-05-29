import React, { useCallback, useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import { FaCrosshairs } from "react-icons/fa";
import { apiFetch } from "../services/api";

/** Ranchi, Jharkhand — default map view */
const DEFAULT_CENTER = [23.3441, 85.3096];
const DEFAULT_ZOOM = 8;
const PIN_ZOOM = 14;
const SUGGEST_DEBOUNCE_MS = 450;
const MIN_QUERY = 3;

function defaultReverseGeocodePath(geocodeSearchPath) {
	if (typeof geocodeSearchPath === "string" && geocodeSearchPath.includes("geocode-search")) {
		return geocodeSearchPath.replace("geocode-search", "reverse-geocode");
	}
	return "/admin/reverse-geocode";
}

function ClickHandler({ onPick }) {
	useMapEvents({
		click(e) {
			void onPick(e.latlng.lat, e.latlng.lng);
		},
	});
	return null;
}

async function fetchGeocode(q, geocodeSearchPath) {
	const base = geocodeSearchPath.startsWith("/") ? geocodeSearchPath : `/${geocodeSearchPath}`;
	const json = await apiFetch(`${base}?q=${encodeURIComponent(q)}&limit=8`);
	const raw = Array.isArray(json.data) ? json.data : [];
	return raw.filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
}

async function fetchReverse(lat, lng, reversePath) {
	const base = reversePath.startsWith("/") ? reversePath : `/${reversePath}`;
	const json = await apiFetch(`${base}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`);
	const name = json?.data?.displayName;
	return typeof name === "string" && name.trim() ? name.trim() : null;
}

/**
 * Pick coordinates by search, map click, or device location (Nominatim via server proxy).
 * onChange({ latitude, longitude, displayName }) — displayName may be null after clear or if reverse fails.
 */
export default function DestinationMapPicker({
	latitude,
	longitude,
	onChange,
	geocodeSearchPath = "/admin/geocode-search",
	/** Shown when a pin exists (e.g. loaded from saved data). */
	selectedPlaceLabel = "",
}) {
	const [search, setSearch] = useState("");
	const [suggestions, setSuggestions] = useState([]);
	const [suggestLoading, setSuggestLoading] = useState(false);
	const [suggestError, setSuggestError] = useState("");
	const [panelOpen, setPanelOpen] = useState(false);
	const [manualMessage, setManualMessage] = useState("");
	const [myLocLoading, setMyLocLoading] = useState(false);
	const [myLocError, setMyLocError] = useState("");
	const [mapPickLoading, setMapPickLoading] = useState(false);
	const requestSeq = useRef(0);
	const reversePath = defaultReverseGeocodePath(geocodeSearchPath);

	const hasPin =
		latitude != null &&
		longitude != null &&
		Number.isFinite(latitude) &&
		Number.isFinite(longitude);

	const center = hasPin ? [latitude, longitude] : DEFAULT_CENTER;
	const zoom = hasPin ? PIN_ZOOM : DEFAULT_ZOOM;

	const applyPick = useCallback(
		async (lat, lng, displayNameDirect) => {
			if (displayNameDirect != null && String(displayNameDirect).trim()) {
				onChange({
					latitude: lat,
					longitude: lng,
					displayName: String(displayNameDirect).trim(),
				});
				return;
			}
			setMapPickLoading(true);
			try {
				const label = await fetchReverse(lat, lng, reversePath);
				onChange({ latitude: lat, longitude: lng, displayName: label });
			} catch {
				onChange({ latitude: lat, longitude: lng, displayName: null });
			} finally {
				setMapPickLoading(false);
			}
		},
		[onChange, reversePath],
	);

	const useMyLocation = () => {
		setMyLocError("");
		if (!navigator.geolocation) {
			setMyLocError("Your browser does not support geolocation.");
			return;
		}
		setMyLocLoading(true);
		navigator.geolocation.getCurrentPosition(
			async (pos) => {
				const lat = pos.coords.latitude;
				const lng = pos.coords.longitude;
				try {
					const label = await fetchReverse(lat, lng, reversePath);
					onChange({ latitude: lat, longitude: lng, displayName: label });
				} catch {
					onChange({ latitude: lat, longitude: lng, displayName: null });
				} finally {
					setMyLocLoading(false);
				}
			},
			(err) => {
				setMyLocLoading(false);
				setMyLocError(err.message || "Could not read your location. Check permissions.");
			},
			{ enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 },
		);
	};

	useEffect(() => {
		const q = search.trim();
		if (q.length < MIN_QUERY) {
			setSuggestions([]);
			setSuggestLoading(false);
			setSuggestError("");
			return;
		}

		setSuggestLoading(true);
		setSuggestError("");
		const seq = ++requestSeq.current;
		const timer = setTimeout(async () => {
			try {
				const list = await fetchGeocode(q, geocodeSearchPath);
				if (seq !== requestSeq.current) return;
				setSuggestions(list);
			} catch (e) {
				if (seq !== requestSeq.current) return;
				setSuggestions([]);
				setSuggestError(e.message || "Could not load suggestions");
			} finally {
				if (seq === requestSeq.current) setSuggestLoading(false);
			}
		}, SUGGEST_DEBOUNCE_MS);

		return () => clearTimeout(timer);
	}, [search, geocodeSearchPath]);

	const runSearchNow = async () => {
		const q = search.trim();
		if (q.length < 2) {
			setManualMessage("Type at least 2 characters");
			return;
		}
		requestSeq.current += 1;
		setManualMessage("");
		setSuggestLoading(true);
		setSuggestError("");
		try {
			const list = await fetchGeocode(q, geocodeSearchPath);
			setSuggestions(list);
			setPanelOpen(true);
			if (list.length === 0) setManualMessage("No results — try another phrase");
		} catch (e) {
			setSuggestions([]);
			setManualMessage(e.message || "Search failed");
		} finally {
			setSuggestLoading(false);
		}
	};

	const pickResult = (r) => {
		if (!Number.isFinite(r.lat) || !Number.isFinite(r.lon)) return;
		onChange({
			latitude: r.lat,
			longitude: r.lon,
			displayName: typeof r.displayName === "string" && r.displayName.trim() ? r.displayName.trim() : null,
		});
		setSuggestions([]);
		setSearch("");
		setSuggestError("");
		setManualMessage("");
		setPanelOpen(false);
	};

	const clearPin = () => {
		onChange({ latitude: null, longitude: null, displayName: null });
		setSuggestions([]);
		setSearch("");
		setSuggestError("");
		setManualMessage("");
		setPanelOpen(false);
	};

	const showPanel =
		panelOpen &&
		(search.trim().length >= MIN_QUERY || suggestLoading || suggestions.length > 0 || suggestError);

	const labelShown = (selectedPlaceLabel && String(selectedPlaceLabel).trim()) || "";

	return (
		<div className="space-y-3">
			<p className="text-sm text-gray-600">
				Search for a place (India), click the map to drop a pin, or use your current location. Powered by{" "}
				<a
					href="https://nominatim.org/"
					target="_blank"
					rel="noopener noreferrer"
					className="text-emerald-700 underline"
				>
					OpenStreetMap Nominatim
				</a>
				.
			</p>
			<div className="flex flex-col sm:flex-row flex-wrap gap-2">
				<div className="relative flex-1 min-w-[12rem]">
					<input
						type="text"
						value={search}
						onChange={(e) => {
							setSearch(e.target.value);
							setManualMessage("");
							setPanelOpen(true);
						}}
						onFocus={() => setPanelOpen(true)}
						onBlur={() => {
							window.setTimeout(() => setPanelOpen(false), 200);
						}}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								runSearchNow();
							}
							if (e.key === "Escape") {
								setPanelOpen(false);
							}
						}}
						placeholder="e.g. Netarhat, Hundru Falls Ranchi"
						autoComplete="off"
						className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
					/>
					{showPanel && (
						<ul className="absolute left-0 right-0 top-full z-[1000] mt-1 max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white text-sm shadow-lg">
							{suggestLoading && (
								<li className="px-3 py-2.5 text-gray-500">Searching…</li>
							)}
							{suggestError && !suggestLoading && (
								<li className="px-3 py-2.5 text-red-600 text-xs">{suggestError}</li>
							)}
							{!suggestLoading &&
								suggestions.map((r, i) => (
									<li key={`${r.lat}-${r.lon}-${i}`}>
										<button
											type="button"
											onMouseDown={(e) => e.preventDefault()}
											onClick={() => pickResult(r)}
											className="w-full text-left px-3 py-2 hover:bg-emerald-50 text-gray-800 border-b border-gray-50 last:border-0"
										>
											{r.displayName}
										</button>
									</li>
								))}
							{!suggestLoading && search.trim().length >= MIN_QUERY && suggestions.length === 0 && !suggestError && (
								<li className="px-3 py-2.5 text-gray-500 text-xs">
									No matches yet — try another spelling or press Search.
								</li>
							)}
						</ul>
					)}
				</div>
				<button
					type="button"
					onClick={runSearchNow}
					disabled={suggestLoading}
					className="px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 shrink-0"
				>
					Search
				</button>
				<button
					type="button"
					onClick={useMyLocation}
					disabled={myLocLoading || suggestLoading}
					className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 text-white rounded-xl text-sm font-medium hover:bg-sky-700 disabled:opacity-50 shrink-0"
					title="Use GPS / device location"
				>
					{myLocLoading ? (
						<span>Locating…</span>
					) : (
						<>
							<FaCrosshairs className="shrink-0" aria-hidden />
							My location
						</>
					)}
				</button>
				{hasPin && (
					<button
						type="button"
						onClick={clearPin}
						className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 shrink-0"
					>
						Clear pin
					</button>
				)}
			</div>
			{manualMessage && <p className="text-xs text-amber-700">{manualMessage}</p>}
			{myLocError && <p className="text-xs text-red-600">{myLocError}</p>}
			{hasPin && (
				<div className="space-y-1">
					<p className="text-xs text-gray-500 font-mono">
						Lat {latitude.toFixed(5)}, Lng {longitude.toFixed(5)}
						{mapPickLoading ? " · Looking up place name…" : null}
					</p>
					{labelShown ? (
						<div className="rounded-lg border border-emerald-100 bg-emerald-50/80 px-3 py-2 text-sm text-gray-800">
							<span className="font-semibold text-emerald-900">Selected place: </span>
							<span className="text-gray-800">{labelShown}</span>
						</div>
					) : null}
				</div>
			)}
			<div className="h-[280px] sm:h-[320px] rounded-xl overflow-hidden border border-gray-200 z-0 relative">
				{mapPickLoading && (
					<div className="absolute inset-0 z-[500] bg-white/40 flex items-center justify-center text-sm text-gray-700 font-medium pointer-events-none">
						Resolving place…
					</div>
				)}
				<MapContainer
					key={`${center[0]}-${center[1]}-${hasPin}`}
					center={center}
					zoom={zoom}
					className="h-full w-full z-0"
					scrollWheelZoom
				>
					<TileLayer
						attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
						url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
					/>
					<ClickHandler onPick={(lat, lng) => void applyPick(lat, lng, null)} />
					{hasPin && <Marker position={[latitude, longitude]} />}
				</MapContainer>
			</div>
		</div>
	);
}
