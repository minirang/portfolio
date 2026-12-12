import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

const PULL = 0.32;

/** Buttons lean towards the cursor and spring back when it leaves. */
export function initMagnetic({ reduced }: MotionEnv): Cleanup {
	if (reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};

	const controller = new AbortController();
	const targets = [...document.querySelectorAll<HTMLElement>("[data-magnetic]")];

	targets.forEach((target) => {
		const xTo = gsap.quickTo(target, "x", { duration: 0.8, ease: "elastic.out(1, 0.45)" });
		const yTo = gsap.quickTo(target, "y", { duration: 0.8, ease: "elastic.out(1, 0.45)" });

		target.addEventListener(
			"pointermove",
			(event) => {
				const rect = target.getBoundingClientRect();
				xTo((event.clientX - (rect.left + rect.width / 2)) * PULL);
				yTo((event.clientY - (rect.top + rect.height / 2)) * PULL);
			},
			{ signal: controller.signal },
		);
		target.addEventListener(
			"pointerleave",
			() => {
				xTo(0);
				yTo(0);
			},
			{ signal: controller.signal },
		);
	});

	return () => {
		controller.abort();
		gsap.killTweensOf(targets);
		gsap.set(targets, { clearProps: "transform" });
	};
}
