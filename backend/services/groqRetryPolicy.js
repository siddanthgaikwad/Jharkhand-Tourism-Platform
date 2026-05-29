/**
 * Shared: when a Groq chat-completions call should be retried with a different model.
 */
function shouldRetryGroqModel(httpStatus, message) {
	if (httpStatus === 401 || httpStatus === 403) return false;
	if (httpStatus === 429) return true;
	if (httpStatus === 502 || httpStatus === 503) return true;
	const m = String(message || "").toLowerCase();
	if (
		/rate limit|too many requests|quota|resource_exhausted|limit exceeded|capacity|overloaded|tokens per day|requests per day|\btpm\b|\brpd\b|generations|depleted/.test(
			m,
		)
	) {
		return true;
	}
	if (httpStatus === 404) return true;
	if (httpStatus === 400 && /model|invalid|not found|unknown|does not exist/.test(m)) {
		return true;
	}
	return false;
}

module.exports = { shouldRetryGroqModel };
