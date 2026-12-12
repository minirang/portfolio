import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** Bands drift on their own, flip with the scroll direction and speed up while the page is being scrolled. */
export function initMarquee({ reduced }: MotionEnv): Cleanup {
	const bands = [...document.querySelectorAll<HTMLElement>("[data-marquee]")];
	if (bands.length === 0) return () => {};

	let scrollVelocity = 0;
	let direction = 1;
	const scroll = reduced
		? null
		: ScrollTrigger.create({
				start: 0,
				end: "max",
				onUpdate: (self) => {
					scrollVelocity = self.getVelocity();
					if (self.direction) direction = self.direction;
				},
			});

	const cleanups = bands.map((band) => {
		const track = band.querySelector<HTMLElement>("[data-marquee-track]");
		const group = track?.firstElementChild as HTMLElement | null;
		if (!track || !group) return () => {};

		const base = Number(band.dataset.marqueeSpeed) || 60;
		let groupWidth = 0;
		let x = 0;
		let speed = base;
		let visible = false;

		const fill = () => {
			track.querySelectorAll("[data-marquee-clone]").forEach((clone) => clone.remove());
			groupWidth = group.getBoundingClientRect().width;
			const copies = groupWidth > 0 ? Math.ceil((band.clientWidth * 2) / groupWidth) : 0;
			for (let i = 0; i < copies; i++) {
				const clone = group.cloneNode(true) as HTMLElement;
				clone.setAttribute("data-marquee-clone", "");
				track.append(clone);
			}
		};
		fill();

		const render = () => {
			track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
			track.style.setProperty("--spin", `${(x * 0.5).toFixed(1)}deg`);
		};

		const tick = (_time: number, deltaMs: number) => {
			if (!visible || groupWidth === 0) return;
			const dt = Math.min(deltaMs, 64) / 1000;
			const boost = 1 + Math.min(Math.abs(scrollVelocity) / 500, 5);
			speed += (base * direction * boost - speed) * Math.min(1, dt * 6);
			scrollVelocity *= Math.pow(0.04, dt);
			x = gsap.utils.wrap(-groupWidth, 0, x - speed * dt);
			render();
		};

		const visibility = new IntersectionObserver(([entry]) => {
			visible = Boolean(entry?.isIntersecting);
		});
		visibility.observe(band);

		const resize = new ResizeObserver(() => fill());
		resize.observe(band);

		if (!reduced) gsap.ticker.add(tick);
		render();

		return () => {
			gsap.ticker.remove(tick);
			visibility.disconnect();
			resize.disconnect();
			track.querySelectorAll("[data-marquee-clone]").forEach((clone) => clone.remove());
			track.style.removeProperty("transform");
			track.style.removeProperty("--spin");
		};
	});

	return () => {
		scroll?.kill();
		cleanups.forEach((cleanup) => cleanup());
	};
}
