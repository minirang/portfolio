import { timeline } from "../../content/timeline.ts";
import { html } from "../html.ts";
import { sheetHead } from "./chrome.ts";

export function timelineSection() {
	const items = [...timeline.items].sort((a, b) => a.year - b.year);
	const first = items[0]?.year ?? new Date().getFullYear();
	const last = items[items.length - 1]?.year ?? first;
	const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);

	return html`<section class="section timeline" id="timeline" aria-labelledby="timeline-title" data-section>
	<div class="container">${sheetHead("timeline", "타임라인", timeline.title, timeline.description)}</div>
	<div class="journey__stage" data-journey>
		<div class="journey__counter" aria-hidden="true"><span class="journey__counter-year" data-journey-year>${first}</span></div>
		<div class="journey__viewport">
			<ol class="journey__track" data-journey-track>
				${items.map(
					(item) => html`<li class="milestone" style="--offset: ${item.year - first}" data-reveal>
	<p class="milestone__year"><time datetime="${item.year}">${item.year}</time></p>
	<h3 class="milestone__title">${item.title}</h3>
	<p class="milestone__text">${item.text}</p>
</li>`,
				)}
			</ol>
			<div class="journey__ruler" aria-hidden="true">${years.map((year) => html`<span style="--offset: ${year - first}">${year}</span>`)}</div>
		</div>
	</div>
</section>`;
}
