export type Cleanup = () => void;

export interface MotionEnv {
	reduced: boolean;
}

type Preference = "reduced" | "full";

const STORAGE_KEY = "motion-preference";
const systemQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function readStored(): Preference | null {
	try {
		const value = localStorage.getItem(STORAGE_KEY);
		return value === "reduced" || value === "full" ? value : null;
	} catch {
		return null;
	}
}

function store(preference: Preference): void {
	try {
		localStorage.setItem(STORAGE_KEY, preference);
	} catch {
		// Private mode or disabled storage: the choice still applies for this visit.
	}
}

let override: Preference | null = readStored();

export function prefersReducedMotion(): boolean {
	return override ? override === "reduced" : systemQuery.matches;
}

function syncDocument(reduced: boolean): void {
	document.documentElement.dataset.motion = reduced ? "reduced" : "full";
	document.querySelectorAll<HTMLButtonElement>("[data-motion-toggle]").forEach((button) => {
		button.setAttribute("aria-checked", String(!reduced));
		button.title = reduced ? "모션 켜기" : "모션 줄이기";
	});
}

/** Wires the motion switches and the OS setting; `onChange` runs whenever the effective preference flips. */
export function watchMotionPreference(onChange: (reduced: boolean) => void): Cleanup {
	const controller = new AbortController();
	let current = prefersReducedMotion();
	syncDocument(current);

	const apply = () => {
		const next = prefersReducedMotion();
		syncDocument(next);
		if (next !== current) {
			current = next;
			onChange(next);
		}
	};

	systemQuery.addEventListener("change", apply, { signal: controller.signal });

	document.querySelectorAll<HTMLButtonElement>("[data-motion-toggle]").forEach((button) => {
		button.addEventListener(
			"click",
			() => {
				override = prefersReducedMotion() ? "full" : "reduced";
				store(override);
				apply();
			},
			{ signal: controller.signal },
		);
	});

	return () => controller.abort();
}
