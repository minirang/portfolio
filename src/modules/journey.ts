import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

export function initJourney({ reduced }: MotionEnv): Cleanup {
	const stage = document.querySelector<HTMLElement>("[data-journey]");
	const track = stage?.querySelector<HTMLElement>("[data-journey-track]");
	const ruler = stage?.querySelector<HTMLElement>(".journey__ruler");
	const yearLabel = stage?.querySelector<HTMLElement>("[data-journey-year]");
	if (!stage || !track || !ruler || !yearLabel) return () => {};

	const firstYear = Number(yearLabel.textContent) || new Date().getFullYear();
	const milestones = gsap.utils.toArray<HTMLElement>(".milestone", track);
	const offsets = milestones.map((item) => Number(item.style.getPropertyValue("--offset")) || 0);
	const span = Math.max(...offsets);

	const mm = gsap.matchMedia();

	mm.add(
		{
			wide: "(min-width: 1024px) and (min-height: 620px)",
			narrow: "(max-width: 1023px), (max-height: 619px)",
		},
		(context) => {
			const { wide } = context.conditions as { wide: boolean };

			if (!wide || reduced) {
				if (!reduced) {
					gsap.fromTo(
						track,
						{ "--journey-progress": 0 },
						{
							"--journey-progress": 1,
							ease: "none",
							scrollTrigger: { trigger: track, start: "top 75%", end: "bottom 60%", scrub: 0.3 },
						},
					);
				}
				return;
			}

			stage.classList.add("is-horizontal");
			const distance = () => {
				const first = milestones[0];
				const last = milestones[milestones.length - 1];
				return first && last ? last.offsetLeft - first.offsetLeft : 0;
			};

			let currentIndex = -1;
			let shownYear = firstYear;
			const update = (progress: number) => {
				const position = progress * span;
				let index = 0;
				offsets.forEach((offset, i) => {
					if (offset <= position + 0.5) index = i;
				});
				if (index !== currentIndex) {
					milestones.forEach((item, i) => item.classList.toggle("is-current", i === index));
					currentIndex = index;
				}
				const year = firstYear + Math.min(span, Math.round(position));
				if (year !== shownYear) {
					shownYear = year;
					yearLabel.textContent = String(year);
				}
			};

			update(0);
			gsap.set(milestones, { autoAlpha: 1, y: 0 });

			// On narrower wide screens (iPad) the milestone text runs taller than the track and would cover the ruler.
			const fitTrack = () => {
				track.style.minHeight = `${Math.ceil(Math.max(...milestones.map((item) => item.offsetHeight)))}px`;
			};
			// Korean font files arrive piece by piece and can rewrap the text long after the first layout.
			const fitObserver = new ResizeObserver(fitTrack);
			milestones.forEach((item) => {
				fitObserver.observe(item);
			});
			fitTrack();

			gsap.to([track, ruler], {
				x: () => -distance(),
				ease: "none",
				scrollTrigger: {
					trigger: stage,
					start: "top top",
					end: () => `+=${Math.round(distance() * 1.15)}`,
					pin: true,
					// Pins a frame early on fast flicks so the stage does not visibly jump into place.
					anticipatePin: 1,
					scrub: 0.6,
					invalidateOnRefresh: true,
					onToggle: (self) => document.documentElement.classList.toggle("is-journey-pinned", self.isActive),
					onUpdate: (self) => update(self.progress),
				},
			});

			return () => {
				fitObserver.disconnect();
				track.style.removeProperty("min-height");
				document.documentElement.classList.remove("is-journey-pinned");
				stage.classList.remove("is-horizontal");
				milestones.forEach((item) => item.classList.remove("is-current"));
				yearLabel.textContent = String(firstYear);
			};
		},
	);

	return () => mm.revert();
}
