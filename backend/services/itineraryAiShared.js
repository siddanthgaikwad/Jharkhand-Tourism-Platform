/**
 * Shared prompts and JSON normalization for AI trip planners (Gemini / Groq).
 * LLM paths do not inject DB destination dumps — models use trip inputs + Jharkhand knowledge.
 * Destination-driven plans come from generateItineraryLogic when both APIs fail.
 */

const INTEREST_LABELS = {
	nature: "Nature & wildlife",
	culture: "Tribal culture & handicrafts",
	adventure: "Adventure & outdoors",
	spiritual: "Spiritual & heritage sites",
	food: "Local cuisine",
};

function extractJsonObject(text) {
	if (!text || typeof text !== "string") {
		throw new Error("Empty model output");
	}
	let t = text.trim();
	const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (fence) t = fence[1].trim();
	return JSON.parse(t);
}

function clampInt(n, min, max, fallback) {
	const v = Math.floor(Number(n));
	if (!Number.isFinite(v)) return fallback;
	return Math.min(max, Math.max(min, v));
}

function sanitizeActivity(raw) {
	const a = raw && typeof raw === "object" ? raw : {};
	const hint = String(a.iconHint || "default")
		.toLowerCase()
		.replace(/[^a-z]/g, "");
	const allowed = new Set([
		"hotel",
		"food",
		"nature",
		"culture",
		"adventure",
		"map",
		"spiritual",
		"default",
	]);
	const iconHint = allowed.has(hint) ? hint : "default";
	return {
		time: String(a.time != null ? a.time : "—").trim().slice(0, 40),
		title: String(a.title != null ? a.title : "Activity")
			.trim()
			.slice(0, 200),
		description: String(a.description != null ? a.description : "")
			.trim()
			.slice(0, 4000),
		location:
			a.location != null
				? String(a.location).trim().slice(0, 200)
				: "",
		estimatedCost: Math.max(0, Math.round(Number(a.estimatedCost) || 0)),
		duration: String(a.duration != null ? a.duration : "")
			.trim()
			.slice(0, 80),
		iconHint,
	};
}

function sanitizeDailyPlan(rawPlan, expectedDays) {
	if (!Array.isArray(rawPlan)) return [];
	const out = [];
	for (let i = 0; i < expectedDays; i++) {
		const block = rawPlan[i] && typeof rawPlan[i] === "object" ? rawPlan[i] : {};
		const dayNum = clampInt(block.day, 1, 30, i + 1);
		const title = String(block.title != null ? block.title : `Day ${i + 1}`)
			.trim()
			.slice(0, 200);
		const acts = Array.isArray(block.activities) ? block.activities : [];
		const activities = acts.slice(0, 8).map(sanitizeActivity);
		if (activities.length === 0) {
			activities.push(
				sanitizeActivity({
					time: "Flexible",
					title: "Explore Jharkhand",
					description:
						"Discover local sights, food, and culture at your own pace.",
					iconHint: "map",
				}),
			);
		}
		out.push({ day: dayNum, title, activities });
	}
	return out;
}

function fallbackEstimatedCost(days, travelers, budget) {
	const mult = { low: 0.7, medium: 1, high: 1.5 }[budget] || 1;
	const accommodation = Math.round(2000 * days * mult);
	const food = Math.round(1500 * days * travelers * mult);
	const transport = Math.round(1000 * days * mult);
	const activities = Math.round(800 * days * travelers * mult);
	const total = accommodation + food + transport + activities;
	return { accommodation, food, transport, activities, total };
}

function sanitizeEstimatedCost(raw, days, travelers, budget) {
	if (!raw || typeof raw !== "object") {
		return fallbackEstimatedCost(days, travelers, budget);
	}
	const fb = fallbackEstimatedCost(days, travelers, budget);
	const accommodation = Math.max(
		0,
		Math.round(Number(raw.accommodation) || fb.accommodation),
	);
	const food = Math.max(0, Math.round(Number(raw.food) || fb.food));
	const transport = Math.max(0, Math.round(Number(raw.transport) || fb.transport));
	const activities = Math.max(
		0,
		Math.round(Number(raw.activities) || fb.activities),
	);
	let total = Math.round(Number(raw.total) || 0);
	if (!total || total < accommodation + food) {
		total = accommodation + food + transport + activities;
	}
	return { accommodation, food, transport, activities, total };
}

function buildPlannerSystemPrompt() {
	return `You are an expert travel planner for Jharkhand, India. You respond with only valid JSON for trip itineraries. Use INR (₹) for all cost fields. Be geographically accurate, practical about driving times in the plateau and forested regions, and respectful of Adivasi communities (ethical, consent-based visits, no exploitative framing).`;
}

function buildPlannerUserPrompt({ days, travelers, budget, interests, startDate }) {
	const interestText = (interests || [])
		.map((id) => INTEREST_LABELS[id] || id)
		.join(", ");
	const start = startDate
		? new Date(startDate).toLocaleDateString("en-IN", {
				weekday: "long",
				year: "numeric",
				month: "long",
				day: "numeric",
			})
		: "not specified — assume a reasonable season for outdoor plans in Jharkhand";

	return `Create a detailed, realistic ${days}-day itinerary in Jharkhand, India for ${travelers} traveler(s).

Budget: ${budget} (low = budget stays and shared transport; medium = comfortable; high = premium stays and private transport where sensible).
Interests to emphasize: ${interestText}.
Trip start context: ${start}.

Use your knowledge of Jharkhand: cities (Ranchi, Jamshedpur, Dhanbad, Deoghar, Hazaribagh), waterfalls (e.g. Hundru, Jonha, Dassam), forests and viewpoints (Netarhat), wildlife (Dalma, Betla), spiritual sites (Baidyanath Dham / Deoghar region), mines and industrial heritage where relevant, tribal art (Dokra), local foods (litti-chokha, dhuska, mahua-based dishes where appropriate), and ethical cultural experiences. Build a coherent daily flow (avoid impossible same-day jumps). Mention approximate travel context in descriptions where helpful.

Output ONLY valid JSON (no markdown fences, no commentary) in exactly this shape:
{
  "title": "short catchy trip title",
  "dailyPlan": [
    {
      "day": 1,
      "title": "theme for the day",
      "activities": [
        {
          "time": "9:00 AM",
          "title": "activity name",
          "description": "2–5 sentences with practical tips, dress, food, and transport hints.",
          "location": "place or district in Jharkhand",
          "estimatedCost": 500,
          "duration": "about 2 hours",
          "iconHint": "one of: hotel, food, nature, culture, adventure, map, spiritual, default"
        }
      ]
    }
  ],
  "estimatedCost": {
    "accommodation": number,
    "food": number,
    "transport": number,
    "activities": number,
    "total": number
  }
}

Rules:
- dailyPlan must contain exactly ${days} day objects in order (days 1 through ${days}).
- Each day: 3 to 6 activities with varied times.
- estimatedCost: plausible whole-trip INR totals for this group size and budget.
- iconHint must be one of the allowed literals per activity.`;
}

/**
 * @param {string|object} rawTextOrParsed - model output string or already-parsed object
 */
function normalizePlannerOutput(rawTextOrParsed, days, travelers, budget) {
	const d = clampInt(days, 1, 10, 3);
	const parsed =
		typeof rawTextOrParsed === "string"
			? extractJsonObject(rawTextOrParsed)
			: rawTextOrParsed;
	if (!parsed || typeof parsed !== "object") {
		throw new Error("Invalid planner JSON");
	}
	const title = String(parsed.title || `${d}-Day Jharkhand trip`)
		.trim()
		.slice(0, 200);
	const dailyPlan = sanitizeDailyPlan(parsed.dailyPlan, d);
	const estimatedCost = sanitizeEstimatedCost(
		parsed.estimatedCost,
		d,
		travelers,
		budget,
	);
	return { title, dailyPlan, estimatedCost };
}

module.exports = {
	INTEREST_LABELS,
	extractJsonObject,
	clampInt,
	buildPlannerSystemPrompt,
	buildPlannerUserPrompt,
	normalizePlannerOutput,
};
