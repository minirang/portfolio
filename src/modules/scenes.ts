import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** Page-level scroll choreography: dark sections open up from a card, sheet numbers and the hero drift apart. */
export function initScenes({ reduced }: MotionEnv): Cleanup {
	if (reduced) return () => {};

	const mm = gsap.matchMedia();

	mm.add("(min-width: 768px)", () => {
		gsap.utils.toArray<HTMLElement>(".section.theme-dark").forEach((section) => {
			gsap.fromTo(
				section,
				{ clipPath: "inset(0% 3.5% 0% 3.5% round 40px)" },
				{
					clipPath: "inset(0% 0% 0% 0% round 0px)",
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
