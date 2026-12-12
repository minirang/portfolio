import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** The contact heading builds itself letter by letter as it scrolls into view: each letter flips up in 3D and flashes mint. */
export function initHeadline({ reduced }: MotionEnv): Cleanup {
	const heading = document.querySelector<HTMLElement>("[data-headline]");
	if (!heading || reduced) return () => {};

	const ctx = gsap.context(() => {
		let timeline: gsap.core.Timeline | undefined;
		SplitText.create(heading, {
			type: "lines,chars",
			linesClass: "headline__line",
			charsClass: "headline__char",
			autoSplit: true,
			onSplit(self) {
				timeline?.revert();
				timeline = gsap.timeline({
					scrollTrigger: { trigger: heading, start: "top 92%", end: "top 30%", scrub: 0.6 },
				});
				timeline
					.from(self.chars, {
						yPercent: 110,
						rotationX: -100,
						opacity: 0,
						transformOrigin: "50% 100% -0.4em",
						ease: "back.out(1.6)",
						stagger: 0.06,
						duration: 0.6,
					})
					.fromTo(
						self.chars,
						{ color: "#74e8b8" },
						{ color: "#efe8df", ease: "none", stagger: 0.06, duration: 0.5 },
						0.25,
					);
			},
		});
	});

	return () => ctx.revert();
}
