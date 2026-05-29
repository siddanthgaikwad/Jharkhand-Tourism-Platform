const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export function getAuthHeaders(includeAuth = true) {
	const token = localStorage.getItem("token");
	return {
		"Content-Type": "application/json",
		...(includeAuth && token ? { Authorization: `Bearer ${token}` } : {}),
	};
}

/**
 * @param {string} path - path after /api e.g. "/vendor/bootstrap"
 * @param {RequestInit & { skipAuth?: boolean }} options
 */
export async function apiFetch(path, options = {}) {
	const { skipAuth, ...rest } = options;
	const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
	const baseHeaders = getAuthHeaders(!skipAuth);
	const isFormData =
		typeof FormData !== "undefined" && rest.body instanceof FormData;
	if (isFormData) {
		delete baseHeaders["Content-Type"];
	}
	const res = await fetch(url, {
		...rest,
		headers: { ...baseHeaders, ...rest.headers },
	});
	const data = await res.json().catch(() => ({}));
	if (!res.ok) {
		const err = new Error(data.message || `Request failed (${res.status})`);
		err.status = res.status;
		err.data = data;
		throw err;
	}
	return data;
}

export { API_BASE };
