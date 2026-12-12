import { activity } from "../../content/now.ts";
import { profile } from "../../content/profile.ts";
import { external, html } from "../html.ts";
import { sheetHead } from "./chrome.ts";

const STATS = [
	["repos", "공개 저장소"],
	["stars", "받은 스타"],
	["prs", "작성한 PR"],
	["issues", "작성한 이슈"],
] as const;

export function activitySection() {
	return html`<section class="section activity" id="activity" aria-labelledby="activity-title" data-section>
	<div class="container">
		${sheetHead("activity", "활동", activity.title, activity.description)}
		<div class="gh" data-github data-user="${profile.contact.github}" aria-busy="true">
			<dl class="gh__stats">
				${STATS.map(
					([key, label]) => html`<div class="readout"><dt class="readout__label">${label}</dt><dd class="readout__value" data-stat="${key}">—</dd></div>`,
				)}
			</dl>
			<div class="langs" data-gh-langs hidden>
				<p class="eyebrow">주로 쓰는 언어 <span class="langs__note">직접 만든 저장소의 주 언어 기준</span></p>
				<div class="langs__bar" data-gh-lang-bar></div>
			</div>
			<div class="gh__foot">
				<p class="gh__status" data-gh-state="loading" role="status"><span class="gh__dot" aria-hidden="true"></span><span data-gh-status>GitHub에서 불러오는 중…</span></p>
				<a class="button button--small button--line" href="https://github.com/${profile.contact.github}" target="_blank" rel="noopener noreferrer">${external("GitHub 프로필")}</a>
			</div>
			<div class="gh__notice" data-gh-notice hidden>
				<p class="gh__notice-title" data-gh-notice-title></p>
				<p class="gh__notice-text" data-gh-notice-text></p>
				<button class="button button--small button--line" type="button" data-gh-retry hidden>다시 불러오기</button>
			</div>
		</div>
	</div>
</section>`;
}
