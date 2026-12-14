import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import type { Cleanup, MotionEnv } from "../lib/motion";

export function initReveal({ reduced }: MotionEnv): Cleanup {
	if (reduced) return () => {};

	const ctx = gsap.context(() => {
		const items = gsap.utils.toArray<HTMLElement>("[data-reveal]");
		// Content already scrolled past (e.g. after toggling motion mid-page) should not replay.
		// The horizontal timeline already shows its milestones, so they must not fade in a second time.
		const passed = items.filter(
			(item) => item.getBoundingClientRect().bottom < 0 || item.closest("[data-journey].is-horizontal") !== null,
		);
		if (passed.length) gsap.set(passed, { autoAlpha: 1 });

		const pending = items.filter((item) => !passed.includes(item));
		const headings = pending.filter((item) => item.dataset.reveal === "lines");
		const blocks = pending.filter((item) => item.dataset.reveal !== "lines");

		headings.forEach((heading) => {
			let tween: gsap.core.Tween | undefined;
			SplitText.create(heading, {
				type: "lines",
				mask: "lines",
				autoSplit: true,
				onSplit(self) {
					const progress = tween?.progress() ?? 0;
					tween?.revert();
					gsap.set(heading, { autoAlpha: 1 });
					tween = gsap.from(self.lines, {
						yPercent: 110,
						duration: 1.4,
						ease: "expo.out",
						stagger: 0.1,
						scrollTrigger: { trigger: heading, start: "top 84%", once: true },
					});
					if (progress > 0) tween.progress(1);
				},
			});
		});

		ScrollTrigger.batch(blocks, {
			start: "top 84%",
			once: true,
			onEnter: (batch) =>
				gsap.fromTo(
					batch,
					{ autoAlpha: 0, y: 28 },
					{ autoAlpha: 1, y: 0, duration: 1.3, ease: "power3.out", stagger: 0.12, overwrite: true },
				),
		});
	});

	return () => ctx.revert();
}
