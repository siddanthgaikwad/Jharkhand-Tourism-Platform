/**
 * Groq chat completions for short conversational replies (e.g. site chatbot).
 * Defaults to groq/compound-mini → groq/compound with further fallbacks on limits.
 */

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const { shouldRetryGroqModel } = require("./groqRetryPolicy");

/** Compound models first (per Groq Cloud); then fast general chat models. */
const DEFAULT_CHAT_MODEL_CHAIN = [
	"groq/compound-mini",
	"groq/compound",
	"llama-3.1-8b-instant",
	"llama-3.3-70b-versatile",
];

function getChatGroqModels() {
	const explicit = process.env.CHATBOT_GROQ_MODELS;
	if (explicit && String(explicit).trim()) {
		return String(explicit)
			.split(/[,\n|]+/)
			.map((s) => s.trim())
			.filter(Boolean);
	}
	return [...DEFAULT_CHAT_MODEL_CHAIN];
}

async function callOnce(messages, model, apiKey, maxTokens, temperature) {
	const res = await fetch(GROQ_CHAT_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${apiKey}`,
		},
		body: JSON.stringify({
			model,
			messages,
			temperature,
			max_tokens: maxTokens,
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
	return content.trim();
}

/**
 * @param {Array<{role:string, content:string}>} messages - OpenAI-style messages
 * @param {object} [opts]
 * @param {number} [opts.maxTokens=768]
 * @param {number} [opts.temperature=0.45]
 * @returns {Promise<string>} assistant text
 */
async function completeGroqChat(messages, opts = {}) {
	const key = process.env.GROQ_API_KEY;
	if (!key || !String(key).trim()) {
		throw new Error("GROQ_API_KEY is not set");
	}

	const maxTokens = Math.min(4096, Math.max(64, Number(opts.maxTokens) || 768));
	const temperature =
		opts.temperature != null ? Number(opts.temperature) : 0.45;

	const models = getChatGroqModels();
	let lastError = null;

	for (let i = 0; i < models.length; i++) {
		const model = models[i];
		try {
			const text = await callOnce(
				messages,
				model,
				key.trim(),
				maxTokens,
				temperature,
			);
			if (i > 0) {
				console.log(
					`[chatbot] Groq chat used fallback model "${model}" (${i + 1}/${models.length})`,
				);
			}
			return text;
		} catch (err) {
			lastError = err;
			const status = err.status || 0;
			const msg = err.message || "";
			console.warn(
				`[chatbot] Groq model "${model}" failed (${status || "?"}): ${msg}`,
			);
			const canRetry = shouldRetryGroqModel(status, msg);
			if (!canRetry || i === models.length - 1) {
				throw err;
			}
			console.warn("[chatbot] Groq: trying next chat model…");
		}
	}

	throw lastError || new Error("All Groq chat models failed");
}

module.exports = { completeGroqChat, getChatGroqModels };
