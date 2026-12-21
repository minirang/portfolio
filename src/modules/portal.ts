import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { boreRadius, buildSvgGearTrain } from "../lib/gears";
import type { Cleanup, MotionEnv } from "../lib/motion";

/** How far the stage is magnified by the time the screen is covered. */
const ZOOM = 3.4;
/** Extra resolution of the drawing on ordinary screens; high-density ones are sharp enough without it. */
const QUALITY = window.devicePixelRatio >= 2 ? 1 : 1.6;
/** Degrees the driving gear turns while the portal rises into view, and how far it coasts once held. */
const TURN_IN = 160;
const TURN_HELD = 120;
/** Share of the held part over which the train coasts to a stop. */
const COAST = 0.55;
const coast = gsap.parseEase("power2.out");

export function initPortal({ reduced }: MotionEnv): Cleanup {
	const portal = document.querySelector<HTMLElement>("[data-portal]");
	const stage = portal?.querySelector<HTMLElement>("[data-portal-stage]");
	const svg = portal?.querySelector<SVGSVGElement>("[data-portal-gears]");
	const ring = portal?.querySelector<HTMLElement>("[data-portal-ring]");
	const disc = portal?.querySelector<HTMLElement>("[data-portal-disc]");
	const surface = portal?.querySelector<HTMLElement>("[data-portal-surface]");
	if (reduced || !portal || !stage || !svg || !ring || !disc) return () => {};

	const train = buildSvgGearTrain(svg);
	// The hero drawing already defines the hatch pattern; a second copy would only duplicate its id.
	svg.querySelector("defs")?.remove();
	const mint = train.gears.find((gear) => gear.spec.variant === "mint") ?? train.gears[0];
	if (!mint) return () => train.destroy();
	const view = svg.viewBox.baseVal;
	stage.style.setProperty("--q", String(QUALITY));

	/** Stage pixels per viewBox unit; offsetWidth ignores the stage's own transform. */
	const unit = () => stage.offsetWidth / view.width;
	/** The mint gear's hub as a share of the stage, so every placement keeps up if the stage is resized between refreshes (iPad). */
	const hub = { x: ((mint.cx - view.x) / view.width) * 100, y: ((mint.cy - view.y) / view.height) * 100 };
	const origin = `${hub.x}% ${hub.y}%`;
	/** Disc radius inside the stage, large enough to cover the screen once the stage is magnified. */
	const radius = () => (Math.hypot(window.innerWidth, Math.max(window.innerHeight, portal.offsetHeight)) / 2 / (ZOOM / QUALITY)) * 1.05;
	/** Scales at which a disc exactly covers the mint gear's bore and its teeth. */
	const boreScale = () => (boreRadius(mint) * unit()) / radius();
	const coverScale = () => (mint.outerRadius * unit()) / radius();
	const place = () => {
		stage.style.setProperty("--portal-r", `${radius().toFixed(1)}px`);
	};
	stage.style.setProperty("--hub-x", `${hub.x.toFixed(3)}%`);
	stage.style.setProperty("--hub-y", `${hub.y.toFixed(3)}%`);
	place();
	ScrollTrigger.addEventListener("refreshInit", place);

	let entered = 0;
	let held = 0;
	let angle = Number.NaN;
	const turn = () => {
		// The train keeps the speed it came in with, then coasts to a stop as the mint disc takes over.
		const next = entered * TURN_IN + coast(Math.min(held / COAST, 1)) * TURN_HELD;
		if (Math.abs(next - angle) < 0.2) return;
		angle = next;
		train.setAngle(next);
	};
	const covered = (progress: number) => {
		portal.classList.toggle("is-covered", progress > 0.99);
		surface?.classList.toggle("is-on", progress > 0.9);
	};

	const ctx = gsap.context(() => {
		// The train is already turning while it rises into view.
		ScrollTrigger.create({
			trigger: portal,
			start: "top bottom",
			end: "top top",
			onUpdate: (self) => {
				entered = self.progress;
				turn();
			},
		});

		const timeline = gsap.timeline({
				defaults: { ease: "none" },
				scrollTrigger: {
					trigger: portal,
					start: "top top",
					end: "+=240%",
					pin: true,
					anticipatePin: 1,
					scrub: 1,
					invalidateOnRefresh: true,
					onUpdate: (self) => covered(self.progress),
					onLeave: () => covered(1),
					onLeaveBack: () => covered(0),
				},
				onUpdate: () => {
					held = timeline.progress();
					turn();
					// Once the mint disc has swallowed the gear's teeth the drawing is out of sight; stop drawing it.
					svg.style.visibility = Number(gsap.getProperty(ring, "scale")) >= coverScale() ? "hidden" : "";
				},
			});
		timeline
			// The mint gear slides to the centre of the screen while the camera closes in on it.
			.fromTo(
				stage,
				{
					transformOrigin: origin,
					x: 0,
					y: 0,
					// Shrinking the enlarged layout around the hub shifts it; this puts the train back in the centre.
					xPercent: (50 - hub.x) * (1 - 1 / QUALITY),
					yPercent: (50 - hub.y) * (1 - 1 / QUALITY),
					scale: 1 / QUALITY,
				},
				{
					transformOrigin: origin,
					x: 0,
					y: 0,
					xPercent: 50 - hub.x,
					yPercent: 50 - hub.y,
					scale: ZOOM / QUALITY,
					ease: "power2.inOut",
					duration: 0.8,
				},
				0,
			)
			// The focus narrows to the mint gear: construction lines go first, then the rest of the train fades into the paper.
			.to(train.annotations, { autoAlpha: 0, duration: 0.1 }, 0.36)
			.to(svg.querySelectorAll(".gear:not(.gear--mint)"), { autoAlpha: 0, ease: "power1.in", duration: 0.2 }, 0.46)
			.fromTo(ring, { scale: boreScale }, { scale: 1, ease: "power2.inOut", duration: 0.5 }, 0.44)
			.fromTo(disc, { scale: boreScale }, { scale: 1, ease: "power2.inOut", duration: 0.48 }, 0.52);
	});

	// Browsers without :has() (Firefox before 121) find the pin spacer by this class instead.
	const spacer = portal.parentElement;
	if (spacer?.classList.contains("pin-spacer")) spacer.classList.add("is-portal-spacer");

	return () => {
		ScrollTrigger.removeEventListener("refreshInit", place);
		ctx.revert();
		svg.style.removeProperty("visibility");
		train.destroy();
		portal.classList.remove("is-covered");
		surface?.classList.remove("is-on");
	};
}
