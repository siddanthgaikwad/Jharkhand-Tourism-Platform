import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
	FaShoppingBag,
	FaArrowLeft,
	FaLock,
	FaTruck,
	FaStore,
	FaMinus,
	FaPlus,
	FaTrash,
} from "react-icons/fa";
import { apiFetch } from "../services/api";
import {
	readCart,
	cartLineCount,
	clearCart,
	removeLine,
	updateQty,
} from "../utils/cartStorage";

const emptyAddr = {
	line1: "",
	line2: "",
	city: "",
	district: "",
	pincode: "",
	phone: "",
};

const Checkout = () => {
	const navigate = useNavigate();
	const [cart, setCart] = useState([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [done, setDone] = useState(null);
	const [fulfillmentType, setFulfillmentType] = useState("pickup");
	const [deliveryAddress, setDeliveryAddress] = useState(emptyAddr);
	const [customerNotes, setCustomerNotes] = useState("");

	useEffect(() => {
		setCart(readCart());
		const onUpdate = () => setCart(readCart());
		window.addEventListener("jh-cart-updated", onUpdate);
		window.addEventListener("storage", onUpdate);
		return () => {
			window.removeEventListener("jh-cart-updated", onUpdate);
			window.removeEventListener("storage", onUpdate);
		};
	}, []);

	const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

	useEffect(() => {
		if (!token) return;
		try {
			const raw = localStorage.getItem("user");
			if (raw) {
				const u = JSON.parse(raw);
				setDeliveryAddress((prev) => ({
					...prev,
					phone: prev.phone || u.phone || "",
				}));
			}
		} catch {
			/* ignore */
		}
	}, [token]);

	const total = useMemo(
		() =>
			cart.reduce(
				(s, i) => s + (Number(i.unitPrice) || 0) * (Number(i.quantity) || 0),
				0,
			),
		[cart],
	);

	const handleQuantityChange = (productId, quantity) => {
		setCart(updateQty(productId, quantity));
	};

	const handleQuantityStep = (line, delta) => {
		const nextQty = (Number(line.quantity) || 1) + delta;
		handleQuantityChange(line.productId, nextQty);
	};

	const handleRemoveLine = (productId) => {
		setCart(removeLine(productId));
	};

	const handlePlaceOrder = async () => {
		if (!token) {
			navigate("/login?return=/marketplace/checkout");
			return;
		}
		if (cart.length === 0) return;
		setLoading(true);
		setError("");
		try {
			const items = cart.map((c) => ({
				productId: c.productId,
				quantity: c.quantity,
			}));
			const body = {
				items,
				fulfillmentType,
				customerNotes: customerNotes.trim(),
			};
			if (fulfillmentType === "delivery") {
				body.deliveryAddress = deliveryAddress;
			}
			const json = await apiFetch("/orders/checkout", {
				method: "POST",
				body: JSON.stringify(body),
			});
			clearCart();
			setCart([]);
			setDone(json.data?.orders || []);
		} catch (e) {
			setError(e.message || "Could not place order");
		} finally {
			setLoading(false);
		}
	};

	if (done && done.length) {
		return (
			<div className="min-h-screen pt-24 pb-16 bg-gray-50">
				<div className="container mx-auto px-4 max-w-lg">
					<div className="bg-white rounded-2xl shadow-xl p-8 text-center">
						<div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600 mb-4">
							<FaShoppingBag className="text-2xl" />
						</div>
						<h1 className="text-2xl font-display font-bold text-gray-900 mb-2">
							Order placed
						</h1>
						<p className="text-gray-600 mb-6">
							Thank you. Your order
							{done.length > 1 ? "s have" : " has"} been recorded. Vendors will
							see them in their dashboard.
						</p>
						<ul className="text-left space-y-2 mb-8 text-sm text-gray-700">
							{done.map((o) => (
								<li
									key={o.orderNumber}
									className="flex justify-between border-b border-gray-100 pb-2"
								>
									<span className="font-mono">{o.orderNumber}</span>
									<span className="font-semibold">
										₹{Number(o.totalAmount).toLocaleString("en-IN")}
									</span>
								</li>
							))}
						</ul>
						<div className="flex flex-col sm:flex-row gap-3 justify-center">
							<Link
								to="/dashboard/tourist"
								className="btn btn-primary inline-flex justify-center"
							>
								View my orders
							</Link>
							<Link
								to="/marketplace"
								className="btn bg-gray-100 text-gray-800 hover:bg-gray-200 inline-flex justify-center"
							>
								Back to marketplace
							</Link>
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen pt-24 pb-16 bg-gray-50">
			<div className="container mx-auto px-4 max-w-4xl">
				<button
					type="button"
					onClick={() => navigate(-1)}
					className="flex items-center text-primary-600 hover:text-primary-800 mb-6 text-sm font-medium"
				>
					<FaArrowLeft className="mr-2" />
					Back
				</button>

				<h1 className="text-3xl font-display font-bold text-gray-900 mb-2">
					Checkout
				</h1>
				<p className="text-gray-600 mb-8">
					Choose delivery or pickup, then confirm. Payment is simulated as paid for
					this demo.
				</p>

				{cart.length === 0 && !done ? (
					<div className="bg-white rounded-xl shadow p-8 text-center">
						<p className="text-gray-600 mb-4">Your cart is empty.</p>
						<Link to="/marketplace" className="btn btn-primary">
							Browse marketplace
						</Link>
					</div>
				) : (
					<div className="grid gap-8 lg:grid-cols-5">
						<div className="lg:col-span-3 space-y-6">
							<div className="bg-white rounded-xl shadow p-6">
								<h2 className="text-lg font-bold text-gray-900 mb-4">
									Delivery or pickup
								</h2>
								<div className="grid sm:grid-cols-2 gap-3">
									<button
										type="button"
										onClick={() => setFulfillmentType("delivery")}
										className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-colors ${fulfillmentType === "delivery"
												? "border-primary-600 bg-primary-50"
												: "border-gray-200 hover:border-gray-300"
											}`}
									>
										<FaTruck className="text-xl text-primary-600 shrink-0" />
										<div>
											<p className="font-semibold text-gray-900">Delivery</p>
											<p className="text-xs text-gray-600">
												Ship to your address. Vendor manages dispatch.
											</p>
										</div>
									</button>
									<button
										type="button"
										onClick={() => setFulfillmentType("pickup")}
										className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-colors ${fulfillmentType === "pickup"
												? "border-primary-600 bg-primary-50"
												: "border-gray-200 hover:border-gray-300"
											}`}
									>
										<FaStore className="text-xl text-primary-600 shrink-0" />
										<div>
											<p className="font-semibold text-gray-900">Pickup</p>
											<p className="text-xs text-gray-600">
												Collect from the vendor or agreed location.
											</p>
										</div>
									</button>
								</div>

								{fulfillmentType === "delivery" && (
									<div className="mt-6 space-y-3">
										<p className="text-sm font-medium text-gray-700">
											Delivery address
										</p>
										<input
											type="text"
											placeholder="Address line 1 *"
											value={deliveryAddress.line1}
											onChange={(e) =>
												setDeliveryAddress((a) => ({
													...a,
													line1: e.target.value,
												}))
											}
											className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
										/>
										<input
											type="text"
											placeholder="Address line 2 (optional)"
											value={deliveryAddress.line2}
											onChange={(e) =>
												setDeliveryAddress((a) => ({
													...a,
													line2: e.target.value,
												}))
											}
											className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
										/>
										<div className="grid sm:grid-cols-2 gap-3">
											<input
												type="text"
												placeholder="City *"
												value={deliveryAddress.city}
												onChange={(e) =>
													setDeliveryAddress((a) => ({
														...a,
														city: e.target.value,
													}))
												}
												className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
											/>
											<input
												type="text"
												placeholder="District *"
												value={deliveryAddress.district}
												onChange={(e) =>
													setDeliveryAddress((a) => ({
														...a,
														district: e.target.value,
													}))
												}
												className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
											/>
										</div>
										<div className="grid sm:grid-cols-2 gap-3">
											<input
												type="text"
												placeholder="PIN code *"
												value={deliveryAddress.pincode}
												onChange={(e) =>
													setDeliveryAddress((a) => ({
														...a,
														pincode: e.target.value,
													}))
												}
												className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
											/>
											<input
												type="tel"
												placeholder="Phone *"
												value={deliveryAddress.phone}
												onChange={(e) =>
													setDeliveryAddress((a) => ({
														...a,
														phone: e.target.value,
													}))
												}
												className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
											/>
										</div>
									</div>
								)}

								<div className="mt-6">
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Notes for the vendor (optional)
									</label>
									<textarea
										value={customerNotes}
										onChange={(e) => setCustomerNotes(e.target.value)}
										rows={2}
										placeholder="Gate code, landmarks, preferred time…"
										className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
									/>
								</div>
							</div>

							<div className="space-y-4">
								<h2 className="text-lg font-bold text-gray-900">Cart</h2>
								{cart.map((line) => (
									<div
										key={line.productId}
										className="bg-white rounded-xl shadow p-4 flex flex-col sm:flex-row gap-4"
									>
										<img
											src={line.image}
											alt=""
											className="w-24 h-24 object-cover rounded-lg"
										/>
										<div className="flex-1 min-w-0">
											<h3 className="font-semibold text-gray-900 truncate">
												{line.name}
											</h3>
											<p className="text-xs text-gray-500 capitalize">
												{line.productType}
												{line.meta ? ` · ${line.meta}` : ""}
											</p>
											<p className="text-sm text-gray-600 mt-1">
												₹{Number(line.unitPrice).toLocaleString("en-IN")}
												{line.productType === "homestay" ? " / night" : ""}
												{" × "}
												{line.quantity}
											</p>
											<div className="mt-4 flex flex-wrap items-center gap-3">
												<div className="inline-flex items-center rounded-lg border border-gray-300 overflow-hidden">
													<button
														type="button"
														onClick={() => handleQuantityStep(line, -1)}
														disabled={(Number(line.quantity) || 1) <= 1}
														className="px-3 py-2 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
														aria-label={`Decrease quantity for ${line.name}`}
													>
														<FaMinus className="text-xs" />
													</button>
													<label
														className="sr-only"
														htmlFor={`cart-qty-${line.productId}`}
													>
														Quantity
													</label>
													<input
														id={`cart-qty-${line.productId}`}
														type="number"
														min={1}
														value={line.quantity}
														onChange={(e) =>
															handleQuantityChange(
																line.productId,
																e.target.value,
															)
														}
														className="w-16 border-x border-gray-300 py-2 text-center text-sm focus:outline-none"
													/>
													<button
														type="button"
														onClick={() => handleQuantityStep(line, 1)}
														className="px-3 py-2 text-gray-700 hover:bg-gray-100"
														aria-label={`Increase quantity for ${line.name}`}
													>
														<FaPlus className="text-xs" />
													</button>
												</div>
												<button
													type="button"
													onClick={() => handleRemoveLine(line.productId)}
													className="inline-flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700"
												>
													<FaTrash className="text-xs" />
													Remove
												</button>
											</div>
										</div>
										<div className="text-left sm:text-right">
											<p className="font-bold text-primary-600">
												₹
												{(
													(Number(line.unitPrice) || 0) *
													(Number(line.quantity) || 0)
												).toLocaleString("en-IN")}
											</p>
										</div>
									</div>
								))}
							</div>
						</div>

						<div className="lg:col-span-2">
							<div className="bg-white rounded-xl shadow p-6 sticky top-24">
								<h2 className="text-lg font-bold text-gray-900 mb-4">Summary</h2>
								<div className="flex justify-between text-gray-600 mb-2">
									<span>Items</span>
									<span>{cartLineCount(cart)}</span>
								</div>
								<div className="flex justify-between text-sm text-gray-600 mb-2">
									<span>Fulfillment</span>
									<span className="capitalize">{fulfillmentType}</span>
								</div>
								<div className="flex justify-between text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">
									<span>Total</span>
									<span>₹{total.toLocaleString("en-IN")}</span>
								</div>

								{!token && (
									<p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg p-3 mt-4">
										<FaLock className="inline mr-1" />
										Sign in as a tourist to place your order.
									</p>
								)}

								{error && (
									<div className="mt-4 text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg p-3">
										{error}
									</div>
								)}

								<button
									type="button"
									disabled={loading || cart.length === 0}
									onClick={handlePlaceOrder}
									className="w-full mt-6 btn btn-primary py-3 disabled:opacity-50"
								>
									{loading
										? "Placing order…"
										: token
											? "Place order"
											: "Sign in to order"}
								</button>
								{!token && (
									<Link
										to="/login?return=/marketplace/checkout"
										className="block text-center text-sm text-primary-600 mt-3"
									>
										Go to login
									</Link>
								)}
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default Checkout;
