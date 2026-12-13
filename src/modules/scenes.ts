import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** Page-level scroll choreography: dark sections open up from a card, the band swings level and sheet numbers drift. */
export function initScenes({ reduced }: MotionEnv): Cleanup {
	if (reduced) return () => {};

	const mm = gsap.matchMedia();

	mm.add({ cards: "(min-width: 768px)", wide: "(min-width: 1100px)" }, (context) => {
		const { cards, wide } = context.conditions ?? {};
		if (!cards) return;
		gsap.utils.toArray<HTMLElement>(".section.theme-dark").forEach((section) => {
			// On wide screens the skills sheet is reached through the hero's dark disc, so it is already open.
			if (wide && section.id === "skills") return;
			gsap.fromTo(
				section,
				{ "--open": 0 },
				{
					"--open": 1,
					ease: "none",
					scrollTrigger: { trigger: section, start: "top bottom", end: "top 25%", scrub: true },
				},
			);
		});
	});

	mm.add("(min-width: 0px)", () => {
		// The band comes in steeply tilted and oversized, then swings level as it crosses the screen.
		const band = document.querySelector<HTMLElement>("[data-marquee]");
		if (band) {
			gsap.fromTo(
				band,
				{ rotation: -7, scale: 1.14 },
				{
					rotation: 1.5,
					scale: 1,
					ease: "none",
					scrollTrigger: { trigger: band, start: "top bottom", end: "bottom top", scrub: 0.4 },
				},
			);
		}

		gsap.utils.toArray<HTMLElement>(".sheet-head__index").forEach((index) => {
			gsap.fromTo(
				index,
				{ yPercent: 30 },
				{
					yPercent: -30,
					ease: "none",
					scrollTrigger: { trigger: index.parentElement, start: "top bottom", end: "bottom top", scrub: true },
				},
			);
		});

		const wordmark = document.querySelector<HTMLElement>("[data-wordmark]");
		if (wordmark) {
			gsap.fromTo(
				wordmark,
				{ yPercent: 45 },
				{
					yPercent: 0,
					ease: "none",
					scrollTrigger: { trigger: wordmark.parentElement, start: "top bottom", end: "bottom bottom", scrub: true },
				},
			);
		}
	});

	return () => mm.revert();
}
