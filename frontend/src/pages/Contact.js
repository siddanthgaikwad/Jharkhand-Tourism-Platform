import React, { useState } from "react";
import {
	FaPhone,
	FaEnvelope,
	FaMapMarkerAlt,
	FaFacebookF,
	FaTwitter,
	FaInstagram,
	FaSpinner,
} from "react-icons/fa";
import { apiFetch } from "../services/api";

const Contact = () => {
	const [formData, setFormData] = useState({
		name: "",
		email: "",
		phone: "",
		subject: "",
		message: "",
	});

	const [submitted, setSubmitted] = useState(false);
	const [submitError, setSubmitError] = useState("");
	const [submitting, setSubmitting] = useState(false);

	const handleSubmit = async (e) => {
		e.preventDefault();
		setSubmitError("");
		setSubmitting(true);
		try {
			await apiFetch("/contact", {
				method: "POST",
				skipAuth: true,
				body: JSON.stringify({
					name: formData.name.trim(),
					email: formData.email.trim(),
					phone: formData.phone.trim() || undefined,
					subject: formData.subject,
					message: formData.message.trim(),
				}),
			});
			setSubmitted(true);
			setFormData({
				name: "",
				email: "",
				phone: "",
				subject: "",
				message: "",
			});
			setTimeout(() => setSubmitted(false), 5000);
		} catch (err) {
			setSubmitError(err.message || "Could not send your message. Please try again.");
		} finally {
			setSubmitting(false);
		}
	};

	const handleChange = (e) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	return (
		<div className="min-h-screen pt-20">
			{/* Hero */}
			<section
				className="relative h-96 flex items-center justify-center"
				style={{
					backgroundImage:
						"linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url(https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=80)",
					backgroundSize: "cover",
					backgroundPosition: "center",
				}}
			>
				<div className="container mx-auto px-4 text-center text-white">
					<h1 className="font-display text-5xl md:text-6xl font-bold mb-4">
						Contact Us
					</h1>
					<p className="text-xl md:text-2xl">
						We're here to help plan your perfect Jharkhand
						experience
					</p>
				</div>
			</section>

			{/* Contact Section */}
			<section className="py-20 bg-gray-50">
				<div className="container mx-auto px-4">
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
						{/* Contact Form */}
						<div className="card p-8">
							<h2 className="text-3xl font-display font-bold mb-6">
								Send us a Message
							</h2>

							{submitted && (
								<div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg mb-6">
									Thank you for contacting us! Your message has been received and our team will
									review it in the admin dashboard.
								</div>
							)}
							{submitError && (
								<div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6 text-sm">
									{submitError}
								</div>
							)}

							<form onSubmit={handleSubmit} className="space-y-6">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Full Name *
									</label>
									<input
										type="text"
										name="name"
										value={formData.name}
										onChange={handleChange}
										required
										className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
										placeholder="Your name"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Email Address *
									</label>
									<input
										type="email"
										name="email"
										value={formData.email}
										onChange={handleChange}
										required
										className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
										placeholder="your.email@example.com"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Phone Number
									</label>
									<input
										type="tel"
										name="phone"
										value={formData.phone}
										onChange={handleChange}
										className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
										placeholder="+91 XXXXX XXXXX"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Subject *
									</label>
									<select
										name="subject"
										value={formData.subject}
										onChange={handleChange}
										required
										className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
									>
										<option value="">
											Select a subject
										</option>
										<option value="general">
											General Inquiry
										</option>
										<option value="booking">
											Booking Assistance
										</option>
										<option value="partnership">
											Partnership Opportunity
										</option>
										<option value="feedback">
											Feedback
										</option>
										<option value="complaint">
											Complaint
										</option>
									</select>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Message *
									</label>
									<textarea
										name="message"
										value={formData.message}
										onChange={handleChange}
										required
										rows="5"
										className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-primary-500"
										placeholder="Tell us how we can help you..."
									></textarea>
								</div>

								<button
									type="submit"
									disabled={submitting}
									className="btn btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
								>
									{submitting ? (
										<>
											<FaSpinner className="animate-spin" />
											Sending…
										</>
									) : (
										"Send Message"
									)}
								</button>
							</form>
						</div>

						{/* Contact Information */}
						<div className="space-y-6">
							<div className="card p-8">
								<h2 className="text-3xl font-display font-bold mb-6">
									Get in Touch
								</h2>
								<div className="space-y-6">
									<div className="flex items-start space-x-4">
										<div className="bg-primary-100 p-3 rounded-lg">
											<FaMapMarkerAlt className="text-primary-600 text-xl" />
										</div>
										<div>
											<h3 className="font-semibold mb-1">
												Visit Us
											</h3>
											<p className="text-gray-600">
												Jharkhand Tourism Development
												Corporation
												<br />
												Hotel Yatri Niwas, 2nd Floor
												<br />
												Station Road, Ranchi - 834001
											</p>
										</div>
									</div>

									<div className="flex items-start space-x-4">
										<div className="bg-primary-100 p-3 rounded-lg">
											<FaPhone className="text-primary-600 text-xl" />
										</div>
										<div>
											<h3 className="font-semibold mb-1">
												Call Us
											</h3>
											<p className="text-gray-600">
												Toll Free: 1800 345 6789
												<br />
												Office: +91 651 2491 337
												<br />
												WhatsApp: +91 9876 543 210
											</p>
										</div>
									</div>

									<div className="flex items-start space-x-4">
										<div className="bg-primary-100 p-3 rounded-lg">
											<FaEnvelope className="text-primary-600 text-xl" />
										</div>
										<div>
											<h3 className="font-semibold mb-1">
												Email Us
											</h3>
											<p className="text-gray-600">
												info@jharkhandtourism.gov.in
												<br />
												support@jharkhandtourism.gov.in
												<br />
												partnerships@jharkhandtourism.gov.in
											</p>
										</div>
									</div>
								</div>
							</div>

							<div className="card p-8">
								<h3 className="text-2xl font-display font-bold mb-6">
									Office Hours
								</h3>
								<div className="space-y-2 text-gray-600">
									<div className="flex justify-between">
										<span>Monday - Friday:</span>
										<span className="font-semibold">
											9:00 AM - 6:00 PM
										</span>
									</div>
									<div className="flex justify-between">
										<span>Saturday:</span>
										<span className="font-semibold">
											9:00 AM - 2:00 PM
										</span>
									</div>
									<div className="flex justify-between">
										<span>Sunday:</span>
										<span className="font-semibold">
											Closed
										</span>
									</div>
								</div>
							</div>

							<div className="card p-8">
								<h3 className="text-2xl font-display font-bold mb-6">
									Follow Us
								</h3>
								<div className="flex space-x-4">
									<a
										href="https://facebook.com"
										target="_blank"
										rel="noopener noreferrer"
										className="bg-blue-600 text-white p-4 rounded-full hover:bg-blue-700 transition-colors"
									>
										<FaFacebookF className="text-xl" />
									</a>
									<a
										href="https://twitter.com"
										target="_blank"
										rel="noopener noreferrer"
										className="bg-sky-500 text-white p-4 rounded-full hover:bg-sky-600 transition-colors"
									>
										<FaTwitter className="text-xl" />
									</a>
									<a
										href="https://instagram.com"
										target="_blank"
										rel="noopener noreferrer"
										className="bg-gradient-to-br from-purple-600 to-pink-600 text-white p-4 rounded-full hover:from-purple-700 hover:to-pink-700 transition-colors"
									>
										<FaInstagram className="text-xl" />
									</a>
								</div>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Map Section */}
			<section className="h-96">
				<iframe
					src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3662.0234567890123!2d85.31234567890123!3d23.34567890123456!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjPCsDIwJzQ0LjQiTiA4NcKwMTgnNDQuNCJF!5e0!3m2!1sen!2sin!4v1234567890123!5m2!1sen!2sin"
					width="100%"
					height="100%"
					style={{ border: 0 }}
					allowFullScreen=""
					loading="lazy"
					referrerPolicy="no-referrer-when-downgrade"
					title="Jharkhand Tourism Office Location"
				></iframe>
			</section>
		</div>
	);
};

export default Contact;
