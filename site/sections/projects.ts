import { projects } from "../../content/projects.ts";
import { external, html, pad } from "../html.ts";
import { sheetHead } from "./chrome.ts";

export interface ImageInfo {
	src: string;
	srcset?: string;
	width: number;
	height: number;
}

export type ImageResolver = (file: string) => ImageInfo;

export function projectsSection(image: ImageResolver) {
	const items = projects.items.map((project, index) => {
		const img = image(project.image);
		return html`<li class="project" data-project>
	<figure class="project__figure">
		<img src="${img.src}"${img.srcset ? html` srcset="${img.srcset}" sizes="(min-width: 1100px) 56vw, 100vw"` : ""} width="${img.width}" height="${img.height}" loading="lazy" decoding="async" alt="${project.imageAlt}" />
	</figure>
	<div class="project__body">
		<p class="project__meta"><span>${pad(index + 1)}</span><time datetime="${project.year}">${project.year}</time></p>
		<h3 class="project__title" data-project-title>${project.name}</h3>
		<p class="project__tagline">${project.summary}</p>
		<dl class="spec">
			<div><dt>목적</dt><dd>${project.purpose}</dd></div>
			<div><dt>특징</dt><dd>${project.feature}</dd></div>
		</dl>
		<ul class="tags" aria-label="사용 기술">${project.tags.map((tag) => html`<li class="tag">${tag}</li>`)}</ul>
		<p class="project__links">
			<a class="button button--line" href="${project.site}" target="_blank" rel="noopener noreferrer">${external("사이트 열기")}</a>
			${project.repo ? html`<a class="text-link" href="${project.repo}" target="_blank" rel="noopener noreferrer">${external("GitHub")}</a>` : ""}
		</p>
	</div>
</li>`;
	});

	return html`<section class="section projects" id="projects" aria-labelledby="projects-title" data-section>
	<div class="container">
		${sheetHead("projects", "프로젝트", projects.title, projects.description)}
		<div class="projects__layout" data-projects><ol class="projects__list">${items}</ol></div>
	</div>
</section>`;
}
