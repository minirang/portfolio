import { profile } from "../../content/profile.ts";
import { html } from "../html.ts";

const STAR = html`<svg class="marquee__star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" /></svg>`;

const UNDERLINE = html`<svg class="hero__underline" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true"><path d="M2 9 C 60 3, 120 3, 170 7 S 260 12, 298 5" pathLength="1" /></svg>`;

/** Bold every mention of the name inside the intro paragraph. */
function intro(text: string) {
	return text.split(profile.name).flatMap((part, i) => (i === 0 ? [part] : [html`<strong>${profile.name}</strong>`, part]));
}

export function hero() {
	return html`<section class="hero" id="about" aria-labelledby="about-title" data-section>
	<div class="hero__paper" aria-hidden="true"></div>
	<div class="container hero__grid">
		<div class="hero__copy">
			<h1 class="hero__title" id="about-title">
				${profile.headline.map(
					(line) =>
						html`<span class="hero__line"><span class="hero__line-inner" data-hero-line>${
							line.accent ? html`<span class="hero__accent">${line.text}${UNDERLINE}</span>` : line.text
						}</span></span>`,
				)}
			</h1>
			<p class="hero__lead" data-hero-intro>${intro(profile.intro)}</p>
			<div class="hero__actions" data-hero-intro>
				<a class="button button--solid" href="#projects" data-magnetic>프로젝트 보기<span class="button__icon" aria-hidden="true">↓</span></a>
				<a class="button button--line" href="#contact" data-magnetic>연락하기</a>
			</div>
		</div>
		<div class="hero__drawing" data-gears aria-hidden="true">
			<div class="gears__stage" data-gears-stage>
				<svg class="gears" viewBox="0 0 600 470" data-gears-svg></svg>
			</div>
		</div>
	</div>
	<span class="hero__ring" aria-hidden="true"></span>
	<span class="hero__iris" aria-hidden="true"></span>
	<span class="hero__surface" aria-hidden="true" data-theme="dark"></span>
</section>

<div class="marquee-shell">
	<div class="marquee" aria-hidden="true" data-marquee data-marquee-speed="70">
		<div class="marquee__track" data-marquee-track>
			<span class="marquee__group">${profile.marquee.map((phrase) => html`<span lang="en">${phrase}</span>${STAR}`)}</span>
		</div>
	</div>
</div>`;
}
