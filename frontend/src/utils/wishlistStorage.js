export const WISHLIST_KEY = "jh_marketplace_wishlist";

export function readWishlist() {
	try {
		const raw = localStorage.getItem(WISHLIST_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

export function writeWishlist(list) {
	localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
	if (typeof window !== "undefined") {
		window.dispatchEvent(new Event("jh-wishlist-updated"));
	}
}

/**
 * @param {{ productId: string, name?: string, image?: string, type?: string }} entry
 * @returns {{ list: object[], added: boolean }}
 */
export function toggleWishlistProduct(entry) {
	const list = readWishlist();
	const pid = String(entry.productId);
	const idx = list.findIndex((w) => String(w.productId) === pid);
	let added = false;
	if (idx >= 0) {
		list.splice(idx, 1);
		added = false;
	} else {
		list.push({
			productId: pid,
			name: entry.name || "",
			image: entry.image || "",
			type: entry.type || "handicraft",
			savedAt: Date.now(),
		});
		added = true;
	}
	writeWishlist(list);
	return { list, added };
}

export function isWishlisted(productId) {
	const pid = String(productId);
	return readWishlist().some((w) => String(w.productId) === pid);
}

export function wishlistCount(list) {
	return Array.isArray(list) ? list.length : readWishlist().length;
}
