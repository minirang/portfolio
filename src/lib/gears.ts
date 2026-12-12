const SVG_NS = "http://www.w3.org/2000/svg";
export const MODULE = 7;

export interface GearSpec {
	teeth: number;
	label: string;
	/** Direction from the previous gear's centre, in degrees (SVG angles grow clockwise). */
	meshAngle?: number;
	/** Direction of the leader line for the label. */
	callout: number;
	variant?: "hatched" | "mint";
}

export const SPECS: GearSpec[] = [
	{ teeth: 28, label: "HTML · CSS", callout: 215, variant: "hatched" },
	{ teeth: 18, label: "JS · TS", meshAngle: -38, callout: 250 },
	{ teeth: 12, label: "Node", meshAngle: 40, callout: 320, variant: "mint" },
	{ teeth: 9, label: "Batch", meshAngle: 95, callout: 30 },
];

const ORIGIN = { x: 215, y: 300 };

/** Position and size of one gear in the shared drawing space (SVG units, y grows downwards). */
export interface GearLayout {
	spec: GearSpec;
	teeth: number;
	cx: number;
	cy: number;
	pitchRadius: number;
	outerRadius: number;
	rootRadius: number;
	meshAngle: number;
}

export const rad = (deg: number) => (deg * Math.PI) / 180;
const fmt = (n: number) => Number(n.toFixed(2));

export function layoutGears(): GearLayout[] {
	const gears: GearLayout[] = [];
	SPECS.forEach((spec, index) => {
		const pitchRadius = (MODULE * spec.teeth) / 2;
		const previous = gears[index - 1];
		const meshAngle = spec.meshAngle ?? 0;
		let cx = ORIGIN.x;
		let cy = ORIGIN.y;
		if (previous) {
			const distance = previous.pitchRadius + pitchRadius;
			cx = previous.cx + distance * Math.cos(rad(meshAngle));
			cy = previous.cy + distance * Math.sin(rad(meshAngle));
		}
		gears.push({
			spec,
			teeth: spec.teeth,
			cx,
			cy,
			pitchRadius,
			outerRadius: pitchRadius + MODULE,
			rootRadius: pitchRadius - 1.25 * MODULE,
			meshAngle,
		});
	});
	return gears;
}

/**
 * Rotation of every gear for a given driver angle.
 * Meshing condition: a tooth of gear i-1 at the contact point must face a gap of gear i.
 */
export function meshAngles(gears: GearLayout[], driverDegrees: number): number[] {
	const angles: number[] = [];
	gears.forEach((gear, i) => {
		const previous = gears[i - 1];
		const prevAngle = angles[i - 1];
		if (!previous || prevAngle === undefined) {
			angles.push(driverDegrees);
			return;
		}
		const ratio = previous.teeth / gear.teeth;
		angles.push(gear.meshAngle + 180 + ratio * (gear.meshAngle - prevAngle) - 180 / gear.teeth);
	});
	return angles;
}

/** Converts a rotation of gear `index` into the equivalent rotation of the driver gear. */
export function toDriverDelta(gears: GearLayout[], index: number, degrees: number): number {
	const driver = gears[0];
	const gear = gears[index];
	if (!driver || !gear) return degrees;
	const sign = index % 2 === 0 ? 1 : -1;
	return (degrees * gear.teeth) / (driver.teeth * sign);
}

/** Trapezoidal-tooth outline as polygon points, centred on the origin, tooth 0 pointing along +x. */
export function gearProfile(teeth: number, arcSteps = 3): Array<[number, number]> {
	const pitch = (MODULE * teeth) / 2;
	const outer = pitch + MODULE;
	const root = pitch - 1.25 * MODULE;
	const step = (Math.PI * 2) / teeth;
	const rootHalf = step * 0.29;
	const tipHalf = step * 0.15;
	const points: Array<[number, number]> = [];
	const arc = (r: number, from: number, to: number) => {
		for (let s = 0; s <= arcSteps; s++) {
			const a = from + ((to - from) * s) / arcSteps;
			points.push([r * Math.cos(a), r * Math.sin(a)]);
		}
	};
	for (let i = 0; i < teeth; i++) {
		const a = i * step;
		arc(outer, a - tipHalf, a + tipHalf);
		arc(root, a + rootHalf, a + step - rootHalf);
	}
	return points;
}

/** Lightening holes for the larger gears: centre x, centre y and radius. */
export function gearHoles(gear: GearLayout): Array<[number, number, number]> {
	if (gear.teeth < 18) return [];
	const holes: Array<[number, number, number]> = [];
	for (let i = 0; i < 5; i++) {
		const a = (i / 5) * Math.PI * 2 + Math.PI / 5;
		holes.push([gear.rootRadius * 0.6 * Math.cos(a), gear.rootRadius * 0.6 * Math.sin(a), gear.rootRadius * 0.17]);
	}
	return holes;
}

export const boreRadius = (gear: GearLayout) => Math.max(6, gear.rootRadius * 0.17);

/** Where a gear's label sits: the end of its leader line. */
export function calloutPoints(gear: GearLayout) {
	const a = rad(gear.spec.callout);
	const dir = Math.cos(a) < 0 ? -1 : 1;
	const start = { x: gear.cx + (gear.outerRadius + 6) * Math.cos(a), y: gear.cy + (gear.outerRadius + 6) * Math.sin(a) };
	const elbow = { x: gear.cx + (gear.outerRadius + 30) * Math.cos(a), y: gear.cy + (gear.outerRadius + 30) * Math.sin(a) };
	return { start, elbow, end: { x: elbow.x + dir * 64, y: elbow.y }, dir };
}

export interface SvgGearTrain {
	gears: GearLayout[];
	rotors: SVGGElement[];
	outlines: SVGGeometryElement[];
	annotations: SVGGElement[];
	setAngle(driverDegrees: number): void;
	destroy(): void;
}

function el<K extends keyof SVGElementTagNameMap>(
	tag: K,
	attrs: Record<string, string | number> = {},
	parent?: Element,
): SVGElementTagNameMap[K] {
	const node = document.createElementNS(SVG_NS, tag);
	for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
	parent?.appendChild(node);
	return node;
}

/** Flat drawing of the gear train, used where WebGL is not available. */
export function buildSvgGearTrain(svg: SVGSVGElement): SvgGearTrain {
	const gears = layoutGears();
	const outlines: SVGGeometryElement[] = [];
	const rotors: SVGGElement[] = [];

	const defs = el("defs", {}, svg);
	const pattern = el(
		"pattern",
		{ id: "gear-hatch", patternUnits: "userSpaceOnUse", width: 7, height: 7, patternTransform: "rotate(45)" },
		defs,
	);
	el("rect", { width: 7, height: 7, fill: "#fbfaf7" }, pattern);
	el("line", { x1: 0, y1: 0, x2: 0, y2: 7, stroke: "#15130f", "stroke-width": 1, opacity: 0.5 }, pattern);

	const gearLayer = el("g", { class: "gears__bodies" }, svg);
	const annotationLayer = el("g", { class: "gears__annotations" }, svg);
	const calloutLayer = el("g", { class: "gears__labels" }, svg);

	gears.forEach((gear, index) => {
		const group = el("g", { class: "gear", transform: `translate(${fmt(gear.cx)} ${fmt(gear.cy)})`, "data-gear": index }, gearLayer);
		group.classList.toggle("gear--hatched", gear.spec.variant === "hatched");
		group.classList.toggle("gear--mint", gear.spec.variant === "mint");
		const rotor = el("g", { class: "gear__rotor" }, group);
		rotors.push(rotor);

		const d = `M${gearProfile(gear.teeth).map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(" L")} Z`;
		outlines.push(el("path", { d, class: "gear__body", pathLength: 1 }, rotor));
		const bore = boreRadius(gear);
		el("circle", { r: fmt(bore * 2.1), class: "gear__detail" }, rotor);
		gearHoles(gear).forEach(([x, y, r]) => outlines.push(el("circle", { cx: fmt(x), cy: fmt(y), r: fmt(r), class: "gear__detail", pathLength: 1 }, rotor)));
		outlines.push(el("circle", { r: fmt(bore), class: "gear__detail", pathLength: 1 }, rotor));

		const marks = el("g", { transform: `translate(${fmt(gear.cx)} ${fmt(gear.cy)})` }, annotationLayer);
		el("circle", { r: fmt(gear.pitchRadius), class: "gear__pitch" }, marks);
		const reach = gear.outerRadius + 14;
		el("path", { d: `M${-reach},0 H${reach} M0,${-reach} V${reach}`, class: "gear__center" }, marks);

		const { start, elbow, end, dir } = calloutPoints(gear);
		const callout = el("g", {}, calloutLayer);
		el("circle", { cx: fmt(start.x), cy: fmt(start.y), r: 2.2, class: "gears__dot" }, callout);
		el("path", { d: `M${fmt(start.x)},${fmt(start.y)} L${fmt(elbow.x)},${fmt(elbow.y)} H${fmt(end.x)}`, class: "gears__thin" }, callout);
		const label = el("text", { x: fmt(end.x), y: fmt(end.y - 8), "text-anchor": dir < 0 ? "start" : "end" }, callout);
		label.textContent = gear.spec.label;
	});

	const setAngle = (driverDegrees: number) => {
		meshAngles(gears, driverDegrees).forEach((angle, i) => {
			rotors[i]?.setAttribute("transform", `rotate(${(angle % 360).toFixed(2)})`);
		});
	};
	setAngle(0);

	return {
		gears,
		rotors,
		outlines,
		annotations: [annotationLayer, calloutLayer],
		setAngle,
		destroy: () => [defs, gearLayer, annotationLayer, calloutLayer].forEach((node) => node.remove()),
	};
}
