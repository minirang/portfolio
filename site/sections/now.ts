import { now } from "../../content/now.ts";
import { external, html } from "../html.ts";
import { sheetHead } from "./chrome.ts";

/** Spine colours, used in order and repeated for longer shelves: [background, text]. */
const SPINES = [
	["#15130f", "#f4f3ef"],
	["#eaa53c", "#15130f"],
	["#74e8b8", "#15130f"],
	["#fbfaf7", "#15130f"],
] as const;

export function nowSection() {
	const jobs = now.building.map((job) => {
		const progress = Math.max(0, Math.min(100, job.progress));
		return html`<li class="job" style="--progress: ${progress / 100}" data-job data-reveal>
	<div class="job__info">
		<h4 class="job__title">${job.name}</h4>
		<p class="job__text">${job.text}</p>
		<p class="job__links"><span class="tag">${job.language}</span><a class="text-link" href="${job.repo}" target="_blank" rel="noopener noreferrer">${external("GitHub")}</a></p>
	</div>
	<div class="gauge" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-label="${job.name} 진행률">
		<span class="gauge__value" data-gauge-value>${progress}</span><span class="gauge__unit">%</span>
		<span class="gauge__scale" aria-hidden="true"><span class="gauge__fill"></span></span>
	</div>
</li>`;
	});

	const spines = now.reading.map((book, i) => {
		const [bg, ink] = SPINES[i % SPINES.length] ?? SPINES[0];
		return html`<button class="spine" type="button" role="tab" id="book-tab-${i}" aria-controls="book-${i}" aria-selected="${i === 0}"${i === 0 ? "" : html` tabindex="-1"`} style="--spine: ${bg}; --spine-ink: ${ink}">
	<span class="spine__title"${book.lang ? html` lang="${book.lang}"` : ""}>${book.title}</span>
	<span class="spine__status">${book.status}</span>
</button>`;
	});

	const panels = now.reading.map(
		(book, i) => html`<div class="book" id="book-${i}" role="tabpanel" aria-labelledby="book-tab-${i}" tabindex="0">
	<p class="book__status">${book.status}</p>
	<h4 class="book__title"${book.lang ? html` lang="${book.lang}"` : ""}>${book.title}</h4>
	<p class="book__author">${book.author}</p>
	<p class="book__note">${book.note}</p>
</div>`,
	);

	return html`<section class="section now" id="now" aria-labelledby="now-title" data-section>
	<div class="container">
		${sheetHead("now", "요즘", now.title, now.description)}
		<div class="now__grid">
			<div class="now__block now__block--building">
				<h3 class="eyebrow">만드는 중</h3>
				<ol class="jobs">${jobs}</ol>
			</div>
			<div class="now__block now__block--learning" data-reveal>
				<h3 class="eyebrow">공부하는 중</h3>
				<p class="now__title">${now.learning.title}</p>
				<p class="now__text">${now.learning.text}</p>
			</div>
			<div class="now__block now__block--reading shelf" data-shelf>
				<h3 class="eyebrow" id="shelf-label">읽는 중</h3>
				<div class="shelf__body">
					<div class="shelf__spines" role="tablist" aria-labelledby="shelf-label">${spines}</div>
					${panels}
				</div>
			</div>
			<figure class="now__block now__block--quote" data-reveal>
				<blockquote class="quote"><p>${now.quote.text}</p></blockquote>
				<figcaption class="quote__cite"${now.quote.sourceLang ? html` lang="${now.quote.sourceLang}"` : ""}>${now.quote.source}</figcaption>
			</figure>
		</div>
	</div>
</section>`;
}
