import { openSource } from "../../content/opensource.ts";
import { diff, html } from "../html.ts";
import { githubPanel } from "./github.ts";
import { sheetHead } from "./chrome.ts";

/** Long excerpts switch to a smaller size so they still fit on one or two lines. */
const LONG_EXCERPT = 24;

export function openSourceSection() {
	const slides = openSource.items.map((item, index) => {
		const longest = Math.max(...item.changes.map((change) => Math.max(change.before.length, change.after.length)));
		return html`<div class="fixes__slide${index === 0 ? " is-active" : ""}" data-fix-slide>
	<p class="fixes__word${longest > LONG_EXCERPT ? " is-long" : ""}">${item.changes.map((change) => html`<span class="fixes__part">${diff(change.before, change.after)}</span>`)}</p>
	<p class="fixes__caption"><span class="fixes__repo">${item.repo} #${item.pr}</span><span>${item.title}</span></p>
</div>`;
	});

	const pills = openSource.items.map(
		(item, index) => html`<li><a class="pr${index === 0 ? " is-active" : ""}" href="https://github.com/${item.repo}/pull/${item.pr}" target="_blank" rel="noopener noreferrer" data-fix>
	<span class="pr__repo">${item.repo}</span><span class="pr__num">#${item.pr}</span><span class="sr-only">: ${item.title} (새 창)</span>
</a></li>`,
	);

	return html`<section class="section theme-dark oss" id="opensource" aria-labelledby="opensource-title" data-section data-theme="dark">
	<div class="container">
		${sheetHead("opensource", "오픈소스", openSource.title, openSource.intro)}
		<div class="fixes" data-fixes>
			<div class="fixes__stage" aria-hidden="true">${slides}</div>
			<ul class="prs" aria-label="기여한 Pull Request">${pills}</ul>
		</div>
		${githubPanel()}
	</div>
</section>`;
}
