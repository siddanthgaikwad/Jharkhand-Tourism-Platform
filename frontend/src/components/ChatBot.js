import React, { useState, useRef, useEffect } from "react";
import { FaRobot, FaTimes, FaPaperPlane } from "react-icons/fa";
import { apiFetch } from "../services/api";

const ChatBot = () => {
	const [isOpen, setIsOpen] = useState(false);
	const [messages, setMessages] = useState([
		{
			text: "Namaste! 🙏 Welcome to Jharkhand Tourism. How can I help you plan your perfect trip?",
			sender: "bot",
			time: new Date(),
		},
	]);
	const [inputText, setInputText] = useState("");
	const [isTyping, setIsTyping] = useState(false);
	const [language, setLanguage] = useState("en");
	const messagesEndRef = useRef(null);

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	};

	useEffect(() => {
		scrollToBottom();
	}, [messages]);

	const handleSendMessage = async () => {
		if (!inputText.trim()) return;

		const textToSend = inputText.trim();
		const userMessage = {
			text: textToSend,
			sender: "user",
			time: new Date(),
		};

		setMessages((prev) => [...prev, userMessage]);
		setInputText("");
		setIsTyping(true);

		try {
			const json = await apiFetch("/chatbot/message", {
				method: "POST",
				skipAuth: true,
				body: JSON.stringify({ message: textToSend, language }),
			});
			const reply = json.data?.message || getBotResponse(textToSend);
			setMessages((prev) => [
				...prev,
				{
					text: reply,
					sender: "bot",
					time: new Date(),
				},
			]);
		} catch (error) {
			console.error("Chat error:", error);
			setMessages((prev) => [
				...prev,
				{
					text: getBotResponse(textToSend),
					sender: "bot",
					time: new Date(),
				},
			]);
		} finally {
			setIsTyping(false);
		}
	};

	const getBotResponse = (message) => {
		const lowerMessage = message.toLowerCase();

		if (lowerMessage.includes("netarhat")) {
			return "Netarhat is called the 'Queen of Chotanagpur'! It's famous for its stunning sunrise and sunset views. Best time to visit is October to March. Would you like me to create an itinerary including Netarhat?";
		} else if (
			lowerMessage.includes("betla") ||
			lowerMessage.includes("national park")
		) {
			return "Betla National Park is home to tigers, elephants, and diverse wildlife! It offers jeep safaris and forest lodges. The park is best visited between November and April. Shall I add this to your trip plan?";
		} else if (
			lowerMessage.includes("hundru") ||
			lowerMessage.includes("falls")
		) {
			return "Hundru Falls is a spectacular 98-meter waterfall! It's about 45 km from Ranchi and is especially beautiful during monsoon. Would you like directions or nearby accommodations?";
		} else if (lowerMessage.includes("deoghar")) {
			return "Deoghar is one of the most sacred pilgrimage sites in Jharkhand, famous for the Baidyanath Temple. During Shravan, millions of devotees visit. Can I help you plan your Deoghar visit?";
		} else if (
			lowerMessage.includes("food") ||
			lowerMessage.includes("eat")
		) {
			return "Jharkhand offers unique tribal cuisine! Try Dhuska, Litti Chokha, Thekua, and traditional Handia. I can recommend restaurants and local food experiences. What would you like to know?";
		} else if (
			lowerMessage.includes("hotel") ||
			lowerMessage.includes("stay")
		) {
			return "We have various accommodation options from luxury hotels to authentic tribal homestays! Where are you planning to visit? I can suggest the best places to stay based on your preferences and budget.";
		} else if (
			lowerMessage.includes("itinerary") ||
			lowerMessage.includes("plan")
		) {
			return "I'd love to create a personalized itinerary for you! Please tell me: How many days do you have? What interests you - nature, culture, adventure, or spirituality? And what's your budget range?";
		} else {
			return "That's a great question! I can help you with destinations, accommodations, local experiences, transportation, and custom itineraries. You can also try: 'Tell me about Netarhat', 'Best time to visit', 'Local food recommendations', or 'Create an itinerary'. What would you like to explore?";
		}
	};

	const quickQuestions = [
		"Best places to visit",
		"Plan 3-day trip",
		"Tribal experiences",
		"Adventure activities",
	];

	return (
		<>
			{/* Chat Button */}
			<button
				onClick={() => setIsOpen(!isOpen)}
				className="fixed bottom-6 right-6 bg-gradient-to-br from-primary-500 to-primary-700 text-white p-4 rounded-full shadow-2xl hover:scale-110 transition-transform z-50"
			>
				{isOpen ? <FaTimes size={24} /> : <FaRobot size={24} />}
			</button>

			{/* Chat Window */}
			{isOpen && (
				<div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-gray-200">
					{/* Header */}
					<div className="bg-gradient-to-br from-primary-500 to-primary-700 text-white p-4 rounded-t-2xl">
						<div className="flex items-center justify-between">
							<div className="flex items-center space-x-3">
								<div className="bg-white p-2 rounded-full">
									<FaRobot className="text-primary-600" />
								</div>
								<div>
									<h3 className="font-semibold">
										Tourism Assistant
									</h3>
									<p className="text-xs text-primary-100">
										Groq assistant when API is configured
									</p>
								</div>
							</div>
							<select
								value={language}
								onChange={(e) => setLanguage(e.target.value)}
								className="bg-white/20 text-white text-xs px-2 py-1 rounded border-none outline-none"
							>
								<option value="en">English</option>
								<option value="hi">हिंदी</option>
								<option value="bn">বাংলা</option>
							</select>
						</div>
					</div>

					{/* Messages */}
					<div className="flex-1 overflow-y-auto p-4 space-y-3">
						{messages.map((message, index) => (
							<div
								key={index}
								className={`flex ${
									message.sender === "user"
										? "justify-end"
										: "justify-start"
								}`}
							>
								<div
									className={`max-w-[80%] p-3 rounded-2xl ${
										message.sender === "user"
											? "bg-primary-600 text-white rounded-br-none"
											: "bg-gray-100 text-gray-800 rounded-bl-none"
									}`}
								>
									<p
										className={`text-sm leading-relaxed ${
											message.sender === "bot"
												? "whitespace-pre-line"
												: ""
										}`}
									>
										{message.text}
									</p>
									<p
										className={`text-xs mt-1 ${
											message.sender === "user"
												? "text-primary-100"
												: "text-gray-500"
										}`}
									>
										{message.time.toLocaleTimeString([], {
											hour: "2-digit",
											minute: "2-digit",
										})}
									</p>
								</div>
							</div>
						))}

						{isTyping && (
							<div className="flex justify-start">
								<div className="bg-gray-100 p-3 rounded-2xl rounded-bl-none">
									<div className="flex space-x-2">
										<div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
										<div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
										<div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
									</div>
								</div>
							</div>
						)}

						<div ref={messagesEndRef} />
					</div>

					{/* Quick Questions */}
					{messages.length <= 2 && (
						<div className="px-4 pb-2">
							<p className="text-xs text-gray-500 mb-2">
								Quick questions:
							</p>
							<div className="flex flex-wrap gap-2">
								{quickQuestions.map((question, index) => (
									<button
										key={index}
										onClick={() => setInputText(question)}
										className="text-xs bg-primary-50 text-primary-600 px-3 py-1 rounded-full hover:bg-primary-100 transition-colors"
									>
										{question}
									</button>
								))}
							</div>
						</div>
					)}

					{/* Input */}
					<div className="p-4 border-t border-gray-200">
						<div className="flex space-x-2">
							<input
								type="text"
								value={inputText}
								onChange={(e) => setInputText(e.target.value)}
								onKeyPress={(e) =>
									e.key === "Enter" && handleSendMessage()
								}
								placeholder="Type your message..."
								className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:border-primary-500"
							/>
							<button
								onClick={handleSendMessage}
								disabled={!inputText.trim()}
								className="bg-primary-600 text-white p-2 rounded-full hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
							>
								<FaPaperPlane />
							</button>
						</div>
					</div>
				</div>
			)}
		</>
	);
};

export default ChatBot;
