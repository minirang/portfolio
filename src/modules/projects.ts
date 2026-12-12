import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Cleanup, MotionEnv } from "../lib/motion";

const HIDDEN = "inset(0% 0% 0% 100%)";
const SHOWN = "inset(0% 0% 0% 0%)";

function buildViewer(projects: HTMLElement[]) {
	const viewer = document.createElement("div");
	viewer.className = "viewer";
	viewer.setAttribute("aria-hidden", "true");
	viewer.innerHTML = `
		<div class="viewer__wrap">
			<div class="viewer__frame">
				<div class="viewer__scan"></div>
				<span class="viewer__label" data-viewer-label></span>
			</div>
			<span class="viewer__crop viewer__crop--tl"></span>
			<span class="viewer__crop viewer__crop--tr"></span>
			<span class="viewer__crop viewer__crop--bl"></span>
			<span class="viewer__crop viewer__crop--br"></span>
		</div>
		<p class="viewer__caption">
			<span><strong data-viewer-index>01</strong> / <span data-viewer-total></span></span>
			<span data-viewer-title></span>
		</p>`;

	const frame = viewer.querySelector(".viewer__frame") as HTMLElement;
	const scan = viewer.querySelector(".viewer__scan") as HTMLElement;
	const slides = projects.map((project) => {
		const slide = document.createElement("div");
		slide.className = "viewer__slide";
		const media = project.querySelector(".project__figure > img, .project__figure > svg");
		if (media instanceof HTMLImageElement) {
			// Built attribute by attribute: cloneNode would set src before loading="lazy" and fetch every screenshot at once.
			const image = document.createElement("img");
			image.loading = "lazy";
			image.decoding = "async";
			image.alt = "";
			image.width = media.width;
			image.height = media.height;
			image.sizes = "(min-width: 1100px) 56vw, 100vw";
			image.srcset = media.srcset;
			image.src = media.getAttribute("src") ?? "";
			slide.appendChild(image);
		} else if (media) {
			const clone = media.cloneNode(true) as Element;
			clone.removeAttribute("aria-label");
			clone.removeAttribute("role");
			slide.appendChild(clone);
		}
		const caption = project.querySelector(".project__figcaption");
		if (caption) slide.appendChild(caption.cloneNode(true));
		frame.insertBefore(slide, scan);
		return slide;
	});

	return { viewer, frame, scan, slides };
}

export function initProjects({ reduced }: MotionEnv): Cleanup {
	const layout = document.querySelector<HTMLElement>("[data-projects]");
	if (!layout) return () => {};
	const projects = gsap.utils.toArray<HTMLElement>("[data-project]", layout);
	const mm = gsap.matchMedia();

	mm.add("(min-width: 1100px)", () => {
		const { viewer, frame, scan, slides } = buildViewer(projects);
		const indexLabel = viewer.querySelector<HTMLElement>("[data-viewer-index]");
		const titleLabel = viewer.querySelector<HTMLElement>("[data-viewer-title]");
		const openLabel = viewer.querySelector<HTMLElement>("[data-viewer-label]");
		const total = viewer.querySelector<HTMLElement>("[data-viewer-total]");
		if (total) total.textContent = String(projects.length).padStart(2, "0");
		layout.prepend(viewer);
		layout.classList.add("is-enhanced");

		// The screen stands up from the table as the section arrives, then leans towards the cursor.
		const wrap = viewer.querySelector<HTMLElement>(".viewer__wrap");
		const tiltX = reduced ? null : gsap.quickTo(frame, "rotationX", { duration: 0.8, ease: "power3.out" });
		const tiltY = reduced ? null : gsap.quickTo(frame, "rotationY", { duration: 0.8, ease: "power3.out" });
		if (wrap && !reduced) {
			gsap.fromTo(
				wrap,
				{ rotationX: 24, rotationY: -12, y: 80, scale: 0.92 },
				{
					rotationX: 0,
					rotationY: 0,
					y: 0,
					scale: 1,
					ease: "none",
					scrollTrigger: { trigger: layout, start: "top 90%", end: "top 20%", scrub: true },
				},
			);
		}

		let current = -1;
		const activate = (index: number) => {
			if (index === current) return;
			const forward = index > current;
			const previous = slides[current];
			const next = slides[index];
			current = index;
			projects.forEach((project, i) => project.classList.toggle("is-current", i === index));
			if (indexLabel) indexLabel.textContent = String(index + 1).padStart(2, "0");
			if (titleLabel) titleLabel.textContent = projects[index]?.querySelector("[data-project-title]")?.textContent ?? "";
			if (openLabel) openLabel.textContent = projects[index]?.querySelector<HTMLElement>("[data-open-label]")?.dataset.openLabel ?? "";
			if (!next) return;

			gsap.killTweensOf([...slides, scan]);
			slides.forEach((slide) => {
				if (slide !== next && slide !== previous) gsap.set(slide, { clipPath: HIDDEN, zIndex: 0 });
			});
			if (previous) gsap.set(previous, { clipPath: SHOWN, zIndex: 1 });
			gsap.set(next, { zIndex: 2 });

			if (reduced || !previous) {
				gsap.set(next, { clipPath: SHOWN });
				return;
			}

			gsap.fromTo(
				next,
				{ clipPath: forward ? HIDDEN : "inset(0% 100% 0% 0%)" },
				{ clipPath: SHOWN, duration: 0.9, ease: "expo.inOut" },
			);
			gsap.fromTo(
				scan,
				{ left: forward ? "100%" : "0%", autoAlpha: 1 },
				{ left: forward ? "0%" : "100%", duration: 0.9, ease: "expo.inOut", onComplete: () => gsap.set(scan, { autoAlpha: 0 }) },
			);
		};

		projects.forEach((project, index) => {
			ScrollTrigger.create({
				trigger: project,
				start: "top 55%",
				end: "bottom 55%",
				onToggle: (self) => {
					if (self.isActive) activate(index);
				},
			});
		});
		activate(0);

		const controller = new AbortController();
		frame.addEventListener(
			"pointermove",
			(event) => {
				const rect = frame.getBoundingClientRect();
				const x = event.clientX - rect.left;
				const y = event.clientY - rect.top;
				frame.style.setProperty("--x", `${x}px`);
				frame.style.setProperty("--y", `${y}px`);
				frame.classList.add("is-pointing");
				tiltY?.((x / rect.width - 0.5) * 10);
				tiltX?.(-(y / rect.height - 0.5) * 8);
			},
			{ signal: controller.signal },
		);
		frame.addEventListener(
			"pointerleave",
			() => {
				frame.classList.remove("is-pointing");
				tiltX?.(0);
				tiltY?.(0);
			},
			{ signal: controller.signal },
		);
		// Mouse shortcut only; keyboard and screen reader users reach the same link in the project text.
		frame.addEventListener(
			"click",
			() => {
				const link = projects[current]?.querySelector<HTMLAnchorElement>(".project__links a");
				if (link) window.open(link.href, "_blank", "noopener,noreferrer");
			},
			{ signal: controller.signal },
		);

		return () => {
			controller.abort();
			viewer.remove();
			layout.classList.remove("is-enhanced");
			projects.forEach((project) => project.classList.remove("is-current"));
		};
	});

	return () => mm.revert();
}
