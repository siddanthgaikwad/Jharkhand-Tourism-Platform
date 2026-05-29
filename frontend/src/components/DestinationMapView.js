import React from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";

/**
 * Read-only map for public destination page.
 */
export default function DestinationMapView({
	latitude,
	longitude,
	title = "Location on map",
	className = "",
}) {
	if (
		latitude == null ||
		longitude == null ||
		!Number.isFinite(Number(latitude)) ||
		!Number.isFinite(Number(longitude))
	) {
		return null;
	}

	const lat = Number(latitude);
	const lng = Number(longitude);

	return (
		<div className={className}>
			<h3 className="font-display font-bold text-xl text-gray-900 mb-3">{title}</h3>
			<div className="h-[300px] md:h-[360px] rounded-xl overflow-hidden border border-gray-200 shadow-sm z-0">
				<MapContainer
					key={`${lat}-${lng}`}
					center={[lat, lng]}
					zoom={14}
					className="h-full w-full z-0"
					scrollWheelZoom
				>
					<TileLayer
						attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
						url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
					/>
					<Marker position={[lat, lng]} />
				</MapContainer>
			</div>
			<p className="text-xs text-gray-500 mt-2 font-mono">
				{lat.toFixed(5)}°, {lng.toFixed(5)}°
			</p>
		</div>
	);
}
