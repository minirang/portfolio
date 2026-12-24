import { rm, stat } from "node:fs/promises";
import { join, parse } from "node:path";
import sharp from "sharp";
import type { Plugin, ResolvedConfig } from "vite";
import { profile } from "../content/profile.ts";
import { projects } from "../content/projects.ts";
import { html, toString } from "./html.ts";
import type { Raw } from "./html.ts";
import { footer, header } from "./sections/chrome.ts";
import { contactSection } from "./sections/contact.ts";
import { hero } from "./sections/intro.ts";
import { nowSection } from "./sections/now.ts";
import { openSourceSection } from "./sections/opensource.ts";
import { portal } from "./sections/portal.ts";
import { projectsSection } from "./sections/projects.ts";
import type { ImageInfo } from "./sections/projects.ts";
import { skillsSection } from "./sections/skills.ts";
import { timelineSection } from "./sections/timeline.ts";

const PROJECT_IMAGES = "images/projects";
const WIDTHS = [960, 1600];

interface Variant {
	fileName: string;
	source: string;
	width: number;
}

function head(): Raw {
	const { site } = profile;
	return html`<title>${site.title}</title>
	<meta name="description" content="${site.description}" />
	<meta name="author" content="${profile.name}" />
	<link rel="canonical" href="${site.url}" />
	<meta property="og:site_name" content="${profile.name}" />
	<meta property="og:title" content="${site.title}" />
	<meta property="og:description" content="${site.description}" />
	<meta property="og:image" content="${site.ogImage}" />
	<meta property="og:url" content="${site.url}" />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="ko_KR" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="${site.title}" />
	<meta name="twitter:description" content="${site.description}" />
	<meta name="twitter:image" content="${site.ogImage}" />`;
}

/**
 * Builds index.html from the files in /content.
 * Project screenshots only need one file in public/images/projects; production builds add resized WebP copies.
 */
export function portfolio(): Plugin {
	let config: ResolvedConfig;
	let variants: Variant[] = [];
	let buildImages = new Map<string, ImageInfo>();

	const imageSize = async (file: string) => {
		const path = join(config.publicDir, PROJECT_IMAGES, file);
		try {
			await stat(path);
		} catch {
			throw new Error(`public/${PROJECT_IMAGES}/${file} 파일이 없습니다. content/projects.ts의 image 값을 확인해 주세요.`);
		}
		const { width = 0, height = 0 } = await sharp(path).metadata();
		return { path, width, height };
	};

	const resolveImages = async (forBuild: boolean) => {
		const images = new Map<string, ImageInfo>();
		const planned: Variant[] = [];
		for (const { image } of projects.items) {
			const { path, width, height } = await imageSize(image);
			if (!forBuild) {
				images.set(image, { src: `/${PROJECT_IMAGES}/${image}`, width, height });
				continue;
			}
			const name = parse(image).name;
			const widths = WIDTHS.filter((w) => w < width);
			widths.push(Math.min(width, WIDTHS[WIDTHS.length - 1] ?? width));
			const unique = [...new Set(widths)];
			const files = unique.map((w) => ({ fileName: `${PROJECT_IMAGES}/${name}-${w}.webp`, source: path, width: w }));
			planned.push(...files);
			images.set(image, {
				src: `/${files[0]?.fileName}`,
				srcset: files.map((f) => `/${f.fileName} ${f.width}w`).join(", "),
				width,
				height,
			});
		}
		return { images, planned };
	};

	const render = (page: string, images: Map<string, ImageInfo>) => {
		const parts: Record<string, Raw> = {
			head: head(),
			header: header(),
			main: html`${hero()}${skillsSection()}${timelineSection()}${projectsSection((file) => images.get(file) ?? { src: "", width: 0, height: 0 })}${portal()}${openSourceSection()}${nowSection()}${contactSection()}`,
			footer: footer(),
		};
		return page.replace(/<!--\s*render:(\w+)\s*-->/g, (_, name: string) => {
			const part = parts[name];
			if (!part) throw new Error(`index.html: 알 수 없는 자리 표시자 render:${name}`);
			return toString(part);
		});
	};

	return {
		name: "portfolio:render",
		configResolved(resolved) {
			config = resolved;
		},
		async buildStart() {
			if (config.command !== "build") return;
			const { images, planned } = await resolveImages(true);
			buildImages = images;
			variants = planned;
		},
		transformIndexHtml: {
			order: "post",
			async handler(page) {
				const images = config.command === "build" ? buildImages : (await resolveImages(false)).images;
				return render(page, images);
			},
		},
		async generateBundle() {
			await Promise.all(
				variants.map(async (variant) => {
					const source = await sharp(variant.source).resize({ width: variant.width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
					this.emitFile({ type: "asset", fileName: variant.fileName, source });
				}),
			);
		},
		async closeBundle() {
			if (config.command !== "build") return;
			// The page only links the resized copies, so the full-size originals are left out of the deploy.
			const generated = new Set(variants.map((variant) => variant.fileName));
			for (const { image } of projects.items) {
				if (!generated.has(`${PROJECT_IMAGES}/${image}`)) {
					await rm(join(config.root, config.build.outDir, PROJECT_IMAGES, image), { force: true });
				}
			}
		},
	};
}
