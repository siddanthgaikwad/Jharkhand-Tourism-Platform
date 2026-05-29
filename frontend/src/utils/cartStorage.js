export const CART_KEY = "jh_marketplace_cart";

export function readCart() {
	try {
		const raw = localStorage.getItem(CART_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

export function writeCart(cart) {
	localStorage.setItem(CART_KEY, JSON.stringify(cart));
	if (typeof window !== "undefined") {
		window.dispatchEvent(new Event("jh-cart-updated"));
	}
}

export function cartLineCount(cart) {
	return cart.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
}

/**
 * @param {object} line - { productId, vendorId, name, productType, unitPrice, quantity, image }
 */
export function addOrMergeLine(line) {
	const cart = readCart();
	const pid = String(line.productId);
	const qty = Math.max(1, Math.floor(Number(line.quantity) || 1));
	const idx = cart.findIndex((c) => c.productId === pid);
	if (idx >= 0) {
		cart[idx].quantity = (Number(cart[idx].quantity) || 0) + qty;
	} else {
		cart.push({
			...line,
			productId: pid,
			quantity: qty,
		});
	}
	writeCart(cart);
	return cart;
}

export function removeLine(productId) {
	const pid = String(productId);
	const cart = readCart().filter((c) => c.productId !== pid);
	writeCart(cart);
	return cart;
}

export function updateQty(productId, quantity) {
	const q = Math.max(1, Math.floor(Number(quantity) || 1));
	const cart = readCart().map((c) => {
		if (c.productId !== String(productId)) return c;
		const next = { ...c, quantity: q };
		if (next.productType === "homestay") {
			next.meta = `${q} night${q > 1 ? "s" : ""}`;
		}
		return next;
	});
	writeCart(cart);
	return cart;
}

export function clearCart() {
	writeCart([]);
}
