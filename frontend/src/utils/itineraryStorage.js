const KEY = "jh_saved_itinerary_ids";
const MAX_IDS = 50;

export function readSavedItineraryIds() {
	try {
		const raw = localStorage.getItem(KEY);
		const arr = raw ? JSON.parse(raw) : [];
		return Array.isArray(arr) ? arr.map(String).filter(Boolean) : [];
	} catch {
		return [];
	}
}

/** Remember a plan id on this device (guest or extra bookmark). */
export function addSavedItineraryId(id) {
	const pid = String(id);
	const next = [pid, ...readSavedItineraryIds().filter((x) => x !== pid)].slice(
		0,
		MAX_IDS,
	);
	localStorage.setItem(KEY, JSON.stringify(next));
	if (typeof window !== "undefined") {
		window.dispatchEvent(new Event("jh-itinerary-saved"));
	}
}

export function removeSavedItineraryId(id) {
	const pid = String(id);
	const next = readSavedItineraryIds().filter((x) => x !== pid);
	localStorage.setItem(KEY, JSON.stringify(next));
	if (typeof window !== "undefined") {
		window.dispatchEvent(new Event("jh-itinerary-saved"));
	}
}
