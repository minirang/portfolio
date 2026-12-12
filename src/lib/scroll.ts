import type Lenis from "lenis";

let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null): void {
	lenis = instance;
}

export function pauseScroll(): void {
	lenis?.stop();
}

export function resumeScroll(): void {
	lenis?.start();
}

/** Scrolls to a section and moves focus there, so keyboard and screen reader users land where they asked. */
export function scrollToElement(target: HTMLElement): void {
	const reduced = document.documentElement.dataset.motion === "reduced";

	if (lenis) {
		lenis.scrollTo(target, { offset: 0, duration: 1.2, onComplete: () => focusTarget(target) });
		return;
	}

	target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
	focusTarget(target);
}

function focusTarget(target: HTMLElement): void {
	if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
	target.focus({ preventScroll: true });
}
