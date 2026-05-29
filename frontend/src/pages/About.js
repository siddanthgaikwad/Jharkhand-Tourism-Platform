import React from "react";
import { FaLeaf, FaUsers, FaHeart, FaGlobeAsia, FaAward } from "react-icons/fa";

const About = () => {
	const team = [
		{
			name: "Tourism Department",
			role: "Government of Jharkhand",
			image: "https://i.pravatar.cc/150?img=11",
		},
		{
			name: "Development Team",
			role: "Technology Partners",
			image: "https://i.pravatar.cc/150?img=13",
		},
		{
			name: "Local Communities",
			role: "Cultural Ambassadors",
			image: "https://i.pravatar.cc/150?img=14",
		},
	];

	const stats = [
		{ number: "50+", label: "Destinations" },
		{ number: "10K+", label: "Happy Travelers" },
		{ number: "500+", label: "Local Artisans" },
		{ number: "100+", label: "Homestays" },
	];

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
						About Us
					</h1>
					<p className="text-xl md:text-2xl">
						Empowering tourism, enriching communities
					</p>
				</div>
			</section>

			{/* Mission */}
			<section className="py-20 bg-white">
				<div className="container mx-auto px-4">
					<div className="max-w-4xl mx-auto text-center">
						<h2 className="section-title mb-6">Our Mission</h2>
						<p className="text-xl text-gray-600 leading-relaxed mb-8">
							To transform Jharkhand into a premier tourist
							destination by leveraging AI-powered technology,
							preserving tribal culture, promoting sustainable
							tourism, and creating economic opportunities for
							local communities.
						</p>
					</div>
				</div>
			</section>

			{/* Values */}
			<section className="py-20 bg-gray-50">
				<div className="container mx-auto px-4">
					<h2 className="section-title text-center mb-12">
						Our Values
					</h2>
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
						<div className="card p-8 text-center">
							<FaLeaf className="text-5xl text-secondary-600 mx-auto mb-4" />
							<h3 className="text-xl font-display font-semibold mb-3">
								Sustainability
							</h3>
							<p className="text-gray-600">
								Eco-friendly tourism protecting natural
								resources
							</p>
						</div>
						<div className="card p-8 text-center">
							<FaUsers className="text-5xl text-primary-600 mx-auto mb-4" />
							<h3 className="text-xl font-display font-semibold mb-3">
								Community First
							</h3>
							<p className="text-gray-600">
								Empowering local communities and artisans
							</p>
						</div>
						<div className="card p-8 text-center">
							<FaHeart className="text-5xl text-red-600 mx-auto mb-4" />
							<h3 className="text-xl font-display font-semibold mb-3">
								Authentic Experiences
							</h3>
							<p className="text-gray-600">
								Genuine cultural immersion and local connections
							</p>
						</div>
						<div className="card p-8 text-center">
							<FaGlobeAsia className="text-5xl text-blue-600 mx-auto mb-4" />
							<h3 className="text-xl font-display font-semibold mb-3">
								Innovation
							</h3>
							<p className="text-gray-600">
								AI-powered solutions for modern travelers
							</p>
						</div>
					</div>
				</div>
			</section>

			{/* Stats */}
			<section className="py-20 bg-gradient-to-br from-primary-600 to-primary-800 text-white">
				<div className="container mx-auto px-4">
					<div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
						{stats.map((stat, index) => (
							<div key={index}>
								<div className="text-5xl font-bold mb-2">
									{stat.number}
								</div>
								<div className="text-primary-100">
									{stat.label}
								</div>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Story */}
			<section className="py-20 bg-white">
				<div className="container mx-auto px-4">
					<div className="max-w-4xl mx-auto">
						<h2 className="section-title text-center mb-12">
							Our Story
						</h2>
						<div className="prose prose-lg mx-auto">
							<p className="text-gray-600 mb-6">
								Jharkhand, blessed with spectacular natural
								beauty, rich tribal heritage, and diverse
								wildlife, remained one of India's best-kept
								secrets. Despite having breathtaking waterfalls
								like Hundru and Jonha, lush forests of Betla,
								and the spiritual sanctity of Deoghar, the state
								struggled to attract tourists due to lack of
								digital infrastructure and organized
								information.
							</p>
							<p className="text-gray-600 mb-6">
								In 2026, the Government of Jharkhand partnered
								with technology experts and local communities to
								create this comprehensive digital platform. Our
								goal was simple yet ambitious: to make Jharkhand
								tourism accessible, organized, and beneficial
								for everyone.
							</p>
							<p className="text-gray-600 mb-6">
								What makes us unique is our AI-powered approach
								combined with authentic local experiences. We
								don't just help tourists plan trips; we connect
								them with real people, authentic culture, and
								sustainable practices that benefit local
								communities.
							</p>
							<p className="text-gray-600">
								Today, we're proud to support over 500 local
								artisans, 100+ homestays, and have helped
								thousands of travelers discover the magic of
								Jharkhand while contributing to the state's
								economic growth and cultural preservation.
							</p>
						</div>
					</div>
				</div>
			</section>

			{/* Team */}
			<section className="py-20 bg-gray-50">
				<div className="container mx-auto px-4">
					<h2 className="section-title text-center mb-12">
						Our Team
					</h2>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
						{team.map((member, index) => (
							<div key={index} className="card p-8 text-center">
								<img
									src={member.image}
									alt={member.name}
									className="w-32 h-32 rounded-full mx-auto mb-4 object-cover"
								/>
								<h3 className="text-xl font-display font-semibold mb-2">
									{member.name}
								</h3>
								<p className="text-gray-600">{member.role}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Awards */}
			<section className="py-20 bg-white">
				<div className="container mx-auto px-4">
					<div className="max-w-4xl mx-auto">
						<h2 className="section-title text-center mb-12">
							Recognition
						</h2>
						<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
							<div className="text-center p-6">
								<FaAward className="text-5xl text-yellow-500 mx-auto mb-4" />
								<h3 className="font-semibold mb-2">
									Best Tourism Initiative 2026
								</h3>
								<p className="text-sm text-gray-600">
									Ministry of Tourism
								</p>
							</div>
							<div className="text-center p-6">
								<FaAward className="text-5xl text-yellow-500 mx-auto mb-4" />
								<h3 className="font-semibold mb-2">
									Digital India Award
								</h3>
								<p className="text-sm text-gray-600">
									Government of India
								</p>
							</div>
							<div className="text-center p-6">
								<FaAward className="text-5xl text-yellow-500 mx-auto mb-4" />
								<h3 className="font-semibold mb-2">
									Sustainable Tourism Leader
								</h3>
								<p className="text-sm text-gray-600">
									UN Tourism
								</p>
							</div>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
};

export default About;
