<div align="center">

<img src="./public/images/minirang.svg" alt="" width="72" />

# portfolio

minirang의 개인 포트폴리오 사이트 소스 코드

**[minirang.vercel.app](https://minirang.vercel.app/)**

</div>

![첫 화면](./.github/screenshot.png)

## 특징

- **프레임워크 없는 정적 사이트**: 빌드할 때 `content/`의 데이터로 HTML을 만들고, 움직임과 인터랙션만 TypeScript로 더합니다.
- **이미지 자동 최적화**: `public/images/projects/`에 원본 한 장만 두면 빌드할 때 크기별 WebP를 만듭니다.
- **스크롤 인터랙션**: GSAP ScrollTrigger와 Lenis로 만든 스크롤 연출, three.js로 그린 3D 톱니(WebGL을 쓸 수 없으면 평면 그림으로 대체)
- **접근성**: 운영체제의 '동작 줄이기' 설정과 모션 스위치를 따르고, JavaScript 없이도 모든 내용을 읽을 수 있습니다.

## 기술 스택

Vite · TypeScript · GSAP · Lenis · three.js · sharp · ESLint

## 시작하기

Node.js 20 이상이 필요합니다.

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 타입 검사 후 dist/에 빌드
npm run preview  # 빌드 결과 미리 보기
npm run check    # 린트와 타입 검사
```

## 폴더 구조

```
content/   글과 목록 데이터 (내용 수정은 여기서)
site/      빌드할 때 HTML을 만드는 템플릿과 Vite 플러그인
src/       브라우저에서 실행되는 TypeScript와 CSS
public/    이미지와 아이콘
```

## 내용 수정

- 글과 목록은 `content/*.ts`에서 고칩니다. 각 항목의 설명은 에디터에서 타입 힌트로 보입니다.
- 프로젝트를 추가하려면 `public/images/projects/`에 이미지를 넣고 `content/projects.ts`에 항목을 추가합니다.
- 잘못된 파일 이름이나 id가 있으면 빌드가 어느 파일이 문제인지 알려 줍니다.

## 라이선스

코드는 [MIT License](./LICENSE)를 따릅니다. 폰트(Pretendard, JetBrains Mono)는 SIL Open Font License 1.1, GSAP은 GreenSock Standard License, three.js와 Lenis는 MIT License로 배포됩니다.
