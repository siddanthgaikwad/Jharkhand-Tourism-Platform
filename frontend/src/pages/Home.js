import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import {
	FaMountain,
	FaLeaf,
	FaUsers,
	FaRoute,
	FaStore,
	FaComments,
	FaStar,
	FaArrowRight,
	FaHeart,
	FaGlobeAsia,
	FaShieldAlt,
	FaChartLine,
} from "react-icons/fa";

const PLACEHOLDER_IMG =
	"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80";

const Home = () => {
	const [featuredDestinations, setFeaturedDestinations] = useState([]);
	const [featuredLoading, setFeaturedLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const json = await apiFetch("/destinations/featured/home?limit=6", {
					skipAuth: true,
				});
				const raw = json.data || [];
				if (cancelled) return;
				setFeaturedDestinations(
					raw.map((d) => ({
						id: d._id,
						name: d.name,
						description:
							d.description && d.description.length > 120
								? `${d.description.slice(0, 118)}…`
								: d.description || "",
						image:
							Array.isArray(d.images) && d.images[0]?.url
								? d.images[0].url
								: PLACEHOLDER_IMG,
						category: d.category,
					})),
				);
			} catch {
				if (!cancelled) setFeaturedDestinations([]);
			} finally {
				if (!cancelled) setFeaturedLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	const features = [
		{
			icon: <FaRoute className="text-4xl" />,
			title: "AI Trip Planner",
			description:
				"Get personalized itineraries based on your preferences, budget, and interests",
		},
		{
			icon: <FaComments className="text-4xl" />,
			title: "Multilingual Chatbot",
			description:
				"24/7 assistance in Hindi, English, Bengali, and local tribal languages",
		},
		{
			icon: <FaGlobeAsia className="text-4xl" />,
			title: "Real-time Updates",
			description:
				"Live transport info, weather updates, and destination availability",
		},
		{
			icon: <FaStore className="text-4xl" />,
			title: "Local Marketplace",
			description:
				"Shop authentic tribal handicrafts and book homestays directly",
		},
		{
			icon: <FaShieldAlt className="text-4xl" />,
			title: "Safe & Verified",
			description:
				"All services and accommodations are verified and tourist-friendly",
		},
		{
			icon: <FaChartLine className="text-4xl" />,
			title: "Tourism Analytics",
			description:
				"Data-driven insights for better tourism development and planning",
		},
	];

	const experiences = [
		{
			title: "Tribal Culture",
			description:
				"Experience authentic tribal art, dance, and traditions",
			icon: <FaUsers />,
		},
		{
			title: "Eco-Tourism",
			description: "Sustainable travel supporting local communities",
			icon: <FaLeaf />,
		},
		{
			title: "Adventure",
			description: "Trekking, camping, and water sports activities",
			icon: <FaMountain />,
		},
	];

	const testimonials = [
		{
			name: "Priya Sharma",
			location: "Delhi",
			rating: 5,
			text: "The AI itinerary planner made our Jharkhand trip absolutely perfect! We discovered hidden gems we would have never found otherwise.",
			image: "https://i.pravatar.cc/150?img=1",
		},
		{
			name: "Rajesh Kumar",
			location: "Mumbai",
			rating: 5,
			text: "Stayed at a tribal homestay through the marketplace. The authentic experience and hospitality were beyond expectations!",
			image: "https://i.pravatar.cc/150?img=12",
		},
		{
			name: "Sarah Johnson",
			location: "USA",
			rating: 5,
			text: "The multilingual chatbot helped us throughout our journey. Jharkhand is truly a hidden paradise!",
			image: "https://i.pravatar.cc/150?img=5",
		},
	];

	return (
		<div className="min-h-screen">
			{/* Hero Section */}
			<section
				className="relative h-screen flex items-center justify-center"
				style={{
					backgroundImage:
						"linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url(https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=80)",
					backgroundSize: "cover",
					backgroundPosition: "center",
					backgroundAttachment: "fixed",
				}}
			>
				<div className="container mx-auto px-4 text-center text-white">
					<h1 className="font-display text-5xl md:text-7xl font-bold mb-6 animate-fade-in">
						Discover Jharkhand
					</h1>
					<p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto animate-slide-up">
						Experience the natural beauty, rich tribal culture, and
						hidden treasures of India's Land of Forests
					</p>
					<div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-slide-up">
						<Link
							to="/itinerary"
							className="btn btn-primary text-lg px-8 py-4"
						>
							Plan Your Journey
							<FaArrowRight className="ml-2" />
						</Link>
						<Link
							to="/destinations"
							className="btn btn-outline text-lg px-8 py-4 bg-white/10 backdrop-blur-sm"
						>
							Explore Destinations
						</Link>
					</div>

					{/* Scroll Indicator */}
					<div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 animate-bounce">
						<div className="w-6 h-10 border-2 border-white rounded-full flex justify-center">
							<div className="w-1 h-3 bg-white rounded-full mt-2"></div>
						</div>
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section className="py-20 bg-gradient-to-br from-gray-50 to-white">
				<div className="container mx-auto px-4">
					<div className="text-center mb-16">
						<h2 className="section-title">
							Why Choose Our Platform?
						</h2>
						<p className="section-subtitle">
							AI-powered features designed to make your Jharkhand
							experience unforgettable
						</p>
					</div>
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
						{features.map((feature, index) => (
							<div
								key={index}
								className="card p-8 text-center group"
							>
								<div className="text-primary-600 mb-4 inline-block group-hover:scale-110 transition-transform">
									{feature.icon}
								</div>
								<h3 className="text-xl font-display font-semibold mb-3">
									{feature.title}
								</h3>
								<p className="text-gray-600">
									{feature.description}
								</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Popular Destinations */}
			<section className="py-20 bg-white">
				<div className="container mx-auto px-4">
					<div className="text-center mb-16">
						<h2 className="section-title">Popular Destinations</h2>
						<p className="section-subtitle">
							Explore the most breathtaking locations Jharkhand
							has to offer
						</p>
					</div>
					{featuredLoading ? (
						<div className="flex justify-center py-16 text-gray-600">
							<div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
						</div>
					) : featuredDestinations.length === 0 ? (
						<p className="text-center text-gray-600 py-12">
							No destinations in the database yet. An admin can add them via the API
							or admin dashboard.
						</p>
					) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
						{featuredDestinations.map((destination) => (
							<Link
								key={destination.id}
								to={`/destinations/${String(destination.id)}`}
								className="card group cursor-pointer overflow-hidden block hover:shadow-xl transition-shadow"
							>
								<div className="relative h-64 overflow-hidden">
									<img
										src={destination.image}
										alt={destination.name}
										className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
									/>
									<div className="absolute top-4 right-4 bg-white px-3 py-1 rounded-full text-sm font-medium text-primary-600">
										{destination.category}
									</div>
									<div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
									<div className="absolute bottom-4 left-4 right-4 text-white">
										<h3 className="text-2xl font-display font-bold mb-2">
											{destination.name}
										</h3>
										<p className="text-sm text-gray-200 line-clamp-2">
											{destination.description}
										</p>
									</div>
								</div>
							</Link>
						))}
					</div>
					)}
					<div className="text-center mt-12">
						<Link to="/destinations" className="btn btn-primary">
							View All Destinations
							<FaArrowRight className="ml-2" />
						</Link>
					</div>
				</div>
			</section>

			{/* Experiences Section */}
			<section className="py-20 bg-gradient-to-br from-primary-600 to-primary-800 text-white">
				<div className="container mx-auto px-4">
					<div className="text-center mb-16">
						<h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
							Unique Experiences Await
						</h2>
						<p className="text-xl text-primary-100 max-w-2xl mx-auto">
							Immerse yourself in the authentic culture and
							natural wonders of Jharkhand
						</p>
					</div>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
						{experiences.map((experience, index) => (
							<div
								key={index}
								className="bg-white/10 backdrop-blur-sm rounded-xl p-8 text-center hover:bg-white/20 transition-all"
							>
								<div className="text-5xl mb-4 inline-block">
									{experience.icon}
								</div>
								<h3 className="text-2xl font-display font-semibold mb-3">
									{experience.title}
								</h3>
								<p className="text-primary-100">
									{experience.description}
								</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Testimonials */}
			<section className="py-20 bg-white">
				<div className="container mx-auto px-4">
					<div className="text-center mb-16">
						<h2 className="section-title">What Travelers Say</h2>
						<p className="section-subtitle">
							Real experiences from our satisfied travelers
						</p>
					</div>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
						{testimonials.map((testimonial, index) => (
							<div key={index} className="card p-8">
								<div className="flex items-center mb-4">
									{[...Array(testimonial.rating)].map(
										(_, i) => (
											<FaStar
												key={i}
												className="text-yellow-400"
											/>
										),
									)}
								</div>
								<p className="text-gray-600 mb-6 italic">
									"{testimonial.text}"
								</p>
								<div className="flex items-center">
									<img
										src={testimonial.image}
										alt={testimonial.name}
										className="w-12 h-12 rounded-full mr-4"
									/>
									<div>
										<h4 className="font-semibold">
											{testimonial.name}
										</h4>
										<p className="text-sm text-gray-500">
											{testimonial.location}
										</p>
									</div>
								</div>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* CTA Section */}
			<section className="py-20 bg-gradient-to-br from-secondary-600 to-secondary-800 text-white">
				<div className="container mx-auto px-4 text-center">
					<FaHeart className="text-6xl mx-auto mb-6" />
					<h2 className="text-4xl font-display font-bold mb-6">
						Ready to Explore Jharkhand?
					</h2>
					<p className="text-xl text-secondary-100 mb-8 max-w-2xl mx-auto">
						Let our AI-powered platform create the perfect itinerary
						for your unforgettable journey through Jharkhand
					</p>
					<Link
						to="/itinerary"
						className="btn bg-white text-secondary-600 hover:bg-gray-100 text-lg px-8 py-4"
					>
						Start Planning Now
						<FaArrowRight className="ml-2" />
					</Link>
				</div>
			</section>
		</div>
	);
};

export default Home;
