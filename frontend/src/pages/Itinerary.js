import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
	FaMapMarkedAlt,
	FaCalendarAlt,
	FaUsers,
	FaWallet,
	FaHeart,
	FaMountain,
	FaUtensils,
	FaSpinner,
	FaBookmark,
	FaDownload,
	FaExternalLinkAlt,
} from "react-icons/fa";
import { apiFetch } from "../services/api";
import { mapApiItineraryToView } from "../utils/itineraryViewMap";
import { downloadItineraryPdf } from "../utils/itineraryPdf";
import { addSavedItineraryId } from "../utils/itineraryStorage";

const Itinerary = () => {
	const [step, setStep] = useState(1);
	const [loading, setLoading] = useState(false);
	const [generateError, setGenerateError] = useState("");
	const [generatedItinerary, setGeneratedItinerary] = useState(null);
	const [generatedRawDoc, setGeneratedRawDoc] = useState(null);
	const [saveToast, setSaveToast] = useState("");

	useEffect(() => {
		if (!saveToast) return;
		const t = setTimeout(() => setSaveToast(""), 4000);
		return () => clearTimeout(t);
	}, [saveToast]);

	const [formData, setFormData] = useState({
		days: 3,
		travelers: 2,
		budget: "medium",
		interests: [],
		startDate: "",
	});

	const interests = [
		{ id: "nature", label: "Nature & Wildlife", icon: <FaMountain /> },
		{ id: "culture", label: "Tribal Culture", icon: <FaHeart /> },
		{ id: "adventure", label: "Adventure", icon: <FaMapMarkedAlt /> },
		{ id: "spiritual", label: "Spiritual", icon: "🕉️" },
		{ id: "food", label: "Local Cuisine", icon: <FaUtensils /> },
	];

	const handleInterestToggle = (interestId) => {
		setFormData((prev) => ({
			...prev,
			interests: prev.interests.includes(interestId)
				? prev.interests.filter((id) => id !== interestId)
				: [...prev.interests, interestId],
		}));
	};

	const savePlanToProfileOrDevice = async () => {
		setSaveToast("");
		const id = generatedItinerary?.id || generatedRawDoc?._id;
		if (!id) return;
		const token = localStorage.getItem("token");
		const userType = localStorage.getItem("userType");
		try {
			if (token && userType === "tourist") {
				await apiFetch(`/itinerary/${id}/assign`, { method: "PUT" });
				setSaveToast(
					"Saved to your account. Open My Trip Plans in your tourist dashboard anytime.",
				);
			} else {
				addSavedItineraryId(id);
				setSaveToast(
					"Bookmarked on this device. Reopen from Bookmarks (planner), or sign in to see plans under My Trip Plans.",
				);
			}
		} catch (e) {
			setSaveToast(e.message || "Could not save.");
		}
	};

	const handleDownloadPdf = () => {
		if (!generatedRawDoc) return;
		downloadItineraryPdf(generatedRawDoc);
	};

	const generateItinerary = async () => {
		setGenerateError("");
		setLoading(true);
		try {
			const json = await apiFetch("/itinerary/generate", {
				method: "POST",
				body: JSON.stringify({
					days: formData.days,
					travelers: formData.travelers,
					budget: formData.budget,
					interests: formData.interests,
					startDate: formData.startDate || undefined,
				}),
			});
			const doc = json.data;
			if (!doc) {
				throw new Error("Empty response from server");
			}
			setGeneratedRawDoc(doc);
			setGeneratedItinerary(mapApiItineraryToView(doc));
			setStep(3);
		} catch (e) {
			setGenerateError(
				e.message ||
					"Could not generate itinerary. Ensure the backend is running and MongoDB is reachable (template fallback), or set GEMINI_API_KEY (optionally multiple, comma-separated) / GROQ_API_KEY for AI plans.",
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="min-h-screen pt-20 bg-gray-50">
			<div className="container mx-auto px-4 py-12">
				<div className="max-w-4xl mx-auto">
					{/* Header */}
					<div className="text-center mb-12">
						<h1 className="font-display text-4xl md:text-5xl font-bold mb-4">
							AI Trip Planner
						</h1>
						<p className="text-xl text-gray-600">
							Create your perfect Jharkhand itinerary in minutes. The server tries{" "}
							<span className="font-semibold text-gray-800">Google Gemini</span> first
							(you can configure multiple keys — next is used if one fails), then{" "}
							<span className="font-semibold text-gray-800">Groq</span>, then a
							destination-based plan if those are unavailable.
						</p>
					</div>

					{/* Progress Steps */}
					<div className="flex justify-center mb-12">
						<div className="flex items-center space-x-4">
							<div
								className={`flex items-center justify-center w-10 h-10 rounded-full ${
									step >= 1
										? "bg-primary-600 text-white"
										: "bg-gray-300"
								}`}
							>
								1
							</div>
							<div
								className={`w-16 h-1 ${step >= 2 ? "bg-primary-600" : "bg-gray-300"}`}
							/>
							<div
								className={`flex items-center justify-center w-10 h-10 rounded-full ${
									step >= 2
										? "bg-primary-600 text-white"
										: "bg-gray-300"
								}`}
							>
								2
							</div>
							<div
								className={`w-16 h-1 ${step >= 3 ? "bg-primary-600" : "bg-gray-300"}`}
							/>
							<div
								className={`flex items-center justify-center w-10 h-10 rounded-full ${
									step >= 3
										? "bg-primary-600 text-white"
										: "bg-gray-300"
								}`}
							>
								3
							</div>
						</div>
					</div>

					{/* Step 1: Basic Details */}
					{step === 1 && (
						<div className="card p-8">
							<h2 className="text-2xl font-display font-bold mb-6">
								Tell us about your trip
							</h2>

							<div className="space-y-6">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										<FaCalendarAlt className="inline mr-2" />
										Number of Days
									</label>
									<input
										type="range"
										min="1"
										max="10"
										value={formData.days}
										onChange={(e) =>
											setFormData({
												...formData,
												days: parseInt(e.target.value),
											})
										}
										className="w-full"
									/>
									<p className="text-center text-lg font-semibold text-primary-600 mt-2">
										{formData.days}{" "}
										{formData.days === 1 ? "Day" : "Days"}
									</p>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										<FaUsers className="inline mr-2" />
										Number of Travelers
									</label>
									<input
										type="number"
										min="1"
										max="20"
										value={formData.travelers}
										onChange={(e) =>
											setFormData({
												...formData,
												travelers: parseInt(
													e.target.value,
												),
											})
										}
										className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										<FaWallet className="inline mr-2" />
										Budget Range
									</label>
									<div className="grid grid-cols-3 gap-4">
										{["low", "medium", "high"].map(
											(budget) => (
												<button
													key={budget}
													onClick={() =>
														setFormData({
															...formData,
															budget,
														})
													}
													className={`p-4 rounded-lg border-2 font-medium ${
														formData.budget ===
														budget
															? "border-primary-600 bg-primary-50 text-primary-600"
															: "border-gray-300 hover:border-primary-300"
													}`}
												>
													{budget === "low" &&
														"₹ Budget"}
													{budget === "medium" &&
														"₹₹ Moderate"}
													{budget === "high" &&
														"₹₹₹ Luxury"}
												</button>
											),
										)}
									</div>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Start Date
									</label>
									<input
										type="date"
										value={formData.startDate}
										onChange={(e) =>
											setFormData({
												...formData,
												startDate: e.target.value,
											})
										}
										className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
									/>
								</div>
							</div>

							<button
								onClick={() => setStep(2)}
								className="btn btn-primary w-full mt-8"
							>
								Next: Choose Interests
							</button>
						</div>
					)}

					{/* Step 2: Interests */}
					{step === 2 && !loading && (
						<div className="card p-8">
							<h2 className="text-2xl font-display font-bold mb-6">
								What interests you?
							</h2>
							<p className="text-gray-600 mb-6">
								Select all that apply
							</p>
							{generateError && (
								<div
									className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
									role="alert"
								>
									{generateError}
								</div>
							)}

							<div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
								{interests.map((interest) => (
									<button
										key={interest.id}
										onClick={() =>
											handleInterestToggle(interest.id)
										}
										className={`p-6 rounded-lg border-2 text-center transition-all ${
											formData.interests.includes(
												interest.id,
											)
												? "border-primary-600 bg-primary-50"
												: "border-gray-300 hover:border-primary-300"
										}`}
									>
										<div className="text-4xl mb-2">
											{interest.icon}
										</div>
										<p className="font-medium">
											{interest.label}
										</p>
									</button>
								))}
							</div>

							<div className="flex gap-4">
								<button
									onClick={() => setStep(1)}
									className="btn btn-outline flex-1"
								>
									Back
								</button>
								<button
									onClick={generateItinerary}
									disabled={formData.interests.length === 0}
									className="btn btn-primary flex-1 disabled:bg-gray-300 disabled:cursor-not-allowed"
								>
									Generate Itinerary
								</button>
							</div>
						</div>
					)}

					{/* Loading */}
					{loading && (
						<div className="card p-12 text-center">
							<FaSpinner className="text-6xl text-primary-600 mx-auto mb-4 animate-spin" />
							<h3 className="text-2xl font-display font-bold mb-2">
								Creating Your Perfect Itinerary
							</h3>
							<p className="text-gray-600">
								AI is building your Jharkhand route (Gemini or Groq). This may take
								15–45 seconds.
							</p>
						</div>
					)}

					{/* Step 3: Generated Itinerary */}
					{step === 3 && generatedItinerary && (
						<div className="space-y-6">
							{saveToast && (
								<div
									className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
									role="status"
								>
									{saveToast}
								</div>
							)}
							<div className="card p-8">
								<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-6">
									<h2 className="text-3xl font-display font-bold">
										{generatedItinerary.title}
									</h2>
									<div className="flex flex-wrap gap-2 shrink-0">
										<Link
											to={`/itinerary/plan/${generatedItinerary.id}`}
											className="btn btn-outline text-sm py-2 px-4 inline-flex items-center gap-2"
										>
											<FaExternalLinkAlt />
											Full page
										</Link>
										<button
											type="button"
											onClick={savePlanToProfileOrDevice}
											className="btn btn-primary text-sm py-2 px-4 inline-flex items-center gap-2"
										>
											<FaBookmark />
											Save plan
										</button>
										<button
											type="button"
											onClick={handleDownloadPdf}
											className="btn btn-secondary text-sm py-2 px-4 inline-flex items-center gap-2"
										>
											<FaDownload />
											Download PDF
										</button>
									</div>
								</div>

								{/* Cost Estimate */}
								<div className="bg-primary-50 rounded-lg p-6 mb-6">
									<h3 className="text-xl font-semibold mb-4">
										Estimated Cost
									</h3>
									<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
										<div>
											<p className="text-sm text-gray-600">
												Accommodation
											</p>
											<p className="text-lg font-bold">
												₹
												{
													generatedItinerary
														.estimatedCost
														.accommodation
												}
											</p>
										</div>
										<div>
											<p className="text-sm text-gray-600">
												Food
											</p>
											<p className="text-lg font-bold">
												₹
												{
													generatedItinerary
														.estimatedCost.food
												}
											</p>
										</div>
										<div>
											<p className="text-sm text-gray-600">
												Transport
											</p>
											<p className="text-lg font-bold">
												₹
												{
													generatedItinerary
														.estimatedCost.transport
												}
											</p>
										</div>
										<div>
											<p className="text-sm text-gray-600">
												Activities
											</p>
											<p className="text-lg font-bold">
												₹
												{
													generatedItinerary
														.estimatedCost
														.activities
												}
											</p>
										</div>
									</div>
									<div className="border-t border-primary-200 pt-4">
										<div className="flex justify-between items-center">
											<span className="text-lg font-semibold">
												Total
											</span>
											<span className="text-2xl font-bold text-primary-600">
												₹
												{
													generatedItinerary
														.estimatedCost.total
												}
											</span>
										</div>
									</div>
								</div>

								{/* Daily Itinerary */}
								{generatedItinerary.days.map((day) => (
									<div key={day.day} className="mb-6">
										<h3 className="text-2xl font-display font-bold mb-4">
											Day {day.day}: {day.title}
										</h3>
										<div className="space-y-4">
											{day.activities.map(
												(activity, index) => (
													<div
														key={index}
														className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg"
													>
														<div className="text-2xl text-primary-600 mt-1">
															{activity.icon}
														</div>
														<div className="flex-1">
															<div className="flex items-center justify-between mb-1">
																<h4 className="font-semibold">
																	{
																		activity.title
																	}
																</h4>
																<span className="text-sm text-gray-500">
																	{
																		activity.time
																	}
																</span>
															</div>
															<p className="text-gray-600">
																{
																	activity.description
																}
															</p>
														</div>
													</div>
												),
											)}
										</div>
									</div>
								))}
							</div>

							<div className="flex flex-col gap-3 sm:flex-row">
								<button
									type="button"
									onClick={() => {
										setStep(1);
										setGeneratedItinerary(null);
										setGeneratedRawDoc(null);
										setGenerateError("");
										setSaveToast("");
									}}
									className="btn btn-outline flex-1"
								>
									Create New Itinerary
								</button>
								<Link
									to={
										localStorage.getItem("token") &&
										localStorage.getItem("userType") === "tourist"
											? {
													pathname: "/dashboard/tourist",
													state: { openTab: "itineraries" },
												}
											: "/itinerary/saved"
									}
									className="btn btn-primary flex-1 text-center"
								>
									{localStorage.getItem("token") &&
									localStorage.getItem("userType") === "tourist"
										? "My trip plans"
										: "Bookmarks"}
								</Link>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

export default Itinerary;
