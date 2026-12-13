import type { SkillsContent } from "../site/types.ts";

export const skills: SkillsContent = {
	title: "자주 쓰는 기술",
	intro: "웹 화면을 만드는 HTML, CSS, JavaScript를 가장 오래 써 왔고, 요즘은 TypeScript와 Node.js까지 범위를 넓히는 중입니다. 반복되는 일은 Python과 PowerShell 스크립트로 자동화하고, 요즘은 C++로도 프로젝트를 만들고 있습니다.",
	groups: {
		web: "웹",
		tool: "자동화와 시스템",
	},
	items: [
		{ id: "html", name: "HTML", icon: "HTML.svg", note: "3년 · 매일 사용", level: 87, group: "web", links: ["css", "javascript"] },
		{ id: "css", name: "CSS", icon: "CSS.svg", note: "3년 · 매일 사용", level: 80, group: "web" },
		{ id: "javascript", name: "JavaScript", icon: "JavaScript.svg", note: "3년 · 매일 사용", level: 80, group: "web", links: ["typescript", "node"] },
		{ id: "typescript", name: "TypeScript", icon: "TypeScript.svg", note: "1년 · 공부 중", level: 60, group: "web", links: ["node"] },
		{ id: "node", name: "Node.js", icon: "Node.svg", note: "1년 · 공부 중", level: 45, group: "web", links: ["automation"] },
		{ id: "automation", name: "자동화", note: "반복 작업을 스크립트로", group: "tool" },
		{ id: "python", name: "Python", icon: "Python.svg", note: "2년 · 매주 사용", level: 93, group: "tool", links: ["automation", "cpp"] },
		{ id: "cpp", name: "C++", icon: "CPP.svg", note: "3개월 · 공부 중", level: 20, group: "tool" },
		{ id: "powershell", name: "PowerShell", icon: "PowerShell.svg", note: "6개월 · 공부 중", level: 45, group: "tool", links: ["automation"] },
	],
	layout: {
		desktop: [
			"html       css        .  python     cpp",
			"javascript typescript .  automation .",
			".          node       .  powershell .",
		],
		mobile: [
			"html       css",
			"javascript typescript",
			".          node",
			"automation automation",
			"python     powershell",
			"cpp        .",
		],
	},
};
