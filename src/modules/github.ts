import { gsap } from "gsap";
import { prefersReducedMotion } from "../lib/motion";
import type { Cleanup } from "../lib/motion";

interface Language {
	name: string;
	count: number;
}

interface Snapshot {
	savedAt: number;
	repos: number;
	stars: number;
	issues: number | null;
	prs: number | null;
	languages: Language[];
}

interface ApiRepo {
	stargazers_count: number;
	language: string | null;
	fork: boolean;
}

type StatKey = "issues" | "prs" | "stars" | "repos";
type State = "loading" | "live" | "cached" | "error";

const API = "https://api.github.com";
const CACHE_KEY = "github-snapshot:v4";
const BLOCK_KEY = "github-blocked-until:v2";
const FRESH_FOR = 30 * 60 * 1000;
const TIMEOUT = 10_000;

class RateLimitError extends Error {
	readonly resetAt: number;

	constructor(resetAt: number) {
		super("GitHub API rate limit");
		this.resetAt = resetAt;
	}
}

function readJSON<T>(key: string): T | null {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : null;
	} catch {
		return null;
	}
}

function writeJSON(key: string, value: unknown): void {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Storage can be unavailable; the data is still shown for this visit.
	}
}

async function request<T>(path: string, signal: AbortSignal): Promise<T> {
	const response = await fetch(`${API}${path}`, { signal, headers: { Accept: "application/vnd.github+json" } });
	if (response.status === 403 || response.status === 429) {
		const remaining = response.headers.get("x-ratelimit-remaining");
		if (response.status === 429 || remaining === "0") {
			const reset = Number(response.headers.get("x-ratelimit-reset"));
			throw new RateLimitError(reset ? reset * 1000 : Date.now() + 60 * 60 * 1000);
		}
	}
	if (!response.ok) throw new Error(`GitHub API ${response.status}`);
	return (await response.json()) as T;
}

async function fetchSnapshot(user: string, signal: AbortSignal): Promise<Snapshot> {
	const name = encodeURIComponent(user);
	const fetchRepos = async () => {
		const all: ApiRepo[] = [];
		for (let page = 1; page <= 3; page++) {
			const batch = await request<ApiRepo[]>(`/users/${name}/repos?per_page=100&type=owner&page=${page}`, signal);
			all.push(...batch);
			if (batch.length < 100) break;
		}
		return all;
	};
	const [profile, repos] = await Promise.all([request<{ public_repos: number }>(`/users/${name}`, signal), fetchRepos()]);

	// Search has a much smaller anonymous quota, so a failure here only blanks those two numbers.
	const count = (type: string) =>
		request<{ total_count: number }>(`/search/issues?q=${encodeURIComponent(`author:${user} type:${type}`)}&per_page=1`, signal).then(
			(result) => result.total_count,
		);
	const [issues, prs] = await Promise.allSettled([count("issue"), count("pr")]);

	const byLanguage = new Map<string, number>();
	repos.forEach((repo) => {
		if (!repo.fork && repo.language) byLanguage.set(repo.language, (byLanguage.get(repo.language) ?? 0) + 1);
	});
	const sorted = [...byLanguage].map(([name, total]) => ({ name, count: total })).sort((a, b) => b.count - a.count);
	const top = sorted.slice(0, 4);
	const rest = sorted.slice(4).reduce((sum, language) => sum + language.count, 0);
	if (rest > 0) top.push({ name: "기타", count: rest });

	return {
		savedAt: Date.now(),
		repos: profile.public_repos,
		stars: repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0),
		issues: issues.status === "fulfilled" ? issues.value : null,
		prs: prs.status === "fulfilled" ? prs.value : null,
		languages: top,
	};
}

const numberFormat = new Intl.NumberFormat("ko-KR");
const relativeFormat = new Intl.RelativeTimeFormat("ko", { numeric: "auto" });
const timeFormat = new Intl.DateTimeFormat("ko-KR", { hour: "numeric", minute: "2-digit" });

function relativeTime(timestamp: number): string {
	const diff = timestamp - Date.now();
	if (Math.abs(diff) < 60_000) return "방금";
	const minutes = Math.round(diff / 60_000);
	if (Math.abs(minutes) < 60) return relativeFormat.format(minutes, "minute");
	return relativeFormat.format(Math.round(minutes / 60), "hour");
}

/** Live GitHub numbers at the top of the archive, with loading, cached, rate-limited and offline states. */
export function initGitHub(): Cleanup {
	const root = document.querySelector<HTMLElement>("[data-github]");
	const user = root?.dataset.user;
	if (!root || !user) return () => {};

	const status = root.querySelector<HTMLElement>("[data-gh-status]");
	const statusRow = status?.parentElement;
	const notice = root.querySelector<HTMLElement>("[data-gh-notice]");
	const noticeTitle = root.querySelector<HTMLElement>("[data-gh-notice-title]");
	const noticeText = root.querySelector<HTMLElement>("[data-gh-notice-text]");
	const retry = root.querySelector<HTMLButtonElement>("[data-gh-retry]");
	const langs = root.querySelector<HTMLElement>("[data-gh-langs]");
	const langBar = root.querySelector<HTMLElement>("[data-gh-lang-bar]");
	const controller = new AbortController();
	let rendered = false;

	// Numbers count up once the section is actually on screen, not when the data happens to arrive.
	let seenObserver: IntersectionObserver | undefined;
	const seen = new Promise<void>((resolve) => {
		seenObserver = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				seenObserver?.disconnect();
				resolve();
			},
			{ rootMargin: "0px 0px -30% 0px" },
		);
		seenObserver.observe(root);
	});
	controller.signal.addEventListener("abort", () => seenObserver?.disconnect());

	const setState = (state: State, message: string) => {
		statusRow?.setAttribute("data-gh-state", state);
		if (status) status.textContent = message;
		root.setAttribute("aria-busy", String(state === "loading"));
	};

	const showNotice = (title: string, text: string, canRetry: boolean) => {
		if (!notice) return;
		notice.hidden = false;
		if (noticeTitle) noticeTitle.textContent = title;
		if (noticeText) noticeText.textContent = text;
		if (retry) retry.hidden = !canRetry;
	};

	const setStat = (key: StatKey, value: number | null) => {
		const target = root.querySelector<HTMLElement>(`[data-stat="${key}"]`);
		if (!target) return;
		if (value === null) {
			target.textContent = "—";
			return;
		}
		if (rendered || prefersReducedMotion()) {
			target.textContent = numberFormat.format(value);
			return;
		}
		const counter = { value: 0 };
		target.textContent = "0";
		void seen.then(() =>
			gsap.to(counter, {
				value,
				duration: 2.2,
				ease: "power3.out",
				onUpdate: () => {
					target.textContent = numberFormat.format(Math.round(counter.value));
				},
			}),
		);
	};

	const renderLanguages = (languages: Language[]) => {
		if (!langs || !langBar || languages.length === 0) return;
		const total = languages.reduce((sum, language) => sum + language.count, 0);
		const segments = languages.map((language) => {
			const share = Math.round((language.count / total) * 100);
			const segment = document.createElement("div");
			segment.className = "langs__segment";
			segment.style.flexGrow = String(language.count);
			const name = document.createElement("span");
			name.className = "langs__name";
			name.textContent = language.name;
			const value = document.createElement("span");
			value.className = "langs__share";
			value.textContent = `${share}%`;
			segment.append(name, value);
			segment.setAttribute("aria-label", `${language.name} ${share}%, 저장소 ${language.count}개`);
			segment.setAttribute("role", "img");
			return segment;
		});
		langBar.replaceChildren(...segments);
		langs.hidden = false;
		if (!rendered && !prefersReducedMotion()) {
			gsap.set(segments, { scaleX: 0, transformOrigin: "left center" });
			void seen.then(() => gsap.to(segments, { scaleX: 1, duration: 1.6, ease: "expo.out", stagger: 0.12, delay: 0.3 }));
		}
	};

	const render = (snapshot: Snapshot) => {
		setStat("repos", snapshot.repos);
		setStat("stars", snapshot.stars);
		setStat("prs", snapshot.prs);
		setStat("issues", snapshot.issues);
		renderLanguages(snapshot.languages ?? []);
		rendered = true;
	};

	const rateLimitNotice = (resetAt: number) => {
		const minutes = Math.max(1, Math.ceil((resetAt - Date.now()) / 60_000));
		showNotice("잠시 후 다시 불러옵니다", `GitHub API 요청 한도를 초과했습니다. 약 ${minutes}분 뒤에 다시 시도할 수 있습니다.`, false);
	};

	const load = async () => {
		if (notice) notice.hidden = true;
		const cached = readJSON<Snapshot>(CACHE_KEY);
		if (cached && Date.now() - cached.savedAt < FRESH_FOR) {
			render(cached);
			setState("cached", `${relativeTime(cached.savedAt)} 불러온 GitHub 수치`);
			return;
		}

		const blockedUntil = readJSON<number>(BLOCK_KEY) ?? 0;
		if (blockedUntil > Date.now()) {
			if (cached) {
				render(cached);
				setState("cached", `연결이 안 되어 ${relativeTime(cached.savedAt)} 불러온 수치를 보여 줍니다`);
			} else {
				setState("error", "GitHub API 요청 한도를 초과했습니다.");
			}
			rateLimitNotice(blockedUntil);
			return;
		}

		if (!navigator.onLine && !cached) {
			setState("error", "오프라인 상태입니다.");
			showNotice("인터넷 연결을 확인해 주세요", "연결된 뒤 다시 불러올 수 있습니다.", true);
			return;
		}

		setState("loading", "GitHub에서 불러오는 중…");

		try {
			const signal = withTimeout(controller.signal, TIMEOUT);
			const snapshot = await fetchSnapshot(user, signal);
			writeJSON(CACHE_KEY, snapshot);
			render(snapshot);
			setState("live", `${timeFormat.format(snapshot.savedAt)}에 불러온 GitHub 수치`);
			if (snapshot.issues === null || snapshot.prs === null) {
				showNotice("일부 수치를 불러오지 못했습니다", "검색 API 한도 때문에 PR과 이슈 수가 비어 있을 수 있습니다. 잠시 후 다시 시도해 주세요.", true);
			}
		} catch (error) {
			if (controller.signal.aborted) return;
			if (error instanceof RateLimitError) writeJSON(BLOCK_KEY, error.resetAt);

			if (cached) {
				render(cached);
				setState("cached", `연결이 안 되어 ${relativeTime(cached.savedAt)} 불러온 수치를 보여 줍니다`);
			} else {
				setState("error", "데이터를 불러오지 못했습니다.");
			}

			if (error instanceof RateLimitError) {
				rateLimitNotice(error.resetAt);
			} else {
				showNotice("GitHub에 연결하지 못했습니다", "네트워크 문제이거나 GitHub API가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.", true);
			}
		}
	};

	retry?.addEventListener("click", () => void load(), { signal: controller.signal });

	const observer = new IntersectionObserver(
		(entries) => {
			if (!entries.some((entry) => entry.isIntersecting)) return;
			observer.disconnect();
			void load();
		},
		{ rootMargin: "800px 0px" },
	);
	observer.observe(root);

	return () => {
		observer.disconnect();
		controller.abort();
	};
}

/** AbortSignal.any only reached Safari in 17.4; older WebKit gets the same timeout from a local controller. */
function withTimeout(parent: AbortSignal, ms: number): AbortSignal {
	if (typeof AbortSignal.any === "function" && typeof AbortSignal.timeout === "function") {
		return AbortSignal.any([parent, AbortSignal.timeout(ms)]);
	}
	const local = new AbortController();
	const timer = window.setTimeout(() => local.abort(), ms);
	parent.addEventListener(
		"abort",
		() => {
			window.clearTimeout(timer);
			local.abort();
		},
		{ once: true },
	);
	return local.signal;
}
