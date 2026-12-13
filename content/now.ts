import type { ActivityContent, NowContent } from "../site/types.ts";

export const activity: ActivityContent = {
	title: "GitHub 활동",
	intro: "만든 것은 되도록 공개 저장소에 올리고, 다른 저장소에도 이슈와 Pull Request로 참여합니다.",
};

export const now: NowContent = {
	title: "요즘 하고 있는 일",
	intro: "작은 도구들을 마무리하면서, 풀스택 프로젝트에 필요한 기반을 공부하고 있습니다.",
	building: [
		{
			name: "Archiver",
			text: "Python 표준 라이브러리만으로 파일과 폴더를 압축하고 해제하는 프로그램입니다.",
			progress: 98,
			language: "Python",
			repo: "https://github.com/minirang/archiver",
		},
		{
			name: "github-settings-exporter",
			text: "GitHub 저장소의 설정 페이지를 차례로 열어 현재 설정값을 TXT와 JSON으로 정리해 주는 Chrome 확장 프로그램입니다.",
			progress: 90,
			language: "JavaScript",
			repo: "https://github.com/minirang/github-settings-exporter",
		},
	],
	learning: {
		title: "Vite, TypeScript, Python",
		text: "Fetch와 API로 학교 정보를 보여 주는 웹 앱을 준비하고 있습니다. 동적인 페이지를 만들면서 API를 연동하고 데이터를 제공하는 방식을 공부하는 중입니다.",
	},
	reading: [
		{
			title: "코딩책과 함께 보는 소프트웨어 개념 사전",
			author: "김현정",
			status: "읽는 중",
			note: "운영체제와 소프트웨어 실행 환경, 웹 아키텍처, 협업에 필요한 기초 CS 용어를 정리한 책입니다.",
		},
		{
			title: "You Don't Know JS Yet",
			author: "Kyle Simpson",
			status: "다음 책",
			note: "스코프와 클로저, 형 변환, 비동기 패턴까지 JavaScript가 실제로 어떻게 동작하는지 깊이 다룹니다.",
			lang: "en",
		},
		{
			title: "코딩 자율학습 HTML+CSS+자바스크립트",
			author: "수코딩(김기수)",
			status: "참고서",
			note: "시맨틱 마크업, Flexbox와 Grid 레이아웃, DOM 이벤트 처리를 다루는 입문서입니다.",
		},
	],
	quote: {
		text: "AI 시대에 개발자로 산다는 게 어떤 의미인지 자주 고민합니다. 그래도 결국 중요한 건 말보다 직접 만들어 보는 일이라고 생각합니다.",
		source: "“Talk is cheap. Show me the code.” — Linus Torvalds",
		sourceLang: "en",
	},
};
