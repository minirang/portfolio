import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

const CYCLE_SECONDS = 4.6;

/** One change at a time on a large stage: it cycles through the PRs, and hovering or focusing a PR shows it right away. */
export function initOpenSource({ reduced }: MotionEnv): Cleanup {
	const root = document.querySelector<HTMLElement>("[data-fixes]");
	const slides = [...(root?.querySelectorAll<HTMLElement>("[data-fix-slide]") ?? [])];
	const items = [...(root?.querySelectorAll<HTMLAnchorElement>("[data-fix]") ?? [])];
	if (!root || slides.length === 0 || slides.length !== items.length) return () => {};

	const controller = new AbortController();
	const { signal } = controller;
	let current = slides.findIndex((slide) => slide.classList.contains("is-active"));
	let hovering = false;
	let visible = false;
	let timeline: gsap.core.Timeline | null = null;
	let next: gsap.core.Tween | null = null;

	const show = (index: number) => {
		const slide = slides[index];
		if (!slide || index === current) return;
		current = index;
		slides.forEach((other, i) => other.classList.toggle("is-active", i === index));
		items.forEach((other, i) => other.classList.toggle("is-active", i === index));

		timeline?.kill();
		if (reduced) return;
		const word = slide.querySelector(".fixes__word");
		const removed = slide.querySelectorAll("del");
		const added = slide.querySelectorAll("ins");
		timeline = gsap.timeline();
		if (word) timeline.fromTo(word, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "expo.out" });
		if (removed.length) timeline.fromTo(removed, { "--strike": 0 }, { "--strike": 1, duration: 0.45, ease: "power2.inOut", stagger: 0.2 }, 0.45);
		if (added.length) timeline.fromTo(added, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "expo.out", stagger: 0.2 }, removed.length ? ">-0.1" : 0.5);
	};

	const schedule = () => {
		next?.kill();
		if (reduced || hovering || !visible) return;
		next = gsap.delayedCall(CYCLE_SECONDS, () => {
			show((current + 1) % slides.length);
			schedule();
		});
	};

	items.forEach((item, index) => {
		const enter = () => {
			hovering = true;
			next?.kill();
			show(index);
		};
		const leave = () => {
			hovering = false;
			schedule();
		};
		item.addEventListener("pointerenter", enter, { signal });
		item.addEventListener("focus", enter, { signal });
		item.addEventListener("pointerleave", leave, { signal });
		item.addEventListener("blur", leave, { signal });
	});

	const observer = new IntersectionObserver(([entry]) => {
		visible = Boolean(entry?.isIntersecting);
		if (visible) schedule();
		else next?.kill();
	});
	observer.observe(root);

	return () => {
		controller.abort();
		observer.disconnect();
		timeline?.revert();
		next?.kill();
	};
}
