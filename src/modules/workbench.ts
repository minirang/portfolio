import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Cleanup, MotionEnv } from "../lib/motion";

export function initWorkbench({ reduced }: MotionEnv): Cleanup {
	if (reduced) return () => {};

	const ctx = gsap.context(() => {
		gsap.utils.toArray<HTMLElement>("[data-job]").forEach((job) => {
			const gauge = job.querySelector<HTMLElement>(".gauge");
			const value = job.querySelector<HTMLElement>("[data-gauge-value]");
			const target = Number(job.style.getPropertyValue("--progress")) || 0;
			if (!gauge || !value) return;

			const counter = { shown: 0 };
			gsap.set(gauge, { "--shown": 0 });
			value.textContent = "0";

			ScrollTrigger.create({
				trigger: job,
				start: "top 82%",
				once: true,
				onEnter: () => {
					gsap.to(counter, {
						shown: target,
						duration: 1.6,
						ease: "power3.out",
						onUpdate: () => {
							gauge.style.setProperty("--shown", counter.shown.toFixed(4));
							value.textContent = String(Math.round(counter.shown * 100));
						},
					});
				},
			});
		});
	});

	return () => {
		ctx.revert();
		document.querySelectorAll<HTMLElement>("[data-job]").forEach((job) => {
			const value = job.querySelector<HTMLElement>("[data-gauge-value]");
			const gauge = job.querySelector<HTMLElement>(".gauge");
			gauge?.style.removeProperty("--shown");
			if (value) value.textContent = String(Math.round((Number(job.style.getPropertyValue("--progress")) || 0) * 100));
		});
	};
}
