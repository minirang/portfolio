import type { Cleanup } from "../lib/motion";
import { pauseScroll, resumeScroll, scrollToElement } from "../lib/scroll";

export function initHeader(): Cleanup {
	const header = document.querySelector<HTMLElement>("[data-header]");
	if (!header) return () => {};

	const controller = new AbortController();
	const { signal } = controller;
	const root = document.documentElement;
	const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
	const sections = [...document.querySelectorAll<HTMLElement>("[data-section]")];
	const navLinks = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav-link]")];
	const progressBar = header.querySelector<HTMLElement>("[data-progress-bar]");
	const menu = document.querySelector<HTMLDialogElement>("[data-mobile-menu]");
	const menuOpen = header.querySelector<HTMLButtonElement>("[data-menu-open]");

	// Scroll progress, scrolled state and hide-on-scroll-down share one rAF-throttled listener.
	let lastY = window.scrollY;
	let frame = 0;
	const onScroll = () => {
		frame = 0;
		const y = window.scrollY;
		const max = root.scrollHeight - window.innerHeight;
		const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
		progressBar?.parentElement?.style.setProperty("--progress", progress.toFixed(4));
		header.classList.toggle("is-scrolled", y > 8);
		const goingDown = y > lastY + 2;
		const goingUp = y < lastY - 2;
		if (goingDown && y > window.innerHeight * 0.7 && !menu?.open) header.classList.add("is-hidden");
		else if (goingUp || y < 80) header.classList.remove("is-hidden");
		lastY = y;
	};
	window.addEventListener(
		"scroll",
		() => {
			if (!frame) frame = requestAnimationFrame(onScroll);
		},
		{ passive: true, signal },
	);
	onScroll();

	const setActive = (section: HTMLElement) => {
		const id = section.id;
		navLinks.forEach((link) => {
			if (link.dataset.navLink === id) link.setAttribute("aria-current", "true");
			else link.removeAttribute("aria-current");
		});
	};

	const activeObserver = new IntersectionObserver(
		(entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) setActive(entry.target as HTMLElement);
			});
		},
		{ rootMargin: "-45% 0px -54% 0px" },
	);
	sections.forEach((section) => activeObserver.observe(section));

	// The header switches to its dark skin while a dark section sits underneath it.
	const darkSurfaces = [...document.querySelectorAll<HTMLElement>('[data-theme="dark"]')];
	const underHeader = new Set<Element>();
	const themeObserver = new IntersectionObserver(
		(entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) underHeader.add(entry.target);
				else underHeader.delete(entry.target);
			});
			const surface = underHeader.size > 0 ? "dark" : "light";
			header.dataset.over = surface;
			root.dataset.surface = surface;
			themeColor?.setAttribute("content", surface === "dark" ? "#16110e" : "#f0f2ef");
		},
		{ rootMargin: "0px 0px -94% 0px" },
	);
	darkSurfaces.forEach((surface) => themeObserver.observe(surface));

	document.addEventListener(
		"click",
		(event) => {
			if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
			const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
			const id = link?.getAttribute("href")?.slice(1);
			const target = id ? document.getElementById(id) : null;
			if (!link || !target) return;
			event.preventDefault();
			if (menu?.open) menu.close();
			scrollToElement(target);
			history.replaceState(null, "", `#${id}`);
		},
		{ signal },
	);

	if (menu && menuOpen) {
		menu.querySelectorAll<HTMLElement>(".mobile-menu__list li").forEach((item, index) => {
			item.style.setProperty("--i", String(index));
		});
		menuOpen.addEventListener(
			"click",
			() => {
				menu.showModal();
				document.documentElement.classList.add("is-menu-open");
				menuOpen.setAttribute("aria-expanded", "true");
				header.classList.remove("is-hidden");
				pauseScroll();
			},
			{ signal },
		);
		menu.querySelector("[data-menu-close]")?.addEventListener("click", () => menu.close(), { signal });
		menu.addEventListener(
			"close",
			() => {
				menuOpen.setAttribute("aria-expanded", "false");
				document.documentElement.classList.remove("is-menu-open");
				resumeScroll();
			},
			{ signal },
		);
		const desktop = window.matchMedia("(min-width: 1100px)");
		desktop.addEventListener(
			"change",
			(event) => {
				if (event.matches && menu.open) menu.close();
			},
			{ signal },
		);
	}

	return () => {
		controller.abort();
		cancelAnimationFrame(frame);
		activeObserver.disconnect();
		themeObserver.disconnect();
	};
}
