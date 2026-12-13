import { profile } from "../../content/profile.ts";
import { html, pad } from "../html.ts";

export interface SectionLink {
	id: string;
	label: string;
}

/** Order of the page. The header and the mobile menu are built from this list. */
export const SECTIONS: SectionLink[] = [
	{ id: "about", label: "소개" },
	{ id: "skills", label: "기술" },
	{ id: "timeline", label: "타임라인" },
	{ id: "projects", label: "프로젝트" },
	{ id: "opensource", label: "오픈소스" },
	{ id: "now", label: "요즘" },
	{ id: "contact", label: "연락" },
];

export const sectionNumber = (id: string) => pad(SECTIONS.findIndex((section) => section.id === id) + 1);

const motionSwitch = html`<button class="motion-switch" type="button" role="switch" aria-checked="true" data-motion-toggle>
	<span class="motion-switch__label">모션</span>
	<span class="motion-switch__track" aria-hidden="true"><span class="motion-switch__thumb"></span></span>
</button>`;

export function header() {
	const navItems = SECTIONS.filter((section) => section.id !== "about" && section.id !== "contact");
	return html`<header class="site-header" data-header>
	<div class="site-header__bar">
		<a class="brand" href="#about" aria-label="${profile.name}, 처음으로 이동">
			<img class="brand__mark" src="/images/minirang.svg" alt="" width="28" height="29" />
			<span class="brand__name">${profile.name}</span>
		</a>
		<nav class="site-nav" aria-label="주요 메뉴">
			<ol class="site-nav__list">
				${navItems.map((s) => html`<li><a class="site-nav__link" href="#${s.id}" data-nav-link="${s.id}">${s.label}</a></li>`)}
			</ol>
		</nav>
		<div class="site-header__tools">
			${motionSwitch}
			<a class="button button--small button--solid site-header__cta" href="#contact" data-magnetic>연락하기</a>
			<button class="menu-button" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-open>
				<span class="menu-button__label">메뉴</span>
				<span class="menu-button__icon" aria-hidden="true"><span></span><span></span></span>
			</button>
		</div>
	</div>
	<div class="site-header__progress" aria-hidden="true"><span data-progress-bar></span></div>
</header>

<dialog class="mobile-menu" id="mobile-menu" aria-label="전체 메뉴" data-mobile-menu>
	<div class="mobile-menu__inner">
		<div class="mobile-menu__top">
			<span class="eyebrow">메뉴</span>
			<button class="mobile-menu__close" type="button" data-menu-close>닫기<span class="mobile-menu__close-icon" aria-hidden="true"></span></button>
		</div>
		<nav aria-label="전체 섹션">
			<ol class="mobile-menu__list">
				${SECTIONS.map((s, i) => html`<li><a href="#${s.id}" data-nav-link="${s.id}"><span aria-hidden="true">${pad(i + 1)}</span>${s.label}</a></li>`)}
			</ol>
		</nav>
		<div class="mobile-menu__foot">${motionSwitch}</div>
	</div>
</dialog>`;
}

/** Number, label, title and intro at the top of every section. */
export function sheetHead(id: string, label: string, title: string, intro: string) {
	return html`<header class="sheet-head">
	<p class="sheet-head__index" aria-hidden="true">${sectionNumber(id)}</p>
	<p class="sheet-head__label eyebrow">${label}</p>
	<h2 class="sheet-head__title" id="${id}-title" data-reveal="lines">${title}</h2>
	<p class="sheet-head__intro" data-reveal>${intro}</p>
</header>`;
}

export function footer() {
	return html`<footer class="site-footer theme-dark" data-theme="dark">
	<div class="container site-footer__row">
		<p class="site-footer__tagline">${profile.footer}</p>
		<a class="text-link" href="#about">맨 위로<span aria-hidden="true">↑</span></a>
	</div>
	<p class="site-footer__wordmark" aria-hidden="true" data-wordmark>${profile.name}</p>
	<div class="container site-footer__bottom">
		<p><span class="site-footer__copy">©</span> <span data-year>${new Date().getFullYear()}</span> ${profile.name}</p>
		<p lang="en">Built with TypeScript &amp; Vite</p>
	</div>
</footer>
<p class="scroll-cue" aria-hidden="true"><span lang="en">Scroll</span><span class="scroll-cue__arrow">↓</span></p>`;
}
