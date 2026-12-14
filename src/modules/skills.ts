import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Cleanup, MotionEnv } from "../lib/motion";

interface Point {
	x: number;
	y: number;
}

interface Box {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

interface Edge {
	from: string;
	to: string;
	group: SVGGElement;
	paths: SVGPathElement[];
	lit: SVGPathElement;
	pads: SVGCircleElement[];
}

const SVG_NS = "http://www.w3.org/2000/svg";

const centerX = (b: Box) => (b.left + b.right) / 2;
const centerY = (b: Box) => (b.top + b.bottom) / 2;
const overlap = (a1: number, a2: number, b1: number, b2: number) => Math.min(a2, b2) - Math.max(a1, b1);

/** True when an axis-aligned segment passes through the inside of a box. */
function crosses(p: Point, q: Point, box: Box): boolean {
	const inset = 2;
	if (p.y === q.y) {
		return p.y > box.top + inset && p.y < box.bottom - inset && overlap(Math.min(p.x, q.x), Math.max(p.x, q.x), box.left + inset, box.right - inset) > 0;
	}
	return p.x > box.left + inset && p.x < box.right - inset && overlap(Math.min(p.y, q.y), Math.max(p.y, q.y), box.top + inset, box.bottom - inset) > 0;
}

const clear = (points: Point[], obstacles: Box[]) =>
	points.every((point, i) => {
		const next = points[i + 1];
		return !next || obstacles.every((box) => !crosses(point, next, box));
	});

/**
 * Orthogonal route between two boxes: straight when they share a row or column,
 * otherwise the first elbow shape that does not run through another box.
 */
function routePoints(a: Box, b: Box, obstacles: Box[]): Point[] {
	const candidates: Point[][] = [];
	const sharedY = overlap(a.top, a.bottom, b.top, b.bottom);
	if (sharedY > 12) {
		const y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2;
		candidates.push(a.right <= b.left ? [{ x: a.right, y }, { x: b.left, y }] : [{ x: a.left, y }, { x: b.right, y }]);
	}
	const sharedX = overlap(a.left, a.right, b.left, b.right);
	if (sharedX > 12) {
		const x = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2;
		candidates.push(a.bottom <= b.top ? [{ x, y: a.bottom }, { x, y: b.top }] : [{ x, y: a.top }, { x, y: b.bottom }]);
	}

	const right = centerX(b) > centerX(a);
	const down = centerY(b) > centerY(a);
	const x1 = right ? a.right : a.left;
	const x2 = right ? b.left : b.right;
	const y1 = down ? a.bottom : a.top;
	const y2 = down ? b.top : b.bottom;
	const midX = (x1 + x2) / 2;
	const midY = (y1 + y2) / 2;
	const hvh = [
		{ x: x1, y: centerY(a) },
		{ x: midX, y: centerY(a) },
		{ x: midX, y: centerY(b) },
		{ x: x2, y: centerY(b) },
	];
	candidates.push(
		[{ x: centerX(a), y: y1 }, { x: centerX(a), y: centerY(b) }, { x: x2, y: centerY(b) }],
		[{ x: x1, y: centerY(a) }, { x: centerX(b), y: centerY(a) }, { x: centerX(b), y: y2 }],
		hvh,
		[{ x: centerX(a), y: y1 }, { x: centerX(a), y: midY }, { x: centerX(b), y: midY }, { x: centerX(b), y: y2 }],
	);
	return candidates.find((points) => clear(points, obstacles)) ?? hvh;
}

function roundedPath(points: Point[], radius = 12): string {
	const [first, ...rest] = points;
	if (!first) return "";
	let d = `M${first.x.toFixed(1)},${first.y.toFixed(1)}`;
	for (let i = 0; i < rest.length; i++) {
		const corner = rest[i];
		const prev = points[i];
		const next = rest[i + 1];
		if (!corner || !prev) continue;
		if (!next) {
			d += ` L${corner.x.toFixed(1)},${corner.y.toFixed(1)}`;
			continue;
		}
		const r = Math.min(radius, Math.hypot(corner.x - prev.x, corner.y - prev.y) / 2, Math.hypot(next.x - corner.x, next.y - corner.y) / 2);
		const toward = (from: Point, to: Point) => {
			const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
			return { x: from.x + ((to.x - from.x) / len) * r, y: from.y + ((to.y - from.y) / len) * r };
		};
		const a = toward(corner, prev);
		const b = toward(corner, next);
		d += ` L${a.x.toFixed(1)},${a.y.toFixed(1)} Q${corner.x.toFixed(1)},${corner.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
	}
	return d;
}

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, className: string, parent: Element): SVGElementTagNameMap[K] {
	const node = document.createElementNS(SVG_NS, tag);
	node.setAttribute("class", className);
	parent.appendChild(node);
	return node;
}

export function initSkills({ reduced }: MotionEnv): Cleanup {
	const schematic = document.querySelector<HTMLElement>("[data-schematic]");
	const svg = schematic?.querySelector<SVGSVGElement>("[data-wires]");
	if (!schematic || !svg) return () => {};

	const controller = new AbortController();
	const { signal } = controller;
	const nodes = new Map<string, HTMLElement>();
	schematic.querySelectorAll<HTMLElement>("[data-node]").forEach((node) => {
		if (node.dataset.node) nodes.set(node.dataset.node, node);
	});

	const edges: Edge[] = [];
	nodes.forEach((node, id) => {
		for (const token of (node.dataset.links ?? "").split(/\s+/).filter(Boolean)) {
			const to = token;
			if (!nodes.has(to)) continue;
			const group = svgEl("g", "wire-group", svg);
			const base = svgEl("path", "wire", group);
			const lit = svgEl("path", "wire wire--lit", group);
			lit.setAttribute("pathLength", "1");
			const flow = svgEl("path", "wire wire--flow", group);
			const pads = [svgEl("circle", "wire-pad", group), svgEl("circle", "wire-pad", group)];
			pads.forEach((pad) => pad.setAttribute("r", "3.5"));
			edges.push({
				from: id,
				to,
				group,
				paths: [base, lit, flow],
				lit,
				pads,
			});
		}
	});

	const neighbours = (id: string) => {
		const related = new Set([id]);
		edges.forEach((edge) => {
			if (edge.from === id) related.add(edge.to);
			if (edge.to === id) related.add(edge.from);
		});
		return related;
	};

	const layout = () => {
		const frame = schematic.getBoundingClientRect();
		const boxOf = (id: string): Box | null => {
			const body = nodes.get(id)?.querySelector(".node__body");
			if (!body) return null;
			const r = body.getBoundingClientRect();
			return { left: r.left - frame.left, right: r.right - frame.left, top: r.top - frame.top, bottom: r.bottom - frame.top };
		};
		svg.setAttribute("viewBox", `0 0 ${frame.width.toFixed(1)} ${frame.height.toFixed(1)}`);
		edges.forEach((edge) => {
			const a = boxOf(edge.from);
			const b = boxOf(edge.to);
			if (!a || !b) return;
			const obstacles = [...nodes.keys()]
				.filter((id) => id !== edge.from && id !== edge.to)
				.map(boxOf)
				.filter((box): box is Box => box !== null);
			const points = routePoints(a, b, obstacles);
			const d = roundedPath(points);
			edge.paths.forEach((path) => path.setAttribute("d", d));
			const ends = [points[0], points[points.length - 1]];
			edge.pads.forEach((pad, i) => {
				const p = ends[i];
				if (!p) return;
				pad.setAttribute("cx", p.x.toFixed(1));
				pad.setAttribute("cy", p.y.toFixed(1));
			});
		});
	};

	let pinned: string | null = null;

	const highlight = (id: string | null) => {
		const related = id ? neighbours(id) : new Set<string>();
		schematic.classList.toggle("has-focus", Boolean(id));
		nodes.forEach((node, key) => {
			node.classList.toggle("is-active", key === id);
			node.classList.toggle("is-related", related.has(key));
		});
		edges.forEach((edge) => {
			edge.group.classList.toggle("is-related", Boolean(id) && (edge.from === id || edge.to === id));
		});
	};

	nodes.forEach((node, id) => {
		const button = node.querySelector<HTMLButtonElement>(".node__body");
		if (!button) return;
		button.addEventListener("pointerenter", (event) => {
			if (event.pointerType === "mouse" && !pinned) highlight(id);
		}, { signal });
		button.addEventListener("pointerleave", (event) => {
			if (event.pointerType === "mouse" && !pinned) highlight(null);
		}, { signal });
		button.addEventListener("focus", () => {
			if (!pinned) highlight(id);
		}, { signal });
		button.addEventListener("blur", () => {
			if (!pinned) highlight(null);
		}, { signal });
		button.addEventListener("click", () => {
			pinned = pinned === id ? null : id;
			nodes.forEach((other) => other.querySelector(".node__body")?.setAttribute("aria-pressed", String(other === node && pinned === id)));
			highlight(pinned ?? id);
		}, { signal });
	});

	schematic.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || !pinned) return;
		pinned = null;
		nodes.forEach((node) => node.querySelector(".node__body")?.setAttribute("aria-pressed", "false"));
		highlight(null);
	}, { signal });

	const resizeObserver = new ResizeObserver(() => layout());
	resizeObserver.observe(schematic);
	layout();

	const powerAll = () => {
		nodes.forEach((node) => node.classList.add("is-powered"));
		schematic.classList.add("is-powered");
	};

	const ctx = gsap.context(() => {
		if (reduced) {
			powerAll();
			return;
		}

		// Power flows outward from the first skill, one ring of the graph at a time.
		const origin = [...nodes.keys()][0] ?? "";
		const depth = new Map<string, number>([[origin, 0]]);
		const queue = [origin];
		while (queue.length) {
			const current = queue.shift() as string;
			neighbours(current).forEach((next) => {
				if (!depth.has(next)) {
					depth.set(next, (depth.get(current) ?? 0) + 1);
					queue.push(next);
				}
			});
		}

		nodes.forEach((_, id) => {
			if (!depth.has(id)) depth.set(id, 0);
		});
		const levels = Math.max(...depth.values());
		const levelBars = [...nodes.values()].map((node) => node.querySelector(".node__level")).filter(Boolean);
		gsap.set(edges.map((edge) => edge.lit), { strokeDashoffset: 1 });
		gsap.set(levelBars, { "--fill": 0 });

		const tl = gsap.timeline({ paused: true, onComplete: () => schematic.classList.add("is-powered") });
		for (let level = 0; level <= levels; level++) {
			const at = level * 0.32;
			nodes.forEach((node, id) => {
				if (depth.get(id) !== level) return;
				tl.call(() => node.classList.add("is-powered"), undefined, at);
				const bar = node.querySelector(".node__level");
				if (bar) tl.to(bar, { "--fill": 1, duration: 0.9, ease: "power2.out" }, at);
			});
			edges.forEach((edge) => {
				const reach = Math.max(depth.get(edge.from) ?? 0, depth.get(edge.to) ?? 0);
				if (reach !== level + 1) return;
				const forward = (depth.get(edge.from) ?? 0) <= (depth.get(edge.to) ?? 0);
				// Even speed, timed to land as the next ring powers on, so the current reads as one continuous flow.
				tl.fromTo(edge.lit, { strokeDashoffset: forward ? 1 : -1 }, { strokeDashoffset: 0, duration: 0.32, ease: "none" }, at);
			});
		}

		ScrollTrigger.create({
			trigger: schematic,
			start: "top 62%",
			once: true,
			onEnter: () => tl.play(),
		});
	}, schematic);

	return () => {
		controller.abort();
		resizeObserver.disconnect();
		ctx.revert();
		edges.forEach((edge) => edge.group.remove());
		highlight(null);
		schematic.classList.remove("is-powered");
		nodes.forEach((node) => {
			node.classList.remove("is-powered");
			node.querySelector(".node__body")?.setAttribute("aria-pressed", "false");
		});
	};
}
