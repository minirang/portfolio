import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { prefersReducedMotion, watchMotionPreference } from "./lib/motion";
import type { Cleanup, MotionEnv } from "./lib/motion";
import { initContact } from "./modules/contact";
import { initGitHub } from "./modules/github";
import { initHeader } from "./modules/header";
import { initHeadline } from "./modules/headline";
import { initHero } from "./modules/hero";
import { initJourney } from "./modules/journey";
import { initMagnetic } from "./modules/magnetic";
import { initMarquee } from "./modules/marquee";
import { initOpenSource } from "./modules/opensource";
import { initPortal } from "./modules/portal";
import { initProjects } from "./modules/projects";
import { initReveal } from "./modules/reveal";
import { initScenes } from "./modules/scenes";
import { initShelf } from "./modules/shelf";
import { initSkills } from "./modules/skills";
import { initSmoothScroll } from "./modules/smooth-scroll";
import { initWordmark } from "./modules/wordmark";
import { initWorkbench } from "./modules/workbench";

gsap.registerPlugin(ScrollTrigger, SplitText);

/** Modules whose behaviour depends on the motion preference; they are torn down and rebuilt when it changes. */
const motionModules: Array<(env: MotionEnv) => Cleanup> = [
	initSmoothScroll,
	initHero,
	initSkills,
	initJourney,
	initWorkbench,
	initProjects,
	initPortal,
	initOpenSource,
	initMarquee,
	initMagnetic,
	initWordmark,
	initScenes,
	initHeadline,
	initReveal,
];

let motionCleanups: Cleanup[] = [];

function mountMotion(reduced: boolean): void {
	motionCleanups.forEach((cleanup) => cleanup());
	motionCleanups = [];

	for (const init of motionModules) {
		try {
			motionCleanups.push(init({ reduced }));
		} catch (error) {
			// Content hidden while waiting for its entrance animation must never stay hidden.
			document.documentElement.classList.add("is-fallback");
			console.error(`[portfolio] ${init.name} failed`, error);
		}
	}

	ScrollTrigger.sort();
	ScrollTrigger.refresh();
}

function boot(): void {
	// The page is built once; the year in the footer follows the visitor's clock.
	document.querySelectorAll("[data-year]").forEach((year) => {
		year.textContent = String(new Date().getFullYear());
	});

	for (const init of [initHeader, initShelf, initContact, initGitHub]) {
		try {
			init();
		} catch (error) {
			console.error(`[portfolio] ${init.name} failed`, error);
		}
	}

	mountMotion(prefersReducedMotion());
	watchMotionPreference(mountMotion);
	document.documentElement.classList.add("is-ready");

	void document.fonts.ready.then(() => ScrollTrigger.refresh());
}

boot();
