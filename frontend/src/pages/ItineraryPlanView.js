import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
	FaArrowLeft,
	FaSpinner,
	FaDownload,
	FaBookmark,
} from "react-icons/fa";
import { apiFetch } from "../services/api";
import { mapApiItineraryToView } from "../utils/itineraryViewMap";
import { downloadItineraryPdf } from "../utils/itineraryPdf";
import { addSavedItineraryId } from "../utils/itineraryStorage";

const ItineraryPlanView = () => {
	const { id } = useParams();
	const navigate = useNavigate();
	const [raw, setRaw] = useState(null);
	const [view, setView] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [actionMsg, setActionMsg] = useState("");
	const [assigning, setAssigning] = useState(false);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			setLoading(true);
			setError("");
			setRaw(null);
			setView(null);
			try {
				const json = await apiFetch(`/itinerary/${id}`, { skipAuth: true });
				const doc = json.data;
				if (cancelled) return;
				if (!doc) {
					setError("Plan not found.");
					return;
				}
				setRaw(doc);
				setView(mapApiItineraryToView(doc));
			} catch (e) {
				if (!cancelled) setError(e.message || "Could not load this plan.");
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [id]);

	const token = localStorage.getItem("token");
	const userType = localStorage.getItem("userType");
	const isTourist = !!(token && userType === "tourist");
	const needsAssign = raw && !raw.userId && isTourist;

	const handleAssign = async () => {
		setActionMsg("");
		setAssigning(true);
		try {
			await apiFetch(`/itinerary/${id}/assign`, { method: "PUT" });
			setActionMsg(
				"Saved to your account. View it anytime under My Trip Plans in your dashboard.",
			);
			const json = await apiFetch(`/itinerary/${id}`, { skipAuth: true });
			setRaw(json.data);
		} catch (e) {
			setActionMsg(e.message || "Could not save to account.");
		} finally {
			setAssigning(false);
		}
	};

	const handleDownload = () => {
		if (!raw) return;
		downloadItineraryPdf(raw);
	};

	const handleDeviceSave = () => {
		addSavedItineraryId(id);
		setActionMsg("Bookmarked on this device. Open Saved trips to reopen it.");
	};

	if (loading) {
		return (
			<div className="min-h-screen pt-24 flex flex-col items-center justify-center text-gray-600">
				<FaSpinner className="animate-spin text-3xl text-primary-600 mb-3" />
				<p>Loading plan…</p>
			</div>
		);
	}

	if (error || !view) {
		return (
			<div className="min-h-screen pt-24 px-4">
				<div className="max-w-lg mx-auto text-center">
					<p className="text-gray-700 mb-4">{error || "Plan not available."}</p>
					<button
						type="button"
						onClick={() => navigate("/itinerary")}
						className="btn btn-primary inline-flex items-center gap-2"
					>
						<FaArrowLeft />
						Back to planner
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen pt-20 pb-16 bg-gray-50">
			<div className="bg-white border-b border-gray-100">
				<div className="container mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
					<button
						type="button"
						onClick={() => navigate(-1)}
						className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:text-primary-800"
					>
						<FaArrowLeft />
						Back
					</button>
					<div className="flex flex-wrap items-center gap-2">
						<Link
							to={
								isTourist
									? {
											pathname: "/dashboard/tourist",
											state: { openTab: "itineraries" },
										}
									: "/itinerary/saved"
							}
							className="text-sm font-semibold text-gray-700 hover:text-primary-700"
						>
							{isTourist ? "My trip plans" : "Bookmarks"}
						</Link>
						{needsAssign && (
							<button
								type="button"
								onClick={handleAssign}
								disabled={assigning}
								className="btn btn-primary text-sm py-2 px-4 inline-flex items-center gap-2 disabled:opacity-60"
							>
								<FaBookmark />
								{assigning ? "Saving…" : "Save to my account"}
							</button>
						)}
						<button
							type="button"
							onClick={handleDeviceSave}
							className="btn btn-outline text-sm py-2 px-4 inline-flex items-center gap-2"
						>
							<FaBookmark />
							Bookmark on device
						</button>
						<button
							type="button"
							onClick={handleDownload}
							className="btn btn-secondary text-sm py-2 px-4 inline-flex items-center gap-2"
						>
							<FaDownload />
							Download PDF
						</button>
					</div>
				</div>
			</div>

			<div className="container mx-auto px-4 py-8 max-w-4xl">
				{actionMsg && (
					<div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
						{actionMsg}
					</div>
				)}

				<div className="card p-6 md:p-8 space-y-8">
					<div>
						<h1 className="font-display text-3xl md:text-4xl font-bold text-gray-900">
							{view.title}
						</h1>
						<p className="mt-2 text-sm text-gray-500">
							Created{" "}
							{raw.createdAt
								? new Date(raw.createdAt).toLocaleString("en-IN", {
										dateStyle: "medium",
										timeStyle: "short",
									})
								: ""}
						</p>
					</div>

					<div className="bg-primary-50 rounded-lg p-6">
						<h2 className="text-xl font-semibold mb-4">Estimated cost</h2>
						<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
							<div>
								<p className="text-gray-600">Accommodation</p>
								<p className="text-lg font-bold">
									₹{Number(view.estimatedCost.accommodation || 0).toLocaleString("en-IN")}
								</p>
							</div>
							<div>
								<p className="text-gray-600">Food</p>
								<p className="text-lg font-bold">
									₹{Number(view.estimatedCost.food || 0).toLocaleString("en-IN")}
								</p>
							</div>
							<div>
								<p className="text-gray-600">Transport</p>
								<p className="text-lg font-bold">
									₹{Number(view.estimatedCost.transport || 0).toLocaleString("en-IN")}
								</p>
							</div>
							<div>
								<p className="text-gray-600">Activities</p>
								<p className="text-lg font-bold">
									₹{Number(view.estimatedCost.activities || 0).toLocaleString("en-IN")}
								</p>
							</div>
						</div>
						<div className="border-t border-primary-200 pt-4 flex justify-between items-center">
							<span className="font-semibold">Total</span>
							<span className="text-2xl font-bold text-primary-600">
								₹{Number(view.estimatedCost.total || 0).toLocaleString("en-IN")}
							</span>
						</div>
					</div>

					{view.days.map((day) => (
						<div key={day.day} className="border-t border-gray-100 pt-6 first:border-0 first:pt-0">
							<h3 className="text-2xl font-display font-bold mb-4">
								Day {day.day}: {day.title}
							</h3>
							<div className="space-y-4">
								{day.activities.map((activity, index) => (
									<div
										key={index}
										className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg"
									>
										<div className="text-2xl text-primary-600 mt-1 shrink-0">
											{activity.icon}
										</div>
										<div className="flex-1 min-w-0">
											<div className="flex flex-wrap items-center justify-between gap-2 mb-1">
												<h4 className="font-semibold">{activity.title}</h4>
												<span className="text-sm text-gray-500 shrink-0">
													{activity.time}
												</span>
											</div>
											<p className="text-gray-600 text-sm leading-relaxed">
												{activity.description}
											</p>
										</div>
									</div>
								))}
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	);
};

export default ItineraryPlanView;
