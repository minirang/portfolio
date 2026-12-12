import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** Page-level scroll choreography: dark sections open up from a card, sheet numbers and the hero drift apart. */
export function initScenes({ reduced }: MotionEnv): Cleanup {
	if (reduced) return () => {};

	const mm = gsap.matchMedia();

	mm.add("(min-width: 768px)", () => {
		gsap.utils.toArray<HTMLElement>(".section.theme-dark").forEach((section) => {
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

		// As each section scrolls away its content tips back and sinks into the page; the hero has its own exit.
		// Perspective lives in each element's own transform so the pinned timeline stage keeps its fixed positioning.
		const recede = gsap.utils.toArray<HTMLElement>("main > section:not(#about, #contact) > .container").map((block) =>
			gsap.fromTo(
				block,
				{ rotationX: 0, scale: 1, opacity: 1 },
				{
					rotationX: 7,
					scale: 0.93,
					opacity: 0.35,
					transformPerspective: 1400,
					transformOrigin: "50% 100%",
					ease: "power1.in",
					scrollTrigger: { trigger: block, start: "bottom 75%", end: "bottom 5%", scrub: true, refreshPriority: -1 },
				},
			),
		);
		// Everything inside these blocks is measured by other triggers, so flatten them before each measurement.
		const flatten = () => {
			for (const tween of recede) tween.progress(0);
		};
		ScrollTrigger.addEventListener("refreshInit", flatten);

		const hero = document.querySelector<HTMLElement>("#about");
		if (hero) {
			const exit = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
			gsap.to(".hero__copy", { yPercent: -12, ease: "none", scrollTrigger: exit });
			gsap.to(".hero__drawing", { yPercent: 14, scale: 0.94, ease: "none", scrollTrigger: exit });
		}

		return () => ScrollTrigger.removeEventListener("refreshInit", flatten);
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
