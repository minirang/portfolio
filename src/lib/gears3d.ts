import {
	AmbientLight,
	BufferGeometry,
	CanvasTexture,
	CylinderGeometry,
	DirectionalLight,
	EdgesGeometry,
	ExtrudeGeometry,
	Float32BufferAttribute,
	Group,
	Line,
	LineBasicMaterial,
	LineSegments,
	MathUtils,
	Mesh,
	MeshStandardMaterial,
	PCFSoftShadowMap,
	PerspectiveCamera,
	PlaneGeometry,
	Raycaster,
	RepeatWrapping,
	Scene,
	ShadowMaterial,
	Shape,
	SRGBColorSpace,
	Vector2,
	Vector3,
	WebGLRenderer,
} from "three";
import type { Material } from "three";
import { boreRadius, calloutPoints, gearHoles, gearProfile, layoutGears, meshAngles } from "./gears";
import type { GearLayout } from "./gears";

const DEPTH = 18;
const INK = 0x15130f;
const PAPER = 0xf3f0e8;
const PAPER_SIDE = 0xdcd6ca;
const MINT = 0x74e8b8;
const MINT_SIDE = 0x4cc896;

/** Base view: looking at the train slightly from below-left, like a model on a drafting table. */
const BASE_TILT = { x: -0.5, y: 0.42 };

export interface GearScene {
	gears: GearLayout[];
	setAngle(driverDegrees: number): void;
	/** Pointer position relative to the figure, each axis in -1..1. */
	setTilt(x: number, y: number): void;
	/** Hero scroll progress, 0..1. */
	setScroll(progress: number): void;
	/** Entrance progress, 0..1: gears rise from the board one after another. */
	setIntro(progress: number): void;
	pick(clientX: number, clientY: number): number;
	screenCenter(index: number): { x: number; y: number };
	render(): void;
	destroy(): void;
}

function hatchTexture(): CanvasTexture {
	const size = 64;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	if (ctx) {
		ctx.fillStyle = "#f3f0e8";
		ctx.fillRect(0, 0, size, size);
		ctx.strokeStyle = "rgba(21, 19, 15, 0.55)";
		ctx.lineWidth = 3;
		for (let i = -size; i < size * 2; i += 16) {
			ctx.beginPath();
			ctx.moveTo(i, 0);
			ctx.lineTo(i + size, size);
			ctx.stroke();
		}
	}
	const texture = new CanvasTexture(canvas);
	texture.wrapS = RepeatWrapping;
	texture.wrapT = RepeatWrapping;
	texture.repeat.set(1 / 14, 1 / 14);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;
}

/** Shape coordinates flip y so the 3D model matches the SVG drawing (whose y axis points down). */
function gearShape(gear: GearLayout): Shape {
	const points = gearProfile(gear.teeth, 4);
	const shape = new Shape(points.map(([x, y]) => new Vector2(x, -y)));
	for (const [x, y, r] of gearHoles(gear)) {
		const hole = new Shape();
		hole.absarc(x, -y, r, 0, Math.PI * 2, true);
		shape.holes.push(hole);
	}
	const bore = new Shape();
	bore.absarc(0, 0, boreRadius(gear), 0, Math.PI * 2, true);
	shape.holes.push(bore);
	return shape;
}

export function createGearScene(container: HTMLElement, labels: HTMLElement[]): GearScene {
	const gears = layoutGears();
	const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
	renderer.outputColorSpace = SRGBColorSpace;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFSoftShadowMap;
	renderer.domElement.className = "gears3d";
	renderer.domElement.setAttribute("aria-hidden", "true");
	container.append(renderer.domElement);

	const scene = new Scene();
	const camera = new PerspectiveCamera(26, 1, 10, 4000);
	const rig = new Group();
	const model = new Group();
	rig.add(model);
	scene.add(rig);

	const disposables: Array<{ dispose(): void }> = [];
	const track = <T extends { dispose(): void }>(item: T) => {
		disposables.push(item);
		return item;
	};

	const xs = gears.flatMap((g) => [g.cx - g.outerRadius, g.cx + g.outerRadius]);
	const ys = gears.flatMap((g) => [g.cy - g.outerRadius, g.cy + g.outerRadius]);
	const centre = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
	const span = { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
	const toLocal = (x: number, y: number, z = 0) => new Vector3(x - centre.x, -(y - centre.y), z);

	const hatch = track(hatchTexture());
	const edgeMaterial = track(new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.6 }));
	const leaderMaterial = track(new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.5 }));
	const shaftMaterial = track(new MeshStandardMaterial({ color: 0x2b2722, roughness: 0.35, metalness: 0.55 }));
	const sideMaterial = track(new MeshStandardMaterial({ color: PAPER_SIDE, roughness: 0.7 }));
	const plainCap = track(new MeshStandardMaterial({ color: PAPER, roughness: 0.65 }));
	const hatchCap = track(new MeshStandardMaterial({ color: 0xffffff, map: hatch, roughness: 0.7 }));
	const mintCap = track(new MeshStandardMaterial({ color: MINT, roughness: 0.5 }));
	const mintSide = track(new MeshStandardMaterial({ color: MINT_SIDE, roughness: 0.55 }));

	const holders: Group[] = [];
	const rotors: Group[] = [];
	const bodies: Mesh[] = [];
	const labelAnchors: Vector3[] = [];

	gears.forEach((gear, index) => {
		const holder = new Group();
		holder.position.copy(toLocal(gear.cx, gear.cy));
		model.add(holder);
		holders.push(holder);

		const rotor = new Group();
		holder.add(rotor);
		rotors.push(rotor);

		const geometry = track(
			new ExtrudeGeometry(gearShape(gear), {
				depth: DEPTH,
				bevelEnabled: true,
				bevelThickness: 1.6,
				bevelSize: 1.2,
				bevelSegments: 2,
				curveSegments: 10,
			}),
		);
		geometry.translate(0, 0, -DEPTH / 2);
		const variant = gear.spec.variant;
		const caps: Material = variant === "hatched" ? hatchCap : variant === "mint" ? mintCap : plainCap;
		const sides: Material = variant === "mint" ? mintSide : sideMaterial;
		const body = new Mesh(geometry, [caps, sides]);
		body.castShadow = true;
		body.receiveShadow = true;
		body.userData.index = index;
		rotor.add(body);
		bodies.push(body);

		const edges = new LineSegments(track(new EdgesGeometry(geometry, 28)), edgeMaterial);
		rotor.add(edges);

		const hub = new Mesh(track(new CylinderGeometry(boreRadius(gear) * 2.1, boreRadius(gear) * 2.1, DEPTH + 6, 40)), caps);
		hub.rotation.x = Math.PI / 2;
		hub.castShadow = true;
		rotor.add(hub);

		const shaft = new Mesh(track(new CylinderGeometry(boreRadius(gear) * 0.9, boreRadius(gear) * 0.9, DEPTH + 34, 24)), shaftMaterial);
		shaft.rotation.x = Math.PI / 2;
		shaft.castShadow = true;
		holder.add(shaft);

		const { start, elbow, end } = calloutPoints(gear);
		const front = DEPTH / 2 + 4;
		const leader = new BufferGeometry();
		const a = toLocal(start.x, start.y, front);
		const b = toLocal(elbow.x, elbow.y, front);
		const c = toLocal(end.x, end.y, front);
		leader.setAttribute("position", new Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], 3));
		model.add(new Line(track(leader), leaderMaterial));
		labelAnchors.push(c);
	});

	const board = new Mesh(track(new PlaneGeometry(4000, 4000)), track(new ShadowMaterial({ opacity: 0.16 })));
	board.position.z = -DEPTH / 2 - 26;
	board.receiveShadow = true;
	model.add(board);

	scene.add(new AmbientLight(0xffffff, 1.5));
	const key = new DirectionalLight(0xffffff, 2.4);
	key.position.set(-260, 320, 520);
	key.castShadow = true;
	key.shadow.mapSize.set(1024, 1024);
	key.shadow.camera.left = -420;
	key.shadow.camera.right = 420;
	key.shadow.camera.top = 420;
	key.shadow.camera.bottom = -420;
	key.shadow.camera.near = 100;
	key.shadow.camera.far = 1600;
	key.shadow.bias = -0.0008;
	scene.add(key);
	const fill = new DirectionalLight(0xfff4e0, 0.7);
	fill.position.set(360, -200, 300);
	scene.add(fill);

	const tilt = { x: 0, y: 0 };
	let scroll = 0;
	let distance = 1000;

	const fit = () => {
		const width = Math.max(container.clientWidth, 1);
		const height = Math.max(container.clientHeight, 1);
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		const halfFov = MathUtils.degToRad(camera.fov / 2);
		const needed = Math.max(span.h * 1.08, (span.w * 1.12) / camera.aspect);
		distance = needed / (2 * Math.tan(halfFov));
		camera.position.set(0, 0, distance);
		camera.lookAt(0, 0, 0);
		camera.updateProjectionMatrix();
	};

	const applyPose = () => {
		rig.rotation.x = BASE_TILT.x + tilt.y * 0.16 - scroll * 0.35;
		rig.rotation.y = BASE_TILT.y + tilt.x * 0.22 + scroll * 0.25;
		rig.position.z = -scroll * distance * 0.18;
	};

	const project = (point: Vector3) => {
		const rect = renderer.domElement.getBoundingClientRect();
		const v = point.clone().project(camera);
		return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height, rect };
	};

	const placeLabels = () => {
		labels.forEach((label, i) => {
			const anchor = labelAnchors[i];
			if (!anchor) return;
			const world = model.localToWorld(anchor.clone());
			const { x, y, rect } = project(world);
			label.style.transform = `translate(${(x - rect.left).toFixed(1)}px, ${(y - rect.top).toFixed(1)}px)`;
		});
	};

	const resizeObserver = new ResizeObserver(() => {
		fit();
		render();
	});
	resizeObserver.observe(container);

	const raycaster = new Raycaster();
	const pointer = new Vector2();

	function render() {
		applyPose();
		renderer.render(scene, camera);
		placeLabels();
	}

	fit();

	return {
		gears,
		setAngle(driverDegrees) {
			meshAngles(gears, driverDegrees).forEach((angle, i) => {
				const rotor = rotors[i];
				if (rotor) rotor.rotation.z = -MathUtils.degToRad(angle);
			});
		},
		setTilt(x, y) {
			tilt.x = x;
			tilt.y = y;
		},
		setScroll(progress) {
			scroll = progress;
		},
		setIntro(progress) {
			holders.forEach((holder, i) => {
				const local = MathUtils.clamp(progress * 1.6 - i * 0.18, 0, 1);
				const eased = 1 - Math.pow(1 - local, 3);
				const base = toLocal(gears[i]?.cx ?? 0, gears[i]?.cy ?? 0);
				holder.position.set(base.x, base.y, -160 * (1 - eased));
				holder.rotation.z = (1 - eased) * -1.2;
				holder.scale.setScalar(0.6 + 0.4 * eased);
			});
		},
		pick(clientX, clientY) {
			const rect = renderer.domElement.getBoundingClientRect();
			pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
			applyPose();
			rig.updateMatrixWorld(true);
			raycaster.setFromCamera(pointer, camera);
			const hit = raycaster.intersectObjects(bodies, false)[0];
			return hit ? Number(hit.object.userData.index) : -1;
		},
		screenCenter(index) {
			const holder = holders[index];
			if (!holder) return { x: 0, y: 0 };
			const { x, y } = project(holder.localToWorld(new Vector3(0, 0, DEPTH / 2)));
			return { x, y };
		},
		render,
		destroy() {
			resizeObserver.disconnect();
			disposables.forEach((item) => item.dispose());
			renderer.dispose();
			renderer.domElement.remove();
		},
	};
}
