/**
 * Google Gemini — trip itinerary JSON (Generative Language API).
 * Supports multiple API keys: set GEMINI_API_KEY (comma-separated) and/or GEMINI_API_KEYS.
 * Keys are tried in order until one succeeds.
 * Optional GEMINI_MODEL (default gemini-2.0-flash).
 */

const {
	buildPlannerSystemPrompt,
	buildPlannerUserPrompt,
	normalizePlannerOutput,
} = require("./itineraryAiShared");

function geminiUrl(model, apiKey) {
	const m = encodeURIComponent(model);
	return `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(apiKey)}`;
}

/**
 * Collect unique, non-empty Gemini keys from env.
 * - GEMINI_API_KEY: one key, or several comma / newline / pipe separated
 * - GEMINI_API_KEYS: additional keys (same separators), appended after GEMINI_API_KEY entries
 */
function getGeminiApiKeys() {
	const ordered = [];
	const seen = new Set();

	const pushKey = (k) => {
		const t = String(k || "").trim();
		if (!t || seen.has(t)) return;
		seen.add(t);
		ordered.push(t);
	};

	const splitAdd = (raw) => {
		if (raw == null || raw === "") return;
		String(raw)
			.split(/[,\n|]+/)
			.map((s) => s.trim())
			.filter(Boolean)
			.forEach(pushKey);
	};

	splitAdd(process.env.GEMINI_API_KEY);
	splitAdd(process.env.GEMINI_API_KEYS);

	return ordered;
}

async function tryGeminiWithKey(apiKey, params, model) {
	const system = buildPlannerSystemPrompt();
	const user = buildPlannerUserPrompt(params);
	const combined = `${system}\n\n${user}`;

	const body = {
		contents: [{ role: "user", parts: [{ text: combined }] }],
		generationConfig: {
			temperature: 0.65,
			maxOutputTokens: 8192,
			responseMimeType: "application/json",
		},
	};

	const res = await fetch(geminiUrl(model, apiKey), {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

	const data = await res.json().catch(() => ({}));
	if (!res.ok) {
		const msg =
			data.error?.message ||
			data.message ||
			`Gemini request failed (${res.status})`;
		throw new Error(msg);
	}

	const candidate = data.candidates?.[0];
	if (!candidate) {
		throw new Error("No candidate in Gemini response");
	}
	if (
		candidate.finishReason === "SAFETY" ||
		candidate.finishReason === "BLOCKLIST"
	) {
		throw new Error(`Gemini blocked (${candidate.finishReason})`);
	}

	const text = candidate.content?.parts?.[0]?.text;
	if (!text || typeof text !== "string") {
		throw new Error("No text in Gemini response");
	}

	return normalizePlannerOutput(text, params.days, params.travelers, params.budget);
}

/**
 * @param {object} params
 * @returns {Promise<{ title: string, dailyPlan: object[], estimatedCost: object }>}
 */
async function generateItineraryWithGemini(params) {
	const keys = getGeminiApiKeys();
	if (keys.length === 0) {
		throw new Error("No Gemini API keys configured (GEMINI_API_KEY / GEMINI_API_KEYS)");
	}

	const model =
		process.env.GEMINI_MODEL && process.env.GEMINI_MODEL.trim()
			? process.env.GEMINI_MODEL.trim()
			: "gemini-2.0-flash";

	let lastError = null;
	for (let i = 0; i < keys.length; i++) {
		try {
			const result = await tryGeminiWithKey(keys[i], params, model);
			if (i > 0) {
				console.log(`[itinerary] Gemini succeeded using key #${i + 1} of ${keys.length}`);
			}
			return result;
		} catch (err) {
			lastError = err;
			console.warn(
				`[itinerary] Gemini key #${i + 1}/${keys.length} failed:`,
				err.message,
			);
		}
	}

	throw lastError || new Error("All Gemini API keys failed");
}

module.exports = { generateItineraryWithGemini };
