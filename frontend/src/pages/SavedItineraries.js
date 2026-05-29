import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaSpinner, FaMapMarkedAlt } from "react-icons/fa";
import { apiFetch } from "../services/api";
import { readSavedItineraryIds } from "../utils/itineraryStorage";

function useMergedPlans() {
	const [rows, setRows] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	const load = useCallback(async () => {
		setLoading(true);
		setError("");
		const token = localStorage.getItem("token");
		const userType = localStorage.getItem("userType");
		const byId = new Map();

		try {
			if (token && userType === "tourist") {
				try {
					const json = await apiFetch("/itinerary/my");
					for (const doc of json.data || []) {
						if (doc && doc._id) byId.set(String(doc._id), doc);
					}
				} catch {
					/* ignore — still show device list */
				}
			}

			const localIds = readSavedItineraryIds();
			for (const lid of localIds) {
				if (byId.has(lid)) continue;
				try {
					const json = await apiFetch(`/itinerary/${lid}`, { skipAuth: true });
					if (json.data && json.data._id) {
						byId.set(String(json.data._id), { ...json.data, _deviceOnly: true });
					}
				} catch {
					/* skip missing */
				}
			}

			const list = Array.from(byId.values()).sort(
				(a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
			);
			setRows(list);
		} catch (e) {
			setError(e.message || "Could not load plans.");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
		const onStorage = () => load();
		window.addEventListener("jh-itinerary-saved", onStorage);
		window.addEventListener("storage", onStorage);
		return () => {
			window.removeEventListener("jh-itinerary-saved", onStorage);
			window.removeEventListener("storage", onStorage);
		};
	}, [load]);

	return { rows, loading, error, reload: load };
}

const SavedItineraries = () => {
	const { rows, loading, error } = useMergedPlans();

	return (
		<div className="min-h-screen pt-20 pb-16 bg-gray-50">
			<div className="container mx-auto px-4 py-8 max-w-3xl">
				<Link
					to="/itinerary"
					className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:text-primary-800 mb-6"
				>
					<FaArrowLeft />
					AI Trip Planner
				</Link>

				<h1 className="font-display text-3xl font-bold text-gray-900 mb-2">
					Saved trip plans
				</h1>
				<p className="text-gray-600 mb-8 text-sm md:text-base">
					Plans you generated while signed in appear here. Device bookmarks load if you
					saved plans without an account.
				</p>

				{loading && (
					<div className="flex items-center gap-3 text-gray-600 py-12 justify-center">
						<FaSpinner className="animate-spin text-2xl text-primary-600" />
						Loading…
					</div>
				)}

				{!loading && error && (
					<p className="text-red-700 bg-red-50 border border-red-100 rounded-lg px-4 py-3 text-sm">
						{error}
					</p>
				)}

				{!loading && !error && rows.length === 0 && (
					<div className="card p-8 text-center text-gray-600">
						<p className="mb-4">No saved plans yet.</p>
						<Link to="/itinerary" className="btn btn-primary inline-flex">
							Create a trip plan
						</Link>
					</div>
				)}

				<ul className="space-y-3">
					{rows.map((doc) => (
						<li key={String(doc._id)}>
							<Link
								to={`/itinerary/plan/${doc._id}`}
								className="card block p-5 hover:border-primary-200 hover:shadow-md transition-all"
							>
								<div className="flex items-start gap-3">
									<div className="rounded-lg bg-primary-50 p-3 text-primary-600">
										<FaMapMarkedAlt className="text-xl" />
									</div>
									<div className="flex-1 min-w-0">
										<h2 className="font-display font-bold text-lg text-gray-900 truncate">
											{doc.title || "Trip plan"}
										</h2>
										<p className="text-xs text-gray-500 mt-1">
											{doc.createdAt
												? new Date(doc.createdAt).toLocaleDateString("en-IN", {
														dateStyle: "medium",
													})
												: ""}
											{doc._deviceOnly ? " · On this device" : ""}
										</p>
										<p className="text-sm text-primary-700 font-medium mt-2">
											View details →
										</p>
									</div>
								</div>
							</Link>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
};

export default SavedItineraries;
