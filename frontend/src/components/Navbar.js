import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
	FaBars,
	FaTimes,
	FaMountain,
	FaUser,
	FaSignOutAlt,
} from "react-icons/fa";

const Navbar = () => {
	const [isOpen, setIsOpen] = useState(false);
	const [scrolled, setScrolled] = useState(false);
	const [isLoggedIn, setIsLoggedIn] = useState(false);
	const [userType, setUserType] = useState("");
	const location = useLocation();
	const navigate = useNavigate();

	useEffect(() => {
		// Check if user is logged in
		const token = localStorage.getItem("token");
		const type = localStorage.getItem("userType");
		setIsLoggedIn(!!token);
		setUserType(type || "");
	}, [location]);

	useEffect(() => {
		const handleScroll = () => {
			setScrolled(window.scrollY > 50);
		};
		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	const navLinks = [
		{ name: "Home", path: "/" },
		{ name: "Destinations", path: "/destinations" },
		{ name: "Marketplace", path: "/marketplace" },
		{ name: "Plan Trip", path: "/itinerary" },
		{ name: "About", path: "/about" },
		{ name: "Contact", path: "/contact" },
	];

	const handleLogout = () => {
		localStorage.removeItem("token");
		localStorage.removeItem("userType");
		localStorage.removeItem("user");
		setIsLoggedIn(false);
		setUserType("");
		navigate("/");
	};

	// Check if we're on home page - only home page gets transparent navbar
	const isHomePage = location.pathname === "/";
	const shouldBeTransparent = isHomePage && !scrolled;

	return (
		<nav
			className={`fixed w-full z-50 transition-all duration-300 ${
				shouldBeTransparent ? "bg-transparent py-4" : "bg-white shadow-lg py-2"
			}`}
		>
			<div className="container mx-auto px-4">
				<div className="flex justify-between items-center">
					{/* Logo */}
					<Link to="/" className="flex items-center space-x-2 group">
						<div className="bg-gradient-to-br from-primary-500 to-primary-700 p-2 rounded-lg group-hover:scale-110 transition-transform">
							<FaMountain className="text-white text-2xl" />
						</div>
						<div>
							<h1
								className={`font-display font-bold text-xl ${
									shouldBeTransparent ? "text-white" : "text-gray-900"
								}`}
							>
								Jharkhand Tourism
							</h1>
							<p
								className={`text-xs ${
									shouldBeTransparent ? "text-gray-200" : "text-gray-600"
								}`}
							>
								Discover Natural Beauty
							</p>
						</div>
					</Link>

					{/* Desktop Navigation */}
					<div className="hidden md:flex items-center space-x-8">
						{navLinks.map((link) => (
							<Link
								key={link.path}
								to={link.path}
								className={`font-medium transition-colors relative group ${
									shouldBeTransparent ? "text-white" : "text-gray-700"
								} ${
									location.pathname === link.path
										? "text-primary-600"
										: "hover:text-primary-600"
								}`}
							>
								{link.name}
								<span
									className={`absolute -bottom-1 left-0 w-0 h-0.5 bg-primary-600 transition-all group-hover:w-full ${
										location.pathname === link.path
											? "w-full"
											: ""
									}`}
								></span>
							</Link>
						))}
					</div>

					{/* CTA Button */}
					<div className="hidden md:flex items-center space-x-4">
						{isLoggedIn ? (
							<>
								<Link
									to="/dashboard"
									className="text-sm font-medium text-gray-700 hover:text-primary-600"
								>
									Dashboard
								</Link>
								<div className="flex items-center space-x-2 px-4 py-2 bg-primary-50 rounded-lg">
									<FaUser className="text-primary-600" />
									<span className="text-sm font-medium text-primary-600 capitalize">
										{userType}
									</span>
								</div>
								<button
									onClick={handleLogout}
									className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 hover:text-red-600 border border-gray-300 rounded-lg hover:border-red-600 transition-all"
								>
									<FaSignOutAlt />
									<span>Logout</span>
								</button>
							</>
						) : (
							<>
								<Link
									to="/login"
									className="text-sm font-medium px-4 py-2 text-gray-700 hover:text-primary-600 border border-gray-300 rounded-lg hover:border-primary-600 transition-all"
								>
									Login
								</Link>
								<Link
									to="/signup"
									className="btn btn-primary text-sm"
								>
									Sign Up
								</Link>
							</>
						)}
					</div>

					{/* Mobile Menu Button */}
					<button
						onClick={() => setIsOpen(!isOpen)}
						className={`md:hidden text-2xl ${
							shouldBeTransparent ? "text-white" : "text-gray-900"
						}`}
					>
						{isOpen ? <FaTimes /> : <FaBars />}
					</button>
				</div>

				{/* Mobile Menu */}
				{isOpen && (
					<div className="md:hidden mt-4 pb-4 bg-white rounded-lg shadow-lg">
						{navLinks.map((link) => (
							<Link
								key={link.path}
								to={link.path}
								onClick={() => setIsOpen(false)}
								className={`block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors ${
									location.pathname === link.path
										? "bg-primary-50 text-primary-600 font-semibold"
										: ""
								}`}
							>
								{link.name}
							</Link>
						))}
						<div className="px-4 pt-2 space-y-2">
							{isLoggedIn ? (
								<>
									<Link
										to="/dashboard"
										onClick={() => setIsOpen(false)}
										className="block text-center px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-600 border border-gray-300 rounded-lg"
									>
										Dashboard
									</Link>
									<div className="flex items-center justify-center space-x-2 px-4 py-2 bg-primary-50 rounded-lg">
										<FaUser className="text-primary-600" />
										<span className="text-sm font-medium text-primary-600 capitalize">
											{userType}
										</span>
									</div>
									<button
										onClick={() => {
											handleLogout();
											setIsOpen(false);
										}}
										className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
									>
										<FaSignOutAlt />
										<span>Logout</span>
									</button>
								</>
							) : (
								<>
									<Link
										to="/login"
										onClick={() => setIsOpen(false)}
										className="block text-center px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-600 border border-gray-300 rounded-lg"
									>
										Login
									</Link>
									<Link
										to="/signup"
										onClick={() => setIsOpen(false)}
										className="btn btn-primary w-full text-center"
									>
										Sign Up
									</Link>
								</>
							)}
						</div>
					</div>
				)}
			</div>
		</nav>
	);
};

export default Navbar;
