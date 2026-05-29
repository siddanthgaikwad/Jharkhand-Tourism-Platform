const express = require("express");
const router = express.Router();
const { completeGroqChat } = require("../services/groqChatClient");

const MAX_MESSAGE_CHARS = 2000;

/**
 * Turn model output into plain, readable chat text (chat UI does not render Markdown).
 */
function formatChatbotPlainText(raw) {
	if (!raw || typeof raw !== "string") return "";
	let s = raw.replace(/```[\s\S]*?```/g, "").trim();

	s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
	s = s.replace(/\*([^*\n]+)\*/g, "$1");
	s = s.replace(/__([^_]+)__/g, "$1");
	s = s.replace(/`([^`]+)`/g, "$1");

	const lines = s.split(/\r?\n/);
	const out = [];
	for (let line of lines) {
		line = line.trim();
		if (!line) {
			if (!out.length || out[out.length - 1] !== "") out.push("");
			continue;
		}
		if (/^#{1,6}\s/.test(line)) {
			line = line.replace(/^#{1,6}\s+/, "");
		}
		if (/^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?$/.test(line)) {
			continue;
		}
		const pipes = line.match(/\|/g);
		if (pipes && pipes.length >= 2) {
			const cells = line
				.split("|")
				.map((c) => c.trim().replace(/\*\*?/g, ""))
				.filter((c) => c.length > 0);
			if (cells.length >= 2) {
				const joined = cells.join(" — ");
				if (/^day\b|^destination\b|^highlights\b/i.test(joined)) {
					continue;
				}
				out.push(`• ${joined}`);
				continue;
			}
		}
		out.push(line);
	}
	return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function buildChatbotSystemPrompt(language) {
	const langHint =
		language === "hi"
			? "Prefer Hindi for the reply when natural, unless the user writes in English only."
			: language === "bn"
				? "Prefer Bengali for the reply when natural, unless the user writes in English only."
				: "Reply in clear English.";

	return `You are a friendly, concise assistant for Jharkhand Tourism (India). ${langHint}

Help with: places to visit (Netarhat, Betla, waterfalls, Deoghar, Ranchi, tribal culture), food, stays, transport tips, seasons, and ethical travel (respect Adivasi communities).

OUTPUT FORMAT (critical — the chat widget only shows plain text):
- Write in short paragraphs. Use blank lines between paragraphs.
- For lists, use simple numbered lines like "1. " or bullet lines starting with "• " (unicode bullet) or "- ".
- Do NOT use Markdown: no **bold**, no # headings, no backticks, no pipe tables (no | columns), no HTML.
- Do NOT draw tables or ASCII grids. If you compare days or places, use one short sentence per line instead.
- Keep answers under about 200 words unless the user explicitly asks for a long guide.
- No invented policies or guarantees; suggest they verify bookings and timings.
- If unsure, say so briefly and offer what you do know.`;
}

// Chatbot message handler — Groq (compound-mini / compound chain) when GROQ_API_KEY is set
router.post("/message", async (req, res) => {
	try {
		const { message, language = "en" } = req.body;

		if (!message || typeof message !== "string") {
			return res.status(400).json({
				success: false,
				message: "Message is required",
			});
		}

		const trimmed = message.trim().slice(0, MAX_MESSAGE_CHARS);

		let responseText;
		let source = "rules";

		if (process.env.GROQ_API_KEY && String(process.env.GROQ_API_KEY).trim()) {
			try {
				const messages = [
					{ role: "system", content: buildChatbotSystemPrompt(language) },
					{ role: "user", content: trimmed },
				];
				responseText = await completeGroqChat(messages, {
					maxTokens: 768,
					temperature: 0.45,
				});
				responseText = formatChatbotPlainText(responseText);
				source = "groq";
			} catch (err) {
				console.warn("[chatbot] Groq failed, using rules:", err.message);
				responseText = getChatbotResponse(trimmed, language);
				source = "rules_fallback";
			}
		} else {
			responseText = getChatbotResponse(trimmed, language);
		}

		res.json({
			success: true,
			data: {
				message: responseText,
				language,
				source,
				timestamp: new Date(),
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// Rule-based fallback when Groq is unavailable or errors
function getChatbotResponse(message, language) {
	const lowerMessage = message.toLowerCase();

	const responses = {
		en: {
			greeting:
				"Namaste! 🙏 Welcome to Jharkhand Tourism. I'm here to help you discover the natural beauty and rich culture of Jharkhand. How can I assist you today?",
			netarhat:
				"Netarhat is called the 'Queen of Chotanagpur'! It's famous for its stunning sunrise and sunset views. Best time to visit is October to March. Would you like me to create an itinerary including Netarhat?",
			betla: "Betla National Park is home to tigers, elephants, and diverse wildlife! It offers jeep safaris and forest lodges. The park is best visited between November and April. Shall I add this to your trip plan?",
			falls: "Jharkhand has spectacular waterfalls! Hundru Falls (98m) and Jonha Falls (43m) are especially beautiful during monsoon. Would you like directions or nearby accommodations?",
			deoghar:
				"Deoghar is one of the most sacred pilgrimage sites, famous for the Baidyanath Temple. During Shravan, millions of devotees visit. Can I help you plan your Deoghar visit?",
			food: "Jharkhand offers unique tribal cuisine! Try Dhuska, Litti Chokha, Thekua, and traditional Handia. I can recommend restaurants and local food experiences.",
			hotel: "We have various accommodation options from luxury hotels to authentic tribal homestays! Where are you planning to visit? I can suggest the best places to stay.",
			default:
				"That's a great question! I can help you with destinations, accommodations, local experiences, transportation, and custom itineraries. What would you like to explore?",
		},
		hi: {
			greeting:
				"नमस्ते! 🙏 झारखंड पर्यटन में आपका स्वागत है। मैं आपकी मदद के लिए यहाँ हूँ।",
			default:
				"यह एक बढ़िया सवाल है! मैं गंतव्यों, आवास, स्थानीय अनुभवों और यात्रा योजनाओं के बारे में मदद कर सकता हूँ।",
		},
	};

	const langResponses = responses[language] || responses.en;

	if (lowerMessage.match(/hello|hi|hey|namaste/)) {
		return langResponses.greeting;
	} else if (lowerMessage.includes("netarhat")) {
		return langResponses.netarhat || langResponses.default;
	} else if (
		lowerMessage.includes("betla") ||
		lowerMessage.includes("national park")
	) {
		return langResponses.betla || langResponses.default;
	} else if (
		lowerMessage.includes("falls") ||
		lowerMessage.includes("hundru") ||
		lowerMessage.includes("waterfall")
	) {
		return langResponses.falls || langResponses.default;
	} else if (
		lowerMessage.includes("deoghar") ||
		lowerMessage.includes("temple")
	) {
		return langResponses.deoghar || langResponses.default;
	} else if (
		lowerMessage.includes("food") ||
		lowerMessage.includes("eat") ||
		lowerMessage.includes("restaurant")
	) {
		return langResponses.food || langResponses.default;
	} else if (
		lowerMessage.includes("hotel") ||
		lowerMessage.includes("stay") ||
		lowerMessage.includes("accommodation")
	) {
		return langResponses.hotel || langResponses.default;
	} else {
		return langResponses.default;
	}
}

router.get("/faq", (req, res) => {
	const faq = [
		{
			question: "What are the top destinations in Jharkhand?",
			answer: "Top destinations include Netarhat (hill station), Betla National Park (wildlife), Hundru Falls (waterfall), Deoghar (spiritual), and Patratu Valley (adventure).",
		},
		{
			question: "What is the best time to visit Jharkhand?",
			answer: "The best time is October to March when the weather is pleasant. For waterfalls, visit during or just after monsoon (July-October).",
		},
		{
			question: "How do I reach Jharkhand?",
			answer: "Ranchi has an international airport and major railway station. It's well-connected by road to major cities in eastern India.",
		},
		{
			question: "Is it safe for tourists?",
			answer: "Yes, Jharkhand is safe for tourists. We work with verified guides and accommodations. Follow standard travel safety precautions.",
		},
	];

	res.json({
		success: true,
		data: faq,
	});
});

module.exports = router;
