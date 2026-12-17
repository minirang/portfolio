import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** Page-level scroll choreography: dark sections open up from a card, the headline turns back into a draft and the band swings level. */
export function initScenes({ reduced }: MotionEnv): Cleanup {
	if (reduced) return () => {};

	const mm = gsap.matchMedia();

	// Starts below the 744px of an iPad mini held upright.
	mm.add("(min-width: 720px)", () => {
		const sheets: HTMLElement[] = [];
		gsap.utils.toArray<HTMLElement>(".section.theme-dark").forEach((section) => {
			// A sheet reached through the gear portal is already open (the pin wraps the portal in a spacer).
			const before = section.previousElementSibling;
			if (before?.matches("[data-portal]") || before?.firstElementChild?.matches("[data-portal]")) return;
			const sheet = document.createElement("span");
			sheet.className = "section__sheet";
			sheet.setAttribute("aria-hidden", "true");
			const cap = document.createElement("span");
			cap.className = "section__cap";
			sheet.append(cap);
			section.prepend(sheet);
			section.classList.add("has-sheet");
			sheets.push(sheet);
			gsap
				.timeline({
					defaults: { ease: "none" },
					scrollTrigger: { trigger: section, start: "top bottom", end: "top 25%", scrub: 0.3 },
				})
				.fromTo(sheet, { scaleX: 0.93 }, { scaleX: 1 }, 0)
				.fromTo(cap, { borderRadius: "40px 40px 0px 0px" }, { borderRadius: "0px 0px 0px 0px" }, 0);
		});

		const hero = document.querySelector<HTMLElement>("#about");
		if (hero) {
			const exit = { trigger: hero, start: "top top", end: "bottom top", scrub: 0.3 };
			gsap.to(".hero__drawing", { yPercent: 14, scale: 0.94, ease: "none", scrollTrigger: exit });
		}

		return () => {
			sheets.forEach((sheet) => {
				sheet.parentElement?.classList.remove("has-sheet");
				sheet.remove();
			});
		};
	});

	mm.add("(min-width: 0px)", () => {
		// Leaving the hero, the headline turns back into a draft: the ink drains out of the letters until only their
		// outlines remain, then the outlines fade where they stand.
		const hero = document.querySelector<HTMLElement>("#about");
		const title = hero?.querySelector<HTMLElement>(".hero__title");
		if (hero && title) {
			const inks = [...title.querySelectorAll<HTMLElement>("[data-hero-line], .hero__accent")];
			gsap
				.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "55% top", scrub: 0.5 } })
				.fromTo(title, { "--outline": "0px" }, { "--outline": "1.2px", ease: "none", duration: 0.15, immediateRender: false }, 0)
				.to(inks, { color: "rgb(0 0 0 / 0)", ease: "power1.in", duration: 0.4 }, 0.05)
				.fromTo(
					title.querySelectorAll(".hero__line"),
					{ opacity: 1 },
					{ opacity: 0, ease: "power1.in", duration: 0.45, stagger: 0.06, immediateRender: false },
					0.45,
				)
				.fromTo(
					hero.querySelectorAll(".hero__underline path"),
					{ strokeDashoffset: 0 },
					// Not rendered up front, so the intro can still draw the underline in.
					{ strokeDashoffset: -1, ease: "power1.inOut", duration: 0.3, immediateRender: false },
					0.1,
				);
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
					scrollTrigger: { trigger: index.parentElement, start: "top bottom", end: "bottom top", scrub: 0.3 },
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
					scrollTrigger: { trigger: wordmark.parentElement, start: "top bottom", end: "bottom bottom", scrub: 0.3 },
				},
			);
		}
	});

	return () => mm.revert();
}
