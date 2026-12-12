import { skills } from "../../content/skills.ts";
import { html } from "../html.ts";
import { sheetHead } from "./chrome.ts";

type Grid = string[][];

const parse = (rows: string[]): Grid => rows.map((row) => row.trim().split(/\s+/));

/** Columns that are empty in every row act as a narrow bridge between groups. */
function columns(grid: Grid): string {
	const width = Math.max(...grid.map((row) => row.length));
	return Array.from({ length: width }, (_, c) => (grid.every((row) => (row[c] ?? ".") === ".") ? "0.5fr" : "1fr")).join(" ");
}

const areas = (grid: Grid) => grid.map((row) => `"${row.join(" ")}"`).join(" ");

/** Grid lines that wrap every item of a group, for the dashed group box. */
function span(grid: Grid, ids: string[]) {
	const cells: Array<[number, number]> = [];
	grid.forEach((row, r) => row.forEach((cell, c) => ids.includes(cell) && cells.push([r, c])));
	if (cells.length === 0) return null;
	const rows = cells.map(([r]) => r);
	const cols = cells.map(([, c]) => c);
	return { row: `${Math.min(...rows) + 1} / ${Math.max(...rows) + 2}`, col: `${Math.min(...cols) + 1} / ${Math.max(...cols) + 2}` };
}

export function skillsSection() {
	const desktop = parse(skills.layout.desktop);
	const mobile = parse(skills.layout.mobile);
	const byId = new Map(skills.items.map((item) => [item.id, item]));

	for (const item of skills.items) {
		for (const grid of [desktop, mobile]) {
			if (!grid.flat().includes(item.id)) throw new Error(`content/skills.ts: layout에 "${item.id}" 자리가 없습니다.`);
		}
		for (const link of item.links ?? []) {
			if (!byId.has(link)) throw new Error(`content/skills.ts: "${item.id}"의 links에 없는 id "${link}"가 있습니다.`);
		}
	}

	const related = (id: string) =>
		skills.items
			.filter((other) => other.id !== id && ((byId.get(id)?.links ?? []).includes(other.id) || (other.links ?? []).includes(id)))
			.map((other) => other.name)
			.join(", ");

	const style = [
		`--cols-desktop: ${columns(desktop)}`,
		`--areas-desktop: ${areas(desktop)}`,
		`--cols-mobile: ${columns(mobile)}`,
		`--areas-mobile: ${areas(mobile)}`,
	].join("; ");

	const groups = Object.entries(skills.groups).map(([key, label]) => {
		const ids = skills.items.filter((item) => item.group === key).map((item) => item.id);
		const d = span(desktop, ids);
		const m = span(mobile, ids);
		if (!d || !m) return "";
		return html`<div class="schematic__group" aria-hidden="true" style="--col-desktop: ${d.col}; --row-desktop: ${d.row}; --col-mobile: ${m.col}; --row-mobile: ${m.row}"><span>${label}</span></div>`;
	});

	const nodes = skills.items.map((item) => {
		const hasLevel = item.level !== undefined;
		return html`<li class="node${item.icon ? "" : " node--hub"}" data-node="${item.id}" data-links="${(item.links ?? []).join(" ")}" style="grid-area: ${item.id}${hasLevel ? `; --level: ${(item.level ?? 0) / 100}` : ""}">
	<button class="node__body" type="button" aria-pressed="false" aria-describedby="node-${item.id}-links">
		${item.icon ? html`<img class="node__icon" src="/images/skills/${item.icon}" alt="" width="28" height="28" loading="lazy" decoding="async" />` : ""}
		<span class="node__name">${item.name}</span>
		<span class="node__meta">${item.note}</span>
		${hasLevel ? html`<span class="node__level" aria-hidden="true"></span><span class="sr-only">숙련도 ${item.level}%</span>` : ""}
	</button>
	<span class="sr-only" id="node-${item.id}-links">관련 기술: ${related(item.id)}</span>
</li>`;
	});

	return html`<section class="section theme-dark skills" id="skills" aria-labelledby="skills-title" data-section data-theme="dark">
	<div class="container">
		${sheetHead("skills", "기술", skills.title, skills.description)}
		<div class="schematic" data-schematic style="${style}">
			<svg class="schematic__wires" aria-hidden="true" data-wires></svg>
			${groups}
			<ul class="schematic__nodes" role="list" aria-label="기술 목록">${nodes}</ul>
		</div>
		<p class="schematic__legend"><span><i class="legend-swatch" aria-hidden="true"></i>${skills.legend}</span></p>
	</div>
</section>`;
}
