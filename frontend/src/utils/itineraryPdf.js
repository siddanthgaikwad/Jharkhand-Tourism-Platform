import { jsPDF } from "jspdf";

/**
 * Download trip plan as a PDF (itinerary content only — no site chrome).
 * @param {object} data - API itinerary document (title, days, dailyPlan, estimatedCost, …)
 */
export function downloadItineraryPdf(data) {
	const doc = new jsPDF({ unit: "pt", format: "a4" });
	const margin = 44;
	const pageW = doc.internal.pageSize.getWidth();
	const pageH = doc.internal.pageSize.getHeight();
	const maxW = pageW - 2 * margin;
	let y = margin;
	const lineH = 13;
	const gap = 6;

	const check = (extra = 36) => {
		if (y + extra > pageH - margin) {
			doc.addPage();
			y = margin;
		}
	};

	const addLines = (text, fontSize = 10, style = "normal") => {
		doc.setFont("helvetica", style);
		doc.setFontSize(fontSize);
		const lines = doc.splitTextToSize(String(text || ""), maxW);
		for (const line of lines) {
			check(lineH + 4);
			doc.text(line, margin, y);
			y += lineH;
		}
	};

	const title = data.title || "Jharkhand trip plan";
	addLines(title, 18, "bold");
	y += gap;

	const meta = [
		`Travelers: ${data.travelers ?? "—"} · Trip length: ${data.days ?? "—"} day(s) · Budget: ${data.budget ?? "—"}`,
	];
	if (data.startDate) {
		try {
			meta.push(
				`Start: ${new Date(data.startDate).toLocaleDateString("en-IN", {
					day: "numeric",
					month: "short",
					year: "numeric",
				})}`,
			);
		} catch {
			/* ignore */
		}
	}
	if (Array.isArray(data.interests) && data.interests.length) {
		meta.push(`Interests: ${data.interests.join(", ")}`);
	}
	addLines(meta.join("\n"), 10, "normal");
	y += gap * 2;

	addLines("Estimated cost (INR)", 12, "bold");
	const ec = data.estimatedCost || {};
	addLines(
		`Accommodation: ${Number(ec.accommodation || 0).toLocaleString("en-IN")} · Food: ${Number(ec.food || 0).toLocaleString("en-IN")} · Transport: ${Number(ec.transport || 0).toLocaleString("en-IN")} · Activities: ${Number(ec.activities || 0).toLocaleString("en-IN")}`,
		10,
		"normal",
	);
	addLines(`Total: ₹${Number(ec.total || 0).toLocaleString("en-IN")}`, 11, "bold");
	y += gap * 2;

	addLines("Daily plan", 14, "bold");
	y += gap;

	const plan = Array.isArray(data.dailyPlan) ? data.dailyPlan : [];
	for (const day of plan) {
		check(48);
		addLines(`Day ${day.day}: ${day.title || ""}`, 12, "bold");
		y += gap / 2;
		const acts = Array.isArray(day.activities) ? day.activities : [];
		for (const a of acts) {
			const block = [
				`${a.time || "—"} — ${a.title || "Activity"}`,
				a.description || "",
				a.location ? `Location: ${a.location}` : null,
				a.duration ? `Duration: ${a.duration}` : null,
			]
				.filter(Boolean)
				.join("\n");
			addLines(block, 9, "normal");
			y += gap;
		}
		y += gap;
	}

	const id = data._id || data.id || "plan";
	const safe = String(id).replace(/[^a-zA-Z0-9_-]/g, "").slice(-12) || "plan";
	doc.save(`jharkhand-trip-plan-${safe}.pdf`);
}
