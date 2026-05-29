import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiFetch } from "../services/api";
import {
	FaEnvelope,
	FaLock,
	FaEye,
	FaEyeSlash,
	FaMountain,
} from "react-icons/fa";

const Login = () => {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const rawReturn = searchParams.get("return") || "";
	const returnTo =
		rawReturn.startsWith("/") && !rawReturn.startsWith("//")
			? rawReturn
			: "";
	const [showPassword, setShowPassword] = useState(false);
	const [formData, setFormData] = useState({
		email: "",
		password: "",
	});
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const handleChange = (e) => {
		setFormData({
			...formData,
			[e.target.name]: e.target.value,
		});
		setError("");
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError("");

		try {
			const json = await apiFetch("/auth/login", {
				method: "POST",
				skipAuth: true,
				body: JSON.stringify({
					email: formData.email,
					password: formData.password,
				}),
			});

			const { user, token } = json.data;
			localStorage.setItem("token", token);
			localStorage.setItem("userType", user.userType || "tourist");
			localStorage.setItem("user", JSON.stringify(user));

			const dashboardByRole =
				user.userType === "admin"
					? "/dashboard/admin"
					: user.userType === "vendor"
						? "/dashboard/vendor"
						: "/dashboard/tourist";
			const safeReturn =
				returnTo &&
				returnTo !== "/dashboard" &&
				!returnTo.startsWith("/login")
					? returnTo
					: "";
			navigate(safeReturn || dashboardByRole);
		} catch (err) {
			setError(err.message || "Invalid credentials. Please try again.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 pt-24 pb-12">
			<div className="container mx-auto px-4">
				<div className="max-w-md mx-auto">
					{/* Logo */}
					<div className="text-center mb-8">
						<div className="inline-flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700 p-4 rounded-2xl mb-4">
							<FaMountain className="text-white text-4xl" />
						</div>
						<h1 className="text-3xl font-display font-bold text-gray-900 mb-2">
							Welcome Back
						</h1>
						<p className="text-gray-600">
							Login to continue your journey
						</p>
					</div>

					{/* Login Form */}
					<div className="bg-white rounded-2xl shadow-xl p-8">
						<form onSubmit={handleSubmit} className="space-y-6">
							{/* Email Field */}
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

							{/* Password Field */}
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
											showPassword ? "text" : "password"
										}
										id="password"
										name="password"
										value={formData.password}
										onChange={handleChange}
										required
										className="w-full pl-12 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
										placeholder="Enter your password"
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

							{/* Remember Me & Forgot Password */}
							<div className="flex items-center justify-between">
								<label className="flex items-center">
									<input
										type="checkbox"
										className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
									/>
									<span className="ml-2 text-sm text-gray-700">
										Remember me
									</span>
								</label>
								<Link
									to="/forgot-password"
									className="text-sm text-primary-600 hover:text-primary-700 font-medium"
								>
									Forgot password?
								</Link>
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
								{loading ? "Logging in..." : "Login"}
							</button>
						</form>

						{/* Signup Link */}
						<div className="mt-6 text-center">
							<p className="text-gray-600">
								Don't have an account?{" "}
								<Link
									to="/signup"
									className="text-primary-600 hover:text-primary-700 font-medium"
								>
									Sign up here
								</Link>
							</p>
						</div>

						<div className="mt-6 pt-6 border-t border-gray-200">
							<p className="text-xs text-gray-500 text-center">
								After login you are sent to the correct dashboard for your account (tourist, vendor,
								or admin). The API must be running (e.g.{" "}
								<code className="text-gray-700">http://localhost:5000</code>).
							</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

export default Login;
