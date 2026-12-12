const RAW = Symbol("raw");

/** Markup that is already safe and must not be escaped again. */
export interface Raw {
	readonly [RAW]: string;
}

type Value = string | number | boolean | null | undefined | Raw | Value[];

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);

export const raw = (markup: string): Raw => ({ [RAW]: markup });

export const toString = (markup: Raw) => markup[RAW];

function serialise(value: Value): string {
	if (value === null || value === undefined || value === false) return "";
	if (Array.isArray(value)) return value.map(serialise).join("");
	if (typeof value === "object") return value[RAW];
	return escape(String(value));
}

/** Tagged template: interpolated text is escaped, nested `html` results and arrays are inserted as markup. */
export function html(strings: TemplateStringsArray, ...values: Value[]): Raw {
	let out = strings[0] ?? "";
	values.forEach((value, i) => {
		out += serialise(value) + (strings[i + 1] ?? "");
	});
	return raw(out);
}

export const pad = (n: number) => String(n).padStart(2, "0");

/** Marks the letters that differ between two strings: the shared start and end stay plain. */
export function diff(before: string, after: string): Raw {
	let start = 0;
	while (start < before.length && start < after.length && before[start] === after[start]) start++;
	let endBefore = before.length;
	let endAfter = after.length;
	while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
		endBefore--;
		endAfter--;
	}
	const removed = before.slice(start, endBefore);
	const added = after.slice(start, endAfter);
	return html`${before.slice(0, start)}${removed ? html`<del>${removed}</del>` : ""}${added ? html`<ins>${added}</ins>` : ""}${before.slice(endBefore)}`;
}

export const external = (label: string) =>
	html`${label}<span aria-hidden="true">↗</span><span class="sr-only">(새 창)</span>`;
