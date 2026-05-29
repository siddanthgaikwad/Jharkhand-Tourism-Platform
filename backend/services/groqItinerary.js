/**
 * Groq — OpenAI-compatible chat completions for trip itinerary JSON.
 * Requires GROQ_API_KEY (https://console.groq.com/).
 *
 * Model fallback:
 * - Set GROQ_MODELS to a comma-separated list to use that order only.
 * - Otherwise GROQ_MODEL (default llama-3.3-70b-versatile) is tried first, then built-in fallbacks
 *   when rate limits / quota / invalid model errors occur.
 */

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const { shouldRetryGroqModel } = require("./groqRetryPolicy");

const {
	buildPlannerSystemPrompt,
	buildPlannerUserPrompt,
	normalizePlannerOutput,
} = require("./itineraryAiShared");

/** Higher daily limits / backup models from Groq Cloud (adjust as offerings change). */
const BUILTIN_MODEL_FALLBACKS = [
	"llama-3.3-70b-versatile",
	"llama-3.1-8b-instant",
	"openai/gpt-oss-20b",
	"qwen/qwen3-32b",
	"meta-llama/llama-4-scout-17b-16e-instruct",
	"groq/compound-mini",
];

/**
 * If GROQ_MODELS is set → use only that ordered list.
 * Else → preferred GROQ_MODEL (or default), then other built-ins without duplicate.
 */
function getGroqModelsToTry() {
	const explicit = process.env.GROQ_MODELS;
	if (explicit && String(explicit).trim()) {
		return String(explicit)
			.split(/[,\n|]+/)
			.map((s) => s.trim())
			.filter(Boolean);
	}

	const preferred =
		process.env.GROQ_MODEL && process.env.GROQ_MODEL.trim()
			? process.env.GROQ_MODEL.trim()
			: "llama-3.3-70b-versatile";

	const seen = new Set();
	const out = [];
	const push = (m) => {
		if (!m || seen.has(m)) return;
		seen.add(m);
		out.push(m);
	};

	push(preferred);
	for (const m of BUILTIN_MODEL_FALLBACKS) {
		push(m);
	}
	return out;
}

async function callGroqOnce(messages, model, apiKey) {
	const res = await fetch(GROQ_CHAT_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${apiKey}`,
		},
		body: JSON.stringify({
			model,
			messages,
			temperature: 0.65,
			max_tokens: 8192,
		}),
	});

	const data = await res.json().catch(() => ({}));
	if (!res.ok) {
		const msg =
			data.error?.message ||
			data.message ||
			`Groq request failed (${res.status})`;
		const err = new Error(msg);
		err.status = res.status;
		throw err;
	}

	const content = data.choices?.[0]?.message?.content;
	if (!content || typeof content !== "string") {
		const err = new Error("No content in Groq response");
		err.status = res.status || 0;
		throw err;
	}
	return content;
}

/**
 * @param {object} params
 * @returns {Promise<{ title: string, dailyPlan: object[], estimatedCost: object }>}
 */
async function generateItineraryWithGroq(params) {
	const key = process.env.GROQ_API_KEY;
	if (!key || !String(key).trim()) {
		throw new Error("GROQ_API_KEY is not set");
	}

	const models = getGroqModelsToTry();
	if (models.length === 0) {
		throw new Error("No Groq models configured");
	}

	const system = buildPlannerSystemPrompt();
	const user = buildPlannerUserPrompt(params);
	const messages = [
		{ role: "system", content: system },
		{ role: "user", content: user },
	];

	let lastError = null;
	for (let i = 0; i < models.length; i++) {
		const model = models[i];
		try {
			const rawText = await callGroqOnce(messages, model, key.trim());
			if (i > 0) {
				console.log(
					`[itinerary] Groq succeeded with fallback model "${model}" (${i + 1}/${models.length})`,
				);
			}
			return normalizePlannerOutput(
				rawText,
				params.days,
				params.travelers,
				params.budget,
			);
		} catch (err) {
			lastError = err;
			const status = err.status || 0;
			const msg = err.message || "";
			console.warn(
				`[itinerary] Groq model "${model}" failed (${status || "?"}): ${msg}`,
			);

			const canRetry = shouldRetryGroqModel(status, msg);
			if (!canRetry || i === models.length - 1) {
				throw err;
			}
			console.warn(`[itinerary] Groq: trying next model…`);
		}
	}

	throw lastError || new Error("All Groq models failed");
}

module.exports = { generateItineraryWithGroq };
