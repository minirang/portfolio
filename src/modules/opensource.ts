import { gsap } from "gsap";
import type { Cleanup, MotionEnv } from "../lib/motion";

const CYCLE_SECONDS = 3.8;

/** `su[+s]picious|even i[-t][+f]` → one element per word with <del>/<ins> for removed and added letters. */
function renderDiff(diff: string): HTMLElement[] {
	return diff.split("|").map((word) => {
		const part = document.createElement("span");
		part.className = "fixes__part";
		let last = 0;
		for (const match of word.matchAll(/\[([+-])([^\]]+)\]/g)) {
			if (match.index > last) part.append(word.slice(last, match.index));
			const mark = document.createElement(match[1] === "+" ? "ins" : "del");
			mark.textContent = match[2] ?? "";
			part.append(mark);
			last = match.index + match[0].length;
		}
		if (last < word.length) part.append(word.slice(last));
		return part;
	});
}

/** One large "correction" at a time: the stage cycles through the PRs, hovering a PR shows it right away. */
export function initOpenSource({ reduced }: MotionEnv): Cleanup {
	const root = document.querySelector<HTMLElement>("[data-fixes]");
	const word = root?.querySelector<HTMLElement>("[data-fix-word]");
	const repo = root?.querySelector<HTMLElement>("[data-fix-repo]");
	const desc = root?.querySelector<HTMLElement>("[data-fix-desc]");
	const items = [...(root?.querySelectorAll<HTMLAnchorElement>("[data-fix]") ?? [])];
	if (!root || !word || !repo || !desc || items.length === 0) return () => {};

	const controller = new AbortController();
	const { signal } = controller;
	let current = -1;
	let hovering = false;
	let visible = false;
	let timeline: gsap.core.Timeline | null = null;
	let next: gsap.core.Tween | null = null;

	const show = (index: number) => {
		const item = items[index];
		if (!item || index === current) return;
		current = index;
		items.forEach((other, i) => other.classList.toggle("is-active", i === index));

		const repoName = item.querySelector(".pr__repo")?.textContent ?? "";
		const number = item.querySelector(".pr__num")?.textContent ?? "";
		const diff = item.dataset.diff;
		repo.textContent = `${repoName} ${number}`;
		desc.textContent = diff ? item.dataset.desc ?? "" : "";
		word.classList.toggle("is-sentence", !diff);
		word.replaceChildren(...(diff ? renderDiff(diff) : [document.createTextNode(item.dataset.desc ?? "")]));

		timeline?.kill();
		if (reduced) return;
		const removed = word.querySelectorAll("del");
		const added = word.querySelectorAll("ins");
		timeline = gsap.timeline();
		timeline.fromTo(word, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "expo.out" });
		if (removed.length) timeline.fromTo(removed, { "--strike": 0 }, { "--strike": 1, duration: 0.45, ease: "power2.inOut", stagger: 0.2 }, 0.45);
		if (added.length) {
			timeline.from(added, { width: 0, autoAlpha: 0, duration: 0.6, ease: "expo.out", stagger: 0.2 }, removed.length ? ">-0.1" : 0.5);
		}
	};

	const schedule = () => {
		next?.kill();
		if (reduced || hovering || !visible) return;
		next = gsap.delayedCall(CYCLE_SECONDS, () => {
			show((current + 1) % items.length);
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

	show(Math.max(0, items.findIndex((item) => item.dataset.diff)));

	return () => {
		controller.abort();
		observer.disconnect();
		timeline?.kill();
		next?.kill();
		gsap.set(word, { clearProps: "all" });
		items.forEach((item) => item.classList.remove("is-active"));
		word.replaceChildren();
		repo.textContent = "";
		desc.textContent = "";
	};
}
