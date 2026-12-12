import type { SkillsContent } from "../site/types.ts";

export const skills: SkillsContent = {
	title: "자주 쓰는 기술",
	description: "직접 써 본 기술을 함께 쓰거나 이어서 배운 순서대로 이어 두었습니다.",
	groups: {
		web: "웹",
		tool: "도구와 자동화",
	},
	items: [
		{ id: "html", name: "HTML", icon: "HTML.svg", note: "3년 · 매일 사용", level: 87, group: "web", links: ["css", "javascript"] },
		{ id: "css", name: "CSS", icon: "CSS.svg", note: "3년 · 매일 사용", level: 80, group: "web" },
		{ id: "javascript", name: "JavaScript", icon: "JavaScript.svg", note: "3년 · 매일 사용", level: 80, group: "web", links: ["typescript", "node"] },
		{ id: "typescript", name: "TypeScript", icon: "TypeScript.svg", note: "1년 · 공부 중", level: 60, group: "web", links: ["node"] },
		{ id: "node", name: "Node.js", icon: "Node.svg", note: "1년 · 공부 중", level: 45, group: "web", links: ["automation"] },
		{ id: "automation", name: "자동화", note: "반복 작업을 스크립트로", group: "tool" },
		{ id: "python", name: "Python", icon: "Python.svg", note: "2년 · 매주 사용", level: 93, group: "tool", links: ["automation"] },
		{ id: "powershell", name: "PowerShell", icon: "PowerShell.svg", note: "1년 · 공부 중", level: 45, group: "tool", links: ["automation"] },
	],
	layout: {
		desktop: [
			"html       css        .  python",
			"javascript typescript .  automation",
			".          node       .  powershell",
		],
		mobile: [
			"html       css",
			"javascript typescript",
			".          node",
			"automation automation",
			"python     powershell",
		],
	},
	legend: "막대는 스스로 평가한 숙련도입니다.",
};
