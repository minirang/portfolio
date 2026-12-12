<div align="center">

<img src="./public/images/minirang.svg" alt="" width="72" />

# minirang

새로운 걸 배우고, 쓸모 있는 걸 만드는 프론트엔드 개발자입니다.

**[minirang.vercel.app](https://minirang.vercel.app/)**

</div>

![포트폴리오 첫 화면](./public/images/screenshot.png)

## 안녕하세요

클라이언트 로직을 다듬고, 작지만 효과가 큰 도구를 만드는 일을 좋아합니다. TypeScript와 Node.js로 구조를 정리하고 반복 작업을 자동화하는 데 관심이 많습니다. 최근에는 소규모 팀의 웹사이트 작업에 참여했고, 점(.)만으로 코드를 쓰는 언어 [JeomLang](https://jeomlang.vercel.app/)을 만들었습니다.

이 저장소는 그동안 만든 것과 배워 온 과정을 한곳에 모은 제 포트폴리오 사이트입니다.

## 사이트에서 볼 수 있는 것

첫 화면의 톱니바퀴는 제가 쓰는 기술을 하나의 장치로 표현한 3D 모델입니다. 스크롤하거나 직접 잡아 돌리면 맞물린 톱니가 함께 움직입니다. 그 아래로 기술 사이의 관계를 보여 주는 구성도, 2019년부터의 타임라인, 주요 프로젝트인 CuffScript · JeomLang · online-paintboard · Night View가 이어집니다.

GitHub 활동 수치와 주로 쓰는 언어 비율은 방문할 때마다 GitHub API에서 새로 불러옵니다. 오픈소스 섹션에서는 Node.js, CPython, Vite 같은 프로젝트에 보낸 수정이 실제로 고친 글자 그대로 재생됩니다.

## 만든 방식

프레임워크 없이 정적 HTML을 기본으로 두고, 움직임과 인터랙션만 TypeScript 모듈로 더했습니다.

- **Vite + TypeScript**
- **GSAP** (ScrollTrigger, SplitText): 스크롤에 맞춘 애니메이션
- **three.js**: 첫 화면의 3D 톱니 (WebGL을 쓸 수 없으면 SVG 그림으로 대체)
- **Lenis**: 데스크톱 스크롤 보정
- **Pretendard, JetBrains Mono**

운영체제의 '동작 줄이기' 설정을 따르고, 헤더의 모션 스위치로 직접 끌 수도 있습니다. JavaScript가 없어도 모든 내용을 읽을 수 있습니다.

## 연락

- 이메일: [minseong130502@gmail.com](mailto:minseong130502@gmail.com)
- GitHub: [@minirang](https://github.com/minirang)
- npm: [~minirang](https://npmjs.com/~minirang)

<details>
<summary>로컬에서 실행하기</summary>

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 타입 검사 후 dist/에 빌드
npm run check    # 린트 + 빌드
```

필요한 환경 변수는 없습니다.

</details>

## 라이선스

코드는 [MIT License](./LICENSE)를 따릅니다. 폰트(Pretendard, JetBrains Mono)는 SIL Open Font License 1.1, GSAP은 GreenSock Standard License, three.js와 Lenis는 MIT License로 배포됩니다.
