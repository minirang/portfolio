import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

const LIGHT = 250;
const HEAVY = 900;

/** The footer wordmark uses the variable weight axis: letters near the cursor swell, the rest stay thin. */
export function initWordmark({ reduced }: MotionEnv): Cleanup {
	const wordmark = document.querySelector<HTMLElement>("[data-wordmark]");
	const area = wordmark?.closest<HTMLElement>("footer");
	if (!wordmark || !area || reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
		return () => {};
	}

	const text = wordmark.textContent ?? "";
	const letters = [...text].map((char) => {
		const span = document.createElement("span");
		span.textContent = char;
		return span;
	});
	wordmark.replaceChildren(...letters);

	const setters = letters.map((letter) => gsap.quickTo(letter, "fontWeight", { duration: 0.7, ease: "power3.out" }));
	const controller = new AbortController();

	area.addEventListener(
		"pointermove",
		(event) => {
			const reach = wordmark.getBoundingClientRect().width * 0.28;
			letters.forEach((letter, i) => {
				const rect = letter.getBoundingClientRect();
				const distance = Math.hypot(event.clientX - (rect.left + rect.width / 2), (event.clientY - (rect.top + rect.height / 2)) * 0.6);
				const closeness = Math.max(0, 1 - distance / reach);
				setters[i]?.(LIGHT + (HEAVY - LIGHT) * closeness * closeness);
			});
		},
		{ signal: controller.signal },
	);
	area.addEventListener(
		"pointerleave",
		() => {
			setters.forEach((set) => {
				set(LIGHT);
			});
		},
		{ signal: controller.signal },
	);

	return () => {
		controller.abort();
		gsap.killTweensOf(letters);
		wordmark.textContent = text;
	};
}
