import type { Profile } from "../site/types.ts";

export const profile: Profile = {
	name: "minirang",
	role: "학생 개발자",
	headline: [{ text: "새로운 걸 배우고" }, { text: "쓸모 있는 걸", accent: true }, { text: "만듭니다." }],
	intro:
		"저는 한국 학생 개발자 minirang입니다. 클라이언트 로직을 다듬고 작지만 효과가 큰 도구를 만드는 일을 좋아합니다. 코드 구조를 깔끔하게 정리하고, 반복되는 일을 자동화하는 데 관심이 많습니다.",
	marquee: ["Learning & building", "things that challenge & impact"],
	contact: {
		title: ["좋은 것을", "같이 만들어요."],
		text: "궁금한 점이나 나누고 싶은 이야기가 있다면 편하게 연락해 주세요.",
		email: "minseong130502@gmail.com",
		github: "minirang",
		npm: "minirang",
	},
	footer: "학생 개발자 minirang",
	site: {
		title: "minirang 포트폴리오",
		description: "학생 개발자 minirang의 포트폴리오입니다. 만든 것과 배워 온 과정을 모았습니다.",
		url: "https://minirang.vercel.app/",
		ogImage: "https://minirang.vercel.app/images/thumbnail.png",
	},
};
