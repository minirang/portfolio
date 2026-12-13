import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { buildSvgGearTrain, toDriverDelta } from "../lib/gears";
import type { GearScene } from "../lib/gears3d";
import type { Cleanup, MotionEnv } from "../lib/motion";

const IDLE_SPEED = 5;
const SCROLL_TURN = 220;
/** Degrees per second of extra spin for each px/s of scroll velocity: the gears behave like a flywheel. */
const FLYWHEEL = 0.12;

function wrapDelta(delta: number): number {
	return ((((delta + 180) % 360) + 360) % 360) - 180;
}

let webglSupport: boolean | undefined;

/** The 3D model is skipped without WebGL or when the browser asks to save data. */
function canUse3D(): boolean {
	const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
	if (connection?.saveData) return false;
	if (webglSupport === undefined) {
		try {
			const context = document.createElement("canvas").getContext("webgl2");
			webglSupport = Boolean(context);
			context?.getExtension("WEBGL_lose_context")?.loseContext();
		} catch {
			webglSupport = false;
		}
	}
	return webglSupport;
}

/** Runs after the page has settled, so the 3D chunk never competes with first paint. */
function whenIdle(callback: () => void): () => void {
	// Safari has no requestIdleCallback, even though the DOM types always declare it.
	if ((window as Partial<Window>).requestIdleCallback) {
		const id = window.requestIdleCallback(callback, { timeout: 2000 });
		return () => window.cancelIdleCallback(id);
	}
	const id = window.setTimeout(callback, 600);
	return () => window.clearTimeout(id);
}

export function initHero({ reduced }: MotionEnv): Cleanup {
	const figure = document.querySelector<HTMLElement>("[data-gears]");
	const stage = figure?.querySelector<HTMLElement>("[data-gears-stage]");
	const svg = document.querySelector<SVGSVGElement>("[data-gears-svg]");
	const hero = document.querySelector<HTMLElement>("#about");
	if (!figure || !stage || !svg || !hero) return () => {};

	const train = buildSvgGearTrain(svg);
	const gears = train.gears;
	const controller = new AbortController();
	const { signal } = controller;
	const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
	const use3D = canUse3D();
	let scene3d: GearScene | null = null;
	let disposed = false;

	const state = {
		scroll: 0,
		scrollProgress: 0,
		drag: 0,
		idle: 0,
		velocity: 0,
		boost: 0,
		visible: true,
		dragging: false,
		/** The dark disc covers the hero: nothing to draw. */
		covered: false,
		tiltX: 0,
		tiltY: 0,
		targetX: 0,
		targetY: 0,
	};
	let needsRender = true;

	const render = () => {
		const angle = state.scroll + state.drag + state.idle;
		if (scene3d) {
			scene3d.setAngle(angle);
			scene3d.setTilt(state.tiltX, state.tiltY);
			scene3d.setScroll(state.scrollProgress);
			scene3d.render();
		} else {
			train.setAngle(angle);
		}
		needsRender = false;
	};

	const tick = (_time: number, deltaMs: number) => {
		if (!state.visible || state.covered) return;
		const dt = Math.min(deltaMs, 64) / 1000;
		if (!state.dragging) {
			if (Math.abs(state.velocity) > 0.5) {
				state.drag += state.velocity * dt;
				state.velocity *= Math.pow(0.05, dt);
				needsRender = true;
			} else {
				state.velocity = 0;
			}
			if (!reduced) {
				state.idle += (IDLE_SPEED + state.boost) * dt;
				state.boost *= Math.pow(0.08, dt);
				needsRender = true;
			}
		}
		if (!reduced) {
			const ease = Math.min(1, dt * 4);
			state.tiltX += (state.targetX - state.tiltX) * ease;
			state.tiltY += (state.targetY - state.tiltY) * ease;
		}
		if (needsRender) render();
	};

	const pickGear = (event: PointerEvent): number => {
		if (scene3d) return scene3d.pick(event.clientX, event.clientY);
		const target = (event.target as Element).closest<SVGGElement>("[data-gear]");
		return target ? Number(target.dataset.gear ?? -1) : -1;
	};

	const centreOf = (index: number) => {
		if (scene3d) return scene3d.screenCenter(index);
		const gear = gears[index];
		const matrix = svg.getScreenCTM();
		const point = new DOMPoint(gear?.cx ?? 0, gear?.cy ?? 0);
		return matrix ? point.matrixTransform(matrix) : point;
	};

	const angleTo = (event: PointerEvent, index: number) => {
		const centre = centreOf(index);
		return (Math.atan2(event.clientY - centre.y, event.clientX - centre.x) * 180) / Math.PI;
	};

	let activeGear = 0;
	let lastAngle = 0;
	let lastTime = 0;

	stage.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button !== 0) return;
			const index = pickGear(event);
			if (index < 0) return;
			activeGear = index;
			state.dragging = true;
			state.velocity = 0;
			lastAngle = angleTo(event, index);
			lastTime = event.timeStamp;
			stage.setPointerCapture(event.pointerId);
			stage.classList.add("is-dragging");
		},
		{ signal },
	);

	stage.addEventListener(
		"pointermove",
		(event) => {
			if (!state.dragging) {
				if (scene3d && finePointer) stage.classList.toggle("is-grabbable", pickGear(event) >= 0);
				return;
			}
			const angle = angleTo(event, activeGear);
			const delta = toDriverDelta(gears, activeGear, wrapDelta(angle - lastAngle));
			const elapsed = Math.max(event.timeStamp - lastTime, 1) / 1000;
			state.drag += delta;
			state.velocity = gsap.utils.clamp(-720, 720, delta / elapsed);
			lastAngle = angle;
			lastTime = event.timeStamp;
			needsRender = true;
		},
		{ signal },
	);

	const endDrag = (event: PointerEvent) => {
		if (!state.dragging) return;
		state.dragging = false;
		if (event.timeStamp - lastTime > 80) state.velocity = 0;
		stage.classList.remove("is-dragging");
		if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
	};
	stage.addEventListener("pointerup", endDrag, { signal });
	stage.addEventListener("pointercancel", endDrag, { signal });

	if (!reduced && finePointer) {
		hero.addEventListener(
			"pointermove",
			(event) => {
				const rect = figure.getBoundingClientRect();
				state.targetX = gsap.utils.clamp(-1, 1, ((event.clientX - rect.left) / rect.width) * 2 - 1);
				state.targetY = gsap.utils.clamp(-1, 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
				needsRender = true;
			},
			{ signal },
		);
	}

	const ctx = gsap.context(() => {
		if (reduced) return;

		const lines = gsap.utils.toArray<HTMLElement>("[data-hero-line]");
		const intro = gsap.utils.toArray<HTMLElement>("[data-hero-intro]");
		const underline = hero.querySelector(".hero__underline path");

		// Set visibility outside the timeline so a revert restores the untouched inline styles.
		gsap.set(lines, { autoAlpha: 1 });
		const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
		tl.from(lines, { yPercent: 115, duration: 1.3, stagger: 0.09 }, 0.1).fromTo(
			intro,
			{ autoAlpha: 0, y: 24 },
			{ autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 },
			0.35,
		);
		if (underline) tl.from(underline, { strokeDashoffset: 1, duration: 1, ease: "power3.inOut" }, 0.9);
		tl.fromTo(
				train.outlines,
				{ strokeDashoffset: 1, strokeDasharray: 1 },
				{ strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut", stagger: 0.015, clearProps: "strokeDasharray,strokeDashoffset" },
				0.2,
			)
				.from(train.outlines, { fillOpacity: 0, duration: 1.2, ease: "power2.out", clearProps: "fillOpacity" }, 1.2)
			.from(train.annotations, { autoAlpha: 0, duration: 1, stagger: 0.2 }, 1.1);
	}, hero);

	const exit = reduced ? null : gsap.matchMedia();
	const spin = (progress: number, velocity: number, turn: number, depth: number) => {
		state.scroll = progress * turn;
		state.scrollProgress = progress * depth;
		state.boost = gsap.utils.clamp(-360, 360, velocity * FLYWHEEL);
		needsRender = true;
	};

	// Single column: the headline lines drift apart while the gears roll on with the scroll.
	exit?.add("(max-width: 1099px)", () => {
		const range = { trigger: hero, start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true };
		ScrollTrigger.create({ ...range, scrub: false, onUpdate: (self) => spin(self.progress, self.getVelocity(), SCROLL_TURN, 1) });
		gsap.utils.toArray<HTMLElement>(".hero__line", hero).forEach((line, i) => {
			gsap.to(line, { x: () => (i % 2 === 0 ? -1 : 1) * window.innerWidth * 0.18, ease: "power1.in", scrollTrigger: range });
		});
		gsap.to(".hero__drawing", { yPercent: 14, scale: 0.94, ease: "none", scrollTrigger: range });
	});

	// Two columns: the hero holds still while the camera dives into the mint gear and its hub opens onto the dark sheet below.
	exit?.add("(min-width: 1100px)", () => {
		const copy = hero.querySelector<HTMLElement>(".hero__copy");
		const ring = hero.querySelector<HTMLElement>(".hero__ring");
		const iris = hero.querySelector<HTMLElement>(".hero__iris");
		const surface = hero.querySelector<HTMLElement>(".hero__surface");
		const mint = Math.max(0, gears.findIndex((gear) => gear.spec.variant === "mint"));
		if (!copy || !ring || !iris) return;

		/** Layout offset of an element inside the hero; offsetLeft/Top ignore transforms, so this holds mid-animation. */
		const offsetIn = (element: HTMLElement) => {
			let x = 0;
			let y = 0;
			for (let node: HTMLElement | null = element; node && node !== hero; node = node.offsetParent as HTMLElement | null) {
				x += node.offsetLeft;
				y += node.offsetTop;
			}
			return { x, y };
		};
		/** Where the mint gear's hub sits in the hero's own coordinates, from the 3D model when it is shown. */
		const hub = () => {
			const point = centreOf(mint);
			const box = figure.getBoundingClientRect();
			const unscale = figure.offsetWidth / Math.max(box.width, 1);
			const origin = offsetIn(figure);
			return { x: origin.x + (point.x - box.left) * unscale, y: origin.y + (point.y - box.top) * unscale };
		};
		const centre = () => ({ x: hero.clientWidth / 2, y: window.innerHeight / 2 });
		const disc = { xPercent: -50, yPercent: -50, x: () => centre().x, y: () => centre().y };

		const tl = gsap.timeline({
			defaults: { ease: "none" },
			scrollTrigger: {
				trigger: hero,
				start: "top top",
				end: "+=140%",
				pin: true,
				scrub: 0.8,
				invalidateOnRefresh: true,
				onUpdate: (self) => {
					spin(self.progress, self.getVelocity(), SCROLL_TURN * 2.6, 0.3);
					state.covered = self.progress > 0.985;
					hero.classList.toggle("is-covered", state.covered);
					surface?.classList.toggle("is-on", self.progress > 0.9);
				},
			},
		});
		tl.to(
			gsap.utils.toArray<HTMLElement>(".hero__line", hero),
			{ x: (i: number) => (i % 2 === 0 ? -1 : 1) * hero.clientWidth * 0.32, ease: "power2.in", duration: 0.26, stagger: 0.02 },
			0,
		)
			.to(copy, { autoAlpha: 0, duration: 0.16, ease: "power1.in" }, 0.08)
			.to(
				figure,
				{
					transformOrigin: () => {
						const point = hub();
						const box = offsetIn(figure);
						return `${point.x - box.x}px ${point.y - box.y}px`;
					},
					x: () => centre().x - hub().x,
					y: () => centre().y - hub().y,
					scale: 2.8,
					ease: "power2.inOut",
					duration: 0.72,
				},
				0,
			)
			.fromTo(ring, { ...disc, scale: 0 }, { ...disc, scale: 1, ease: "power3.in", duration: 0.48 }, 0.42)
			.fromTo(iris, { ...disc, scale: 0 }, { ...disc, scale: 1, ease: "power3.in", duration: 0.5 }, 0.5);

		return () => {
			state.covered = false;
			hero.classList.remove("is-covered");
			surface?.classList.remove("is-on");
		};
	});

	const cancelIdle = use3D
		? whenIdle(() => {
				void import("../lib/gears3d")
					.then(async ({ createGearScene }) => {
						if (disposed) return;
						const created = createGearScene(stage);
						const intro = { progress: reduced ? 1 : 0 };
						created.setIntro(intro.progress);
						await created.compile();
						if (disposed) {
							created.destroy();
							return;
						}
						scene3d = created;
						render();
						figure.classList.add("is-3d");
						if (!reduced) {
							ctx.add(() => {
								gsap.to(intro, {
									progress: 1,
									duration: 1.8,
									ease: "power2.out",
									onUpdate: () => {
										scene3d?.setIntro(intro.progress);
										needsRender = true;
									},
									// The scroll transition aims at the 3D gear, which sits slightly apart from the flat drawing.
									onComplete: () => ScrollTrigger.refresh(),
								});
							});
						}
					})
					.catch(() => {
						// Without a working WebGL context the flat drawing simply stays.
					});
			})
		: () => {};

	const visibility = new IntersectionObserver(([entry]) => {
		state.visible = entry?.isIntersecting ?? true;
	});
	visibility.observe(figure);

	gsap.ticker.add(tick);
	render();

	return () => {
		disposed = true;
		cancelIdle();
		visibility.disconnect();
		gsap.ticker.remove(tick);
		controller.abort();
		ctx.revert();
		exit?.revert();
		scene3d?.destroy();
		figure.classList.remove("is-3d");
		train.destroy();
		stage.classList.remove("is-dragging", "is-grabbable");
	};
}
