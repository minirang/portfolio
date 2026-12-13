import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** Page-level scroll choreography: dark sections open up from a card, the headline breaks apart and the band swings level. */
export function initScenes({ reduced }: MotionEnv): Cleanup {
	if (reduced) return () => {};

	const mm = gsap.matchMedia();

	mm.add("(min-width: 768px)", () => {
		gsap.utils.toArray<HTMLElement>(".section.theme-dark").forEach((section) => {
			// A sheet reached through the gear portal is already open (the pin wraps the portal in a spacer).
			const before = section.previousElementSibling;
			if (before?.matches("[data-portal]") || before?.firstElementChild?.matches("[data-portal]")) return;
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

		const hero = document.querySelector<HTMLElement>("#about");
		if (hero) {
			const exit = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
			gsap.to(".hero__copy", { yPercent: -12, ease: "none", scrollTrigger: exit });
			gsap.to(".hero__drawing", { yPercent: 14, scale: 0.94, ease: "none", scrollTrigger: exit });
		}
	});

	mm.add("(min-width: 0px)", () => {
		// The headline breaks apart as the hero leaves: alternate lines slide out to opposite sides.
		const hero = document.querySelector<HTMLElement>("#about");
		if (hero) {
			gsap.utils.toArray<HTMLElement>(".hero__line").forEach((line, i) => {
				gsap.to(line, {
					x: () => (i % 2 === 0 ? -1 : 1) * window.innerWidth * 0.18,
					ease: "power1.in",
					scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true },
				});
			});
		}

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
