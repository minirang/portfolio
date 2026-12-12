import { profile } from "../../content/profile.ts";
import { html } from "../html.ts";
import { sectionNumber } from "./chrome.ts";

export function contactSection() {
	const { contact } = profile;

	return html`<section class="section theme-dark contact" id="contact" aria-labelledby="contact-title" data-section data-theme="dark">
	<div class="container">
		<header class="sheet-head">
			<p class="sheet-head__index" aria-hidden="true">${sectionNumber("contact")}</p>
			<p class="sheet-head__label eyebrow">연락</p>
		</header>
		<div class="contact__grid">
			<div class="contact__intro">
				<h2 class="contact__title" id="contact-title" data-reveal="lines">${contact.title.map((line, i) => (i === 0 ? line : html`<br />${line}`))}</h2>
				<p class="contact__lead" data-reveal>${contact.text}</p>
			</div>
			<ul class="channels">
				<li class="channel" data-reveal>
					<span class="channel__key">이메일</span>
					<a class="channel__value" href="mailto:${contact.email}">${contact.email}</a>
					<button class="button button--small button--line channel__action" type="button" data-copy="${contact.email}"><span data-copy-label>복사</span></button>
				</li>
				<li class="channel" data-reveal>
					<span class="channel__key">GitHub</span>
					<a class="channel__value" href="https://github.com/${contact.github}" target="_blank" rel="noopener noreferrer"><img class="channel__avatar" src="https://github.com/${contact.github}.png?size=96" alt="" width="32" height="32" loading="lazy" decoding="async" />${contact.github}<span class="sr-only">(새 창)</span></a>
					<span class="channel__arrow" aria-hidden="true">↗</span>
				</li>
				${contact.npm
					? html`<li class="channel" data-reveal>
					<span class="channel__key">npm</span>
					<a class="channel__value" href="https://npmjs.com/~${contact.npm}" target="_blank" rel="noopener noreferrer">~${contact.npm}<span class="sr-only">(새 창)</span></a>
					<span class="channel__arrow" aria-hidden="true">↗</span>
				</li>`
					: ""}
			</ul>
		</div>
		<p class="sr-only" aria-live="polite" data-copy-status></p>
	</div>
</section>`;
}
