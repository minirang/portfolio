import type { Cleanup } from "../lib/motion";

/** Bookshelf spines behave as an ARIA tab list: arrows move between books, the panel follows. */
export function initShelf(): Cleanup {
	const shelf = document.querySelector<HTMLElement>("[data-shelf]");
	const tabs = [...(shelf?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])];
	if (!shelf || tabs.length === 0) return () => {};

	const controller = new AbortController();
	const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls") ?? ""));

	const select = (index: number, focus = false) => {
		tabs.forEach((tab, i) => {
			const selected = i === index;
			tab.setAttribute("aria-selected", String(selected));
			tab.tabIndex = selected ? 0 : -1;
			const panel = panels[i];
			if (panel) panel.hidden = !selected;
		});
		if (focus) tabs[index]?.focus();
	};

	tabs.forEach((tab, index) => {
		tab.addEventListener("click", () => select(index), { signal: controller.signal });
		tab.addEventListener(
			"keydown",
			(event) => {
				const last = tabs.length - 1;
				const moves: Record<string, number> = {
					ArrowRight: index === last ? 0 : index + 1,
					ArrowDown: index === last ? 0 : index + 1,
					ArrowLeft: index === 0 ? last : index - 1,
					ArrowUp: index === 0 ? last : index - 1,
					Home: 0,
					End: last,
				};
				const next = moves[event.key];
				if (next === undefined) return;
				event.preventDefault();
				select(next, true);
			},
			{ signal: controller.signal },
		);
	});

	const initial = Math.max(0, tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true"));
	select(initial);

	return () => controller.abort();
}
