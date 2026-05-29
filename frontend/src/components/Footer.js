import React from "react";
import { Link } from "react-router-dom";
import {
	FaFacebookF,
	FaTwitter,
	FaInstagram,
	FaYoutube,
	FaMountain,
	FaPhone,
	FaEnvelope,
	FaMapMarkerAlt,
} from "react-icons/fa";

const Footer = () => {
	const currentYear = new Date().getFullYear();

	return (
		<footer className="bg-gray-900 text-gray-300">
			{/* Main Footer */}
			<div className="container mx-auto px-4 py-12">
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
					{/* About Section */}
					<div>
						<div className="flex items-center space-x-2 mb-4">
							<div className="bg-gradient-to-br from-primary-500 to-primary-700 p-2 rounded-lg">
								<FaMountain className="text-white text-xl" />
							</div>
							<h3 className="font-display font-bold text-xl text-white">
								Jharkhand Tourism
							</h3>
						</div>
						<p className="text-gray-400 mb-4">
							Discover the natural beauty, tribal culture, and
							hidden gems of Jharkhand. Your AI-powered guide to
							authentic experiences.
						</p>
						<div className="flex space-x-3">
							<a
								href="https://facebook.com"
								target="_blank"
								rel="noopener noreferrer"
								className="bg-gray-800 p-2 rounded-full hover:bg-primary-600 transition-colors"
							>
								<FaFacebookF />
							</a>
							<a
								href="https://twitter.com"
								target="_blank"
								rel="noopener noreferrer"
								className="bg-gray-800 p-2 rounded-full hover:bg-primary-600 transition-colors"
							>
								<FaTwitter />
							</a>
							<a
								href="https://instagram.com"
								target="_blank"
								rel="noopener noreferrer"
								className="bg-gray-800 p-2 rounded-full hover:bg-primary-600 transition-colors"
							>
								<FaInstagram />
							</a>
							<a
								href="https://youtube.com"
								target="_blank"
								rel="noopener noreferrer"
								className="bg-gray-800 p-2 rounded-full hover:bg-primary-600 transition-colors"
							>
								<FaYoutube />
							</a>
						</div>
					</div>

					{/* Quick Links */}
					<div>
						<h4 className="font-display font-semibold text-white text-lg mb-4">
							Quick Links
						</h4>
						<ul className="space-y-2">
							<li>
								<Link
									to="/destinations"
									className="hover:text-primary-500 transition-colors"
								>
									Destinations
								</Link>
							</li>
							<li>
								<Link
									to="/marketplace"
									className="hover:text-primary-500 transition-colors"
								>
									Marketplace
								</Link>
							</li>
							<li>
								<Link
									to="/itinerary"
									className="hover:text-primary-500 transition-colors"
								>
									Plan Your Trip
								</Link>
							</li>
							<li>
								<Link
									to="/about"
									className="hover:text-primary-500 transition-colors"
								>
									About Us
								</Link>
							</li>
							<li>
								<Link
									to="/contact"
									className="hover:text-primary-500 transition-colors"
								>
									Contact
								</Link>
							</li>
						</ul>
					</div>

					{/* Popular Destinations */}
					<div>
						<h4 className="font-display font-semibold text-white text-lg mb-4">
							Popular Destinations
						</h4>
						<ul className="space-y-2">
							<li className="hover:text-primary-500 transition-colors cursor-pointer">
								Netarhat
							</li>
							<li className="hover:text-primary-500 transition-colors cursor-pointer">
								Betla National Park
							</li>
							<li className="hover:text-primary-500 transition-colors cursor-pointer">
								Hundru Falls
							</li>
							<li className="hover:text-primary-500 transition-colors cursor-pointer">
								Deoghar Temple
							</li>
							<li className="hover:text-primary-500 transition-colors cursor-pointer">
								Patratu Valley
							</li>
						</ul>
					</div>

					{/* Contact Info */}
					<div>
						<h4 className="font-display font-semibold text-white text-lg mb-4">
							Contact Us
						</h4>
						<ul className="space-y-3">
							<li className="flex items-start space-x-3">
								<FaMapMarkerAlt className="text-primary-500 mt-1" />
								<span>
									Tourism Department, Government of Jharkhand,
									Ranchi - 834001
								</span>
							</li>
							<li className="flex items-center space-x-3">
								<FaPhone className="text-primary-500" />
								<span>+91 651 2491 337</span>
							</li>
							<li className="flex items-center space-x-3">
								<FaEnvelope className="text-primary-500" />
								<span>info@jharkhandtourism.gov.in</span>
							</li>
						</ul>
					</div>
				</div>
			</div>

			{/* Bottom Footer */}
			<div className="border-t border-gray-800">
				<div className="container mx-auto px-4 py-6">
					<div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
						<p className="text-gray-400 text-sm">
							© {currentYear} Jharkhand Tourism. All rights
							reserved.
						</p>
						<div className="flex space-x-6 text-sm">
							<Link
								to="/privacy"
								className="hover:text-primary-500 transition-colors"
							>
								Privacy Policy
							</Link>
							<Link
								to="/terms"
								className="hover:text-primary-500 transition-colors"
							>
								Terms of Service
							</Link>
							<Link
								to="/sitemap"
								className="hover:text-primary-500 transition-colors"
							>
								Sitemap
							</Link>
						</div>
					</div>
				</div>
			</div>
		</footer>
	);
};

export default Footer;
