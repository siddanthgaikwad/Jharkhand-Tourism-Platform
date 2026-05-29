import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import {
	FaUser,
	FaEnvelope,
	FaLock,
	FaPhone,
	FaEye,
	FaEyeSlash,
	FaMountain,
	FaStore,
} from "react-icons/fa";

const Signup = () => {
	const navigate = useNavigate();
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [formData, setFormData] = useState({
		name: "",
		email: "",
		phone: "",
		password: "",
		confirmPassword: "",
		userType: "tourist",
		businessName: "", // for vendors
		agreeToTerms: false,
	});
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const handleChange = (e) => {
		const value =
			e.target.type === "checkbox" ? e.target.checked : e.target.value;
		setFormData({
			...formData,
			[e.target.name]: value,
		});
		setError("");
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError("");

		// Validation
		if (formData.password !== formData.confirmPassword) {
			setError("Passwords do not match");
			setLoading(false);
			return;
		}

		if (formData.password.length < 6) {
			setError("Password must be at least 6 characters");
			setLoading(false);
			return;
		}

		if (!formData.agreeToTerms) {
			setError("Please agree to the terms and conditions");
			setLoading(false);
			return;
		}

		try {
			await apiFetch("/auth/register", {
				method: "POST",
				skipAuth: true,
				body: JSON.stringify({
					name: formData.name,
					email: formData.email,
					password: formData.password,
					phone: formData.phone,
					userType: formData.userType,
					businessName:
						formData.userType === "vendor" ? formData.businessName : undefined,
				}),
			});

			alert("Account created successfully! Please login.");
			navigate("/login");
		} catch (err) {
			setError(err.message || "Registration failed. Please try again.");
		} finally {
			setLoading(false);
		}
	};

	const userTypes = [
		{
			type: "tourist",
			icon: FaUser,
			title: "Tourist",
			description: "Explore destinations & book trips",
		},
		{
			type: "vendor",
			icon: FaStore,
			title: "Vendor",
			description: "Sell products & homestays",
		},
	];

	return (
		<div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 pt-24 pb-12">
			<div className="container mx-auto px-4">
				<div className="max-w-2xl mx-auto">
					{/* Logo */}
					<div className="text-center mb-8">
						<div className="inline-flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700 p-4 rounded-2xl mb-4">
							<FaMountain className="text-white text-4xl" />
						</div>
						<h1 className="text-3xl font-display font-bold text-gray-900 mb-2">
							Create Account
						</h1>
						<p className="text-gray-600">
							Join Jharkhand Tourism community
						</p>
					</div>

					{/* Signup Form */}
					<div className="bg-white rounded-2xl shadow-xl p-8">
						<form onSubmit={handleSubmit} className="space-y-6">
							{/* User Type Selection */}
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-3">
									I want to register as
								</label>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									{userTypes.map((type) => {
										const Icon = type.icon;
										return (
											<button
												key={type.type}
												type="button"
												onClick={() =>
													setFormData({
														...formData,
														userType: type.type,
													})
												}
												className={`p-4 rounded-xl border-2 transition-all text-left ${
													formData.userType ===
													type.type
														? "border-primary-600 bg-primary-50"
														: "border-gray-200 hover:border-gray-300"
												}`}
											>
												<Icon
													className={`text-2xl mb-2 ${
														formData.userType ===
														type.type
															? "text-primary-600"
															: "text-gray-400"
													}`}
												/>
												<h3
													className={`font-medium mb-1 ${
														formData.userType ===
														type.type
															? "text-primary-600"
															: "text-gray-900"
													}`}
												>
													{type.title}
												</h3>
												<p className="text-xs text-gray-600">
													{type.description}
												</p>
											</button>
										);
									})}
								</div>
							</div>

							{/* Personal Information */}
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								{/* Name */}
								<div>
									<label
										htmlFor="name"
										className="block text-sm font-medium text-gray-700 mb-2"
									>
										Full Name
									</label>
									<div className="relative">
										<FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
										<input
											type="text"
											id="name"
											name="name"
											value={formData.name}
											onChange={handleChange}
											required
											className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
											placeholder="John Doe"
										/>
									</div>
								</div>

								{/* Email */}
								<div>
									<label
										htmlFor="email"
										className="block text-sm font-medium text-gray-700 mb-2"
									>
										Email Address
									</label>
									<div className="relative">
										<FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
										<input
											type="email"
											id="email"
											name="email"
											value={formData.email}
											onChange={handleChange}
											required
											className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
											placeholder="your@email.com"
										/>
									</div>
								</div>
							</div>

							{/* Phone & Business Name */}
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								{/* Phone */}
								<div>
									<label
										htmlFor="phone"
										className="block text-sm font-medium text-gray-700 mb-2"
									>
										Phone Number
									</label>
									<div className="relative">
										<FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
										<input
											type="tel"
											id="phone"
											name="phone"
											value={formData.phone}
											onChange={handleChange}
											required
											className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
											placeholder="+91 9876543210"
										/>
									</div>
								</div>

								{/* Business Name (for vendors) */}
								{formData.userType === "vendor" && (
									<div>
										<label
											htmlFor="businessName"
											className="block text-sm font-medium text-gray-700 mb-2"
										>
											Business Name
										</label>
										<div className="relative">
											<FaStore className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
											<input
												type="text"
												id="businessName"
												name="businessName"
												value={formData.businessName}
												onChange={handleChange}
												required={
													formData.userType ===
													"vendor"
												}
												className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
												placeholder="Your Business Name"
											/>
										</div>
									</div>
								)}
							</div>

							{/* Password Fields */}
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								{/* Password */}
								<div>
									<label
										htmlFor="password"
										className="block text-sm font-medium text-gray-700 mb-2"
									>
										Password
									</label>
									<div className="relative">
										<FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
										<input
											type={
												showPassword
													? "text"
													: "password"
											}
											id="password"
											name="password"
											value={formData.password}
											onChange={handleChange}
											required
											className="w-full pl-12 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
											placeholder="Min. 6 characters"
										/>
										<button
											type="button"
											onClick={() =>
												setShowPassword(!showPassword)
											}
											className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
										>
											{showPassword ? (
												<FaEyeSlash />
											) : (
												<FaEye />
											)}
										</button>
									</div>
								</div>

								{/* Confirm Password */}
								<div>
									<label
										htmlFor="confirmPassword"
										className="block text-sm font-medium text-gray-700 mb-2"
									>
										Confirm Password
									</label>
									<div className="relative">
										<FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
										<input
											type={
												showConfirmPassword
													? "text"
													: "password"
											}
											id="confirmPassword"
											name="confirmPassword"
											value={formData.confirmPassword}
											onChange={handleChange}
											required
											className="w-full pl-12 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
											placeholder="Re-enter password"
										/>
										<button
											type="button"
											onClick={() =>
												setShowConfirmPassword(
													!showConfirmPassword,
												)
											}
											className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
										>
											{showConfirmPassword ? (
												<FaEyeSlash />
											) : (
												<FaEye />
											)}
										</button>
									</div>
								</div>
							</div>

							{/* Terms & Conditions */}
							<div>
								<label className="flex items-start">
									<input
										type="checkbox"
										name="agreeToTerms"
										checked={formData.agreeToTerms}
										onChange={handleChange}
										className="w-4 h-4 mt-1 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
									/>
									<span className="ml-2 text-sm text-gray-700">
										I agree to the{" "}
										<Link
											to="/terms"
											className="text-primary-600 hover:text-primary-700 font-medium"
										>
											Terms & Conditions
										</Link>{" "}
										and{" "}
										<Link
											to="/privacy"
											className="text-primary-600 hover:text-primary-700 font-medium"
										>
											Privacy Policy
										</Link>
									</span>
								</label>
							</div>

							{/* Error Message */}
							{error && (
								<div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
									{error}
								</div>
							)}

							{/* Submit Button */}
							<button
								type="submit"
								disabled={loading}
								className="w-full bg-gradient-to-r from-primary-600 to-primary-700 text-white py-3 rounded-lg font-medium hover:shadow-lg transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
							>
								{loading
									? "Creating Account..."
									: "Create Account"}
							</button>
						</form>

						{/* Login Link */}
						<div className="mt-6 text-center">
							<p className="text-gray-600">
								Already have an account?{" "}
								<Link
									to="/login"
									className="text-primary-600 hover:text-primary-700 font-medium"
								>
									Login here
								</Link>
							</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

export default Signup;
