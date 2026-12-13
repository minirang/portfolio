import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { Cleanup, MotionEnv } from "../lib/motion";
import { setLenis } from "../lib/scroll";

/** Smooth wheel scrolling on desktop only; touch keeps native momentum and reduced motion keeps native scrolling. */
export function initSmoothScroll({ reduced }: MotionEnv): Cleanup {
	if (reduced || !window.matchMedia("(pointer: fine)").matches) return () => {};

	const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: true });
	setLenis(lenis);
	lenis.on("scroll", () => ScrollTrigger.update());

	const tick = (time: number) => lenis.raf(time * 1000);
	gsap.ticker.add(tick);
	gsap.ticker.lagSmoothing(0);

	return () => {
		gsap.ticker.remove(tick);
		gsap.ticker.lagSmoothing(500, 33);
		lenis.destroy();
		setLenis(null);
	};
}
