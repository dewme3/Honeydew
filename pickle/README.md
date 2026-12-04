# 일광 생활 비서 (PWA)

부산 기장군 일광읍 생활에 필요한 **날씨 · 미세먼지 · 뉴스 · 정부 지원사업 · AI 비서**를 한 화면에서 보는 모바일 우선 웹앱입니다.
서버도 빌드 도구도 없이 **정적 파일만으로** 동작하며, GitHub Pages에 그대로 올릴 수 있습니다.

- 주소: `https://dewme3.github.io/Honeydew/pickle/` (저장소 `dewme3/Honeydew`, GitHub Pages `main` / `/ (root)`, 앱은 `pickle/` 폴더에 있음)
- 위치 기준: 부산 기장군 일광읍 `35.2649, 129.2335` (기상청 격자 nx=101, ny=78)
- 미세먼지 측정소: 부산 `기장읍` → `용수리` → `좌동` 순으로 시도 (일광읍 자체 측정소 없음)
- 디자인: 러블리 크림곰 테마 — 크림·블러시·민트 파스텔 팔레트(`#fff8ef` 배경), 크림곰 마스코트, 라이트/다크 자동

## 화면

| 탭 | 내용 |
| --- | --- |
| 홈 | 현재 기온·체감·습도·바람, 12시간 예보, 7일 예보, 미세먼지(PM2.5/PM10) 등급과 최근 6시간 추세, 알림 배지, 주요 뉴스, 관심 지원사업 |
| 뉴스 | 주요 / 경제 / 기술 / 세계 / 스포츠 5개 카테고리 |
| 지원사업 | 보조금24 공공서비스 검색·분야 필터·관심 키워드 필터 |
| 비서 | OpenAI API로 대화. 지금 화면의 날씨·미세먼지·뉴스·지원사업을 시스템 프롬프트에 자동 주입 |
| 설정 | 공공데이터포털 키, OpenAI 키·모델, 알림 기준(PM2.5/PM10/일교차/강수확률), 관심 키워드, 알림 권한 |

## 데이터 출처

| 데이터 | 기본(키 불필요) | 키 등록 시 |
| --- | --- | --- |
| 날씨 | Open-Meteo Forecast API | 기상청 단기예보 `VilageFcstInfoService_2.0` |
| 미세먼지 | Open-Meteo Air Quality API | 에어코리아 `ArpltnInforInqireSvc` |
| 뉴스 | Google News 한국 RSS → rss2json, 실패 시 CORS 프록시 + RSS XML 파싱 | 동일 |
| 지원사업 | 예시 카드(실제 API 응답 아님) | 보조금24 `gov24/v3/serviceList` |

## 설치 없이 바로 실행(로컬 확인)

```bash
# 저장소 루트(dewme3/Honeydew)에서
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/pickle/ 접속
```

## GitHub Pages 배포

1. 이 폴더(`pickle/`)의 파일을 저장소 `main` 브랜치의 `pickle/` 경로에 그대로 푸시합니다. (저장소 루트에는 원래 있던 페이지(`Clock.html`, `lunch.html` 등)와 `.nojekyll` 만 남습니다.)
2. GitHub 저장소 → **Settings → Pages**
3. **Build and deployment → Source: Deploy from a branch**
4. **Branch: `main` / folder: `/ (root)`** → **Save**
5. 1~2분 뒤 `https://dewme3.github.io/Honeydew/pickle/` 에서 열립니다. (이 저장소는 이미 Pages가 켜져 있어 `main`에 푸시하면 자동 배포됩니다.)
6. 휴대폰 Chrome에서 접속 → 메뉴 → **홈 화면에 추가**(또는 설치 배너)로 앱처럼 설치합니다.

저장소 루트의 `.nojekyll` 파일이 있어 Jekyll 처리 없이 정적 파일이 그대로 서빙됩니다. 앱의 매니페스트 `scope` · `start_url` 과 Service Worker 경로는 모두 상대 경로라 `pickle/` 하위에서 그대로 동작합니다.

## 키 등록

### 공공데이터포털 키 (기상청·에어코리아·보조금24)
1. <https://www.data.go.kr/data/15113968/openapi.do> 에서 **활용신청** (무료·자동 승인)
2. 마이페이지 → 개발계정 상세 → **일반 인증키(Encoding 또는 Decoding)** 복사
3. 앱 **설정 → 공공데이터포털 키**에 붙여넣고 저장 → **연결 테스트**

Encoding 키(`%` 포함)는 그대로, Decoding 키는 `encodeURIComponent`로 변환해 `serviceKey`로 전달합니다.

### OpenAI 키
1. <https://platform.openai.com/api-keys> 에서 키 발급
2. 앱 **설정 → OpenAI 키**에 저장 → **연결 테스트** → 모델 선택(기본 `gpt-4o-mini`)

## 보안 · 한계

- 모든 키는 **브라우저 `localStorage`** 에만 저장되며, 화면에는 마스킹되어 표시됩니다. 서버로 전송되지 않습니다.
- 다만 같은 출처의 스크립트는 값을 읽을 수 있으므로 **공용 기기에서는 키를 저장하지 마세요.**
- 정적 앱이므로 **백그라운드 푸시 알림은 지원하지 않습니다.** 앱을 열었을 때 기준 초과를 감지해 Service Worker 알림을 띄우며, 같은 알림은 하루 한 번만 표시됩니다.
- 뉴스는 Google News RSS를 rss2json(무료, 요청 한도 있음)으로 받고, 실패하면 공개 CORS 프록시로 XML을 직접 파싱합니다.
- 지원사업 예시 카드는 실제 API 응답이 아니며, 실제 데이터는 키 등록 후 표시됩니다.
- API 키가 없거나 네트워크가 막히면 오류 문구와 함께 마지막으로 성공한 값(캐시)을 보여줍니다.

## 파일 구조

```
pickle/index.html            화면 마크업(5개 탭)
pickle/styles.css            크림곰 테마, 라이트/다크 자동, safe-area 대응
pickle/app.js                ES2017 이하 문법, 모든 로직
pickle/sw.js                 Service Worker: 앱 셸 캐시 + 알림
pickle/manifest.webmanifest  PWA 매니페스트
pickle/icon.svg              아이콘(벡터)
pickle/icons/                설치용 PNG 아이콘(192/512/maskable)
.nojekyll                   GitHub Pages Jekyll 비활성화(저장소 루트)
```

## 검증

`daily-assistant-pwa-verify/`의 스크립트로 확인했습니다.

- ES2017 파서(esprima 4.0.1) 통과, `?.`/`??`/전개 연산자 0건
- HTML id 99개 참조 일치, 태그 균형, 자산 경로
- CSS 문법·변수·`[hidden]` 규칙
- Open-Meteo(예보·대기질), Google News RSS/rss2json, 보조금24, 기상청/에어코리아 실제 응답 필드 매핑
