import type { OpenSourceContent } from "../site/types.ts";

export const openSource: OpenSourceContent = {
	title: "오픈소스와 GitHub",
	intro: "평소에 쓰는 도구나 웹 표준에서 고칠 점을 발견하면 직접 Pull Request를 보냅니다. 만든 것도 되도록 공개 저장소에 올립니다.",
	items: [
		{
			repo: "firstcontributions/first-contributions",
			pr: 114531,
			title: "기여자 목록에 이름 추가",
			changes: [{ before: "", after: "[minirang](https://github.com/minirang)" }],
		},
		{
			repo: "fastify/fastify",
			pr: 6899,
			title: "README의 표기와 문법 수정",
			changes: [
				{ before: "// CommonJs", after: "// CommonJS" },
				{ before: "a fastify project", after: "a Fastify project" },
			],
		},
		{
			repo: "python/cpython",
			pr: 155607,
			title: "README에 빠진 동사 추가",
			changes: [{ before: "Python, configure", after: "Python, run configure" }],
		},
		{
			repo: "nodejs/node",
			pr: 65295,
			title: "onboarding.md 문법 수정",
			changes: [
				{ before: "reports consider", after: "reports, consider" },
				{ before: "projects coverity", after: "project's coverity" },
			],
		},
		{
			repo: "vitejs/vite",
			pr: 23270,
			title: "문서의 옵션 표기와 문법 수정",
			changes: [{ before: "Info | warn | error", after: "info | warn | error" }],
		},
		{
			repo: "jquery/jquery",
			pr: 5903,
			title: "README의 API 이름 표기 수정",
			changes: [{ before: "XMLHTTPRequest", after: "XMLHttpRequest" }],
		},
		{
			repo: "whatwg/html",
			pr: 12769,
			title: "HTML Standard의 오타 수정",
			changes: [
				{ before: "supicious", after: "suspicious" },
				{ before: "even it", after: "even if" },
			],
		},
		{
			repo: "w3c/png",
			pr: 580,
			title: "PNG 명세의 오타 수정",
			changes: [
				{ before: "depnd", after: "depend" },
				{ before: "specificlly", after: "specifically" },
			],
		},
	],
};
