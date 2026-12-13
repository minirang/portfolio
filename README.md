<div align="center">

<img src="./public/images/minirang.svg" alt="" width="72" />

# minirang

학생 개발자 minirang의 포트폴리오입니다.

**[minirang.vercel.app](https://minirang.vercel.app/)**

</div>

![포트폴리오 첫 화면](./.github/screenshot.png)

## 소개

클라이언트 로직을 다듬고, 작지만 효과가 큰 도구를 만드는 일을 좋아합니다. 이 사이트에는 자주 쓰는 기술과 지금까지의 과정, 직접 만든 프로젝트, 오픈소스 기여와 GitHub 활동, 요즘 하고 있는 일을 모았습니다.

## 만든 방식

프레임워크 없이 정적 HTML을 기본으로 두고, 움직임과 인터랙션만 TypeScript로 더했습니다.

- **Vite + TypeScript**: 빌드할 때 `content/`의 데이터로 페이지를 만들고, 프로젝트 이미지를 WebP로 줄입니다.
- **GSAP, Lenis**: 스크롤 애니메이션과 부드러운 스크롤
- **three.js**: 첫 화면의 3D 톱니 (WebGL을 쓸 수 없으면 평면 그림으로 표시)

운영체제의 '동작 줄이기' 설정과 헤더의 모션 스위치를 따르며, JavaScript 없이도 모든 내용을 읽을 수 있습니다.

## 내용 수정

글과 목록은 모두 `content/` 폴더의 파일에 있습니다. 프로젝트 이미지는 `public/images/projects/`에 한 장만 넣고 파일 이름을 `content/projects.ts`에 적으면 됩니다.

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 타입 검사 후 dist/에 빌드
```

## 연락

- 이메일: [minseong130502@gmail.com](mailto:minseong130502@gmail.com)
- GitHub: [@minirang](https://github.com/minirang)
- npm: [~minirang](https://npmjs.com/~minirang)

## 라이선스

코드는 [MIT License](./LICENSE)를 따릅니다. 폰트(Pretendard, JetBrains Mono)는 SIL Open Font License 1.1, GSAP은 GreenSock Standard License, three.js와 Lenis는 MIT License로 배포됩니다.
