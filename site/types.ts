/** Shapes of the files in /content. Editors show these descriptions while you type. */

export interface Profile {
	name: string;
	/** Short role shown under the name, e.g. "학생 개발자". */
	role: string;
	/** Hero heading, one entry per line. Mark one line with `accent: true` to underline it. */
	headline: Array<{ text: string; accent?: boolean }>;
	/** Hero paragraph. Every occurrence of `name` is shown in bold. */
	intro: string;
	/** Phrases that scroll across the mint band under the hero. */
	marquee: string[];
	contact: {
		/** Large heading in the contact section, one entry per line. */
		title: string[];
		text: string;
		email: string;
		github: string;
		npm?: string;
	};
	/** Line shown at the left of the footer. */
	footer: string;
	site: {
		title: string;
		description: string;
		url: string;
		/** Absolute URL of the image used when the link is shared. */
		ogImage: string;
	};
}

export interface Skill {
	/** Unique key, also used in `layout` and `links`. */
	id: string;
	name: string;
	/** File name inside public/images/skills. Leave out for a hub such as "자동화". */
	icon?: string;
	/** Small text under the name, e.g. "3년 · 매일 사용". */
	note: string;
	/** Self-rated level from 0 to 100. Leave out to hide the bar. */
	level?: number;
	/** Ids of related skills. A line is drawn to each of them. */
	links?: string[];
	/** Which group box the item belongs to (a key of `groups`). */
	group: string;
}

export interface SkillsContent {
	title: string;
	/** One or two sentences under the section title. */
	intro: string;
	/** Group key → label shown on the dashed box. */
	groups: Record<string, string>;
	items: Skill[];
	/**
	 * Where each item sits, written as rows of ids. Use "." for an empty cell.
	 * `desktop` is used above 860px, `mobile` below.
	 */
	layout: { desktop: string[]; mobile: string[] };
}

export interface Milestone {
	year: number;
	title: string;
	text: string;
}

export interface TimelineContent {
	title: string;
	/** One or two sentences under the section title. */
	intro: string;
	items: Milestone[];
}

export interface Project {
	name: string;
	year: number;
	/** One-line summary under the name. */
	summary: string;
	purpose: string;
	feature: string;
	/** Up to five technologies keep the card readable. */
	tags: string[];
	/** File name inside public/images/projects. Any size works; it is resized when the site is built. */
	image: string;
	/** What the screenshot shows, for screen readers. */
	imageAlt: string;
	/** Live site. Leave out for programs you download; at least one of site and repo is needed. */
	site?: string;
	repo?: string;
}

export interface ProjectsContent {
	title: string;
	/** One or two sentences under the section title. */
	intro: string;
	items: Project[];
}

export interface Change {
	/** Text before the change. Use "" for a pure addition. */
	before: string;
	/** Text after the change. Use "" for a pure removal. */
	after: string;
}

export interface Contribution {
	/** "owner/name" on GitHub. */
	repo: string;
	/** Pull request number. */
	pr: number;
	title: string;
	/** One or two short excerpts of what changed. The differing letters are highlighted automatically. */
	changes: Change[];
}

export interface OpenSourceContent {
	title: string;
	/** One or two sentences under the section title. */
	intro: string;
	items: Contribution[];
}

export interface Book {
	title: string;
	author: string;
	/** e.g. "읽는 중", "다음 책". */
	status: string;
	note: string;
	/** Set for titles that are not Korean, e.g. "en". */
	lang?: string;
}

export interface NowContent {
	title: string;
	/** One or two sentences under the section title. */
	intro: string;
	building: Array<{ name: string; text: string; progress: number; language: string; repo: string }>;
	learning: { title: string; text: string };
	reading: Book[];
	quote: { text: string; source: string; sourceLang?: string };
}

export interface ActivityContent {
	title: string;
	/** One or two sentences under the section title. */
	intro: string;
}
