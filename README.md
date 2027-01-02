# whateveriwant

AI · Security · Cryptography · Vulnerabilities · CS · Algorithms · OS · Network · AI for Security를 정리하는 개인 지식백과입니다.
최신 AI 소식과 연구에서 관련 개념으로 이어서 공부할 수 있습니다.

[사이트 바로가기](https://ttzero25.github.io/whateveriwant/)

## 로컬 실행

Node.js 22 이상과 Python 3가 필요합니다.

```sh
npm ci
npm run build
npm run preview
```

브라우저에서 http://127.0.0.1:4173 을 엽니다.

`npm run verify`로 빌드, 문서·수집 데이터 무결성, 전체 단위 테스트를 확인합니다. Chrome이 설치된 환경에서는 미리보기를 켜고 별도 터미널에서 `npm run check:browser`를 실행하세요. 다른 포트라면 `npm run check:browser -- http://127.0.0.1:4197/`처럼 주소를 지정합니다.

## 관리

- `content/`: 개념 문서
- `content/en/guides.json`: AI·Security for AI·CS·OS 영어 학습 가이드(핵심 개념, 예시, 확인할 점). 한국어 전체 글과 구분하며 원문 출처는 해당 한국어 문서에서 연결합니다.
- `web/`: 화면과 스타일
- `sources/`: 참고 출처
- `data/research.json`: OpenAI · Anthropic · arXiv 소식과 짧은 원문 발췌
- `data/ai-papers.json`: 갱신 후에도 유지할 대표 AI·LLM 논문, arXiv 최초 제출일, 한영 요약, 관련 개념
- `data/conferences.json`: IEEE S&P · USENIX Security · ACM CCS · NDSS · ICML 논문
- `data/research-summaries.json`: 출처를 확인해 작성한 한국어 TL;DR
- `npm run update:research`: 동향 수동 갱신 후 다시 빌드

문서는 AI 작성 해설과 공식 자료의 일부 원문 발췌를 포함합니다. 출처와 이용 조건은 각 문서에 표시합니다.

학회는 2026 공식 목록에서 AI 관련 제목을 알파벳순 8건씩 선별합니다. 전체 논문은 각 학회의 공식 목록 링크에서 볼 수 있습니다. 새 글의 한국어 요약은 확인 후 추가하며, 아직 없으면 짧은 영어 원문 발췌를 표시합니다. 학회 연도·수집 주소는 `scripts/conference-feeds.mjs`에서 관리합니다.

## 매일 자동 갱신

`.github/workflows/pages.yml`은 매일 08:17 KST에 공식 출처를 수집하고, 스냅샷을 `main`에 커밋한 뒤 GitHub Pages에 배포하도록 구성되어 있습니다. GitHub 실행 상황에 따라 지연될 수 있습니다. 저장소의 Pages 게시 소스를 **GitHub Actions**로 설정해야 활성화됩니다. Actions의 **Refresh research and deploy → Run workflow**로 바로 실행할 수도 있습니다.

새 글의 제목·짧은 발췌와 수집 상태는 자동으로 갱신됩니다. arXiv 검색 API는 순차 요청하고, 일시적 오류는 대기 후 최대 두 번 재시도합니다. 일부 출처 수집에 실패하면 저장 목록을 보존하고 실패한 주소와 원인을 로그에 남깁니다. `node scripts/update-research.mjs --source=anthropic`으로 한 출처만 다시 수집할 수 있습니다. 스냅샷은 `npm run verify` 통과 후에만 커밋하며, Actions 실행 요약에는 출처 상태와 한국어 요약 제공 편수가 표시됩니다.

### 한국어 요약과 번역

- `npm run draft:summaries -- --limit=20`으로 아직 한국어 요약이 없는 AI 논문의 검토 목록을 `.preview/`에 만듭니다. 이 파일은 Git과 배포에서 제외됩니다.
- 로컬 Ollama에 모델이 이미 있다면 `npm run draft:summaries -- --model=모델명:태그 --limit=20`으로 한국어 초안도 생성합니다. 로컬 모델에는 공개 제목·발췌만 전달합니다. 모델 설치나 자동 게시는 하지 않습니다.
- 원문과 대조한 항목만 `data/research-summaries.json`에 같은 키로 옮기고 `checked_on`에 검토일을 기록하세요. 제목만 보고 작성한 문장은 `basis: "title"`로 표시합니다. 발췌 기반 요약은 제목·발췌·출처 날짜가 달라지면 재검토 전까지 표시하지 않습니다.
- 지원 브라우저에서 한국어 요약이 없는 영어 발췌와 영어 가이드가 없는 한국어 본문은 버튼으로 기기 내 번역을 요청할 수 있습니다. 처음에는 언어 팩 다운로드가 필요할 수 있습니다. 자동 번역은 저장된 요약과 구분하며 실패해도 원문을 유지합니다.

ROS & Autonomous Security Watch (`#/robotics-security`)는 AI Research Watch와 같은 검색·출처·주제·기간 필터, 한영 TL;DR, 모바일·다크 모드를 제공합니다. Open Robotics Discourse의 security 태그(커뮤니티 게시물)와 arXiv의 로봇·자율주행 보안 검색 결과를 별도 수집합니다. arXiv는 최초 제출일 기준이며, 보안 키워드로 선별하므로 포괄적인 취약점 목록은 아닙니다.

- `data/robotics-security.json`: 별도 동향 스냅샷과 출처 상태
- `node scripts/update-research.mjs --robotics`: 해당 동향만 갱신
- 매일 실행되는 `update:research`와 Pages 배포에 포함됩니다. 수집 실패 시 이전 목록을 유지합니다.
- 검증: `node --test scripts/robotics-feeds.test.mjs`, 빌드·미리보기 후 `node scripts/check-robotics.mjs`

ROS Watch의 **보안 학회 아카이브**는 IEEE S&P, USENIX Security, ACM CCS, NDSS, VehicleSec의 2025년 이후 목록과 NDSS 2024를 추적합니다. 자율주행·차량·ROS·Physical AI 관련 제목을 선별해 상한 없이 보관하며, 학회 연도 내림차순(동년은 학회·제목순)으로 표시합니다. 개별 게시일은 추정하지 않습니다. 동향과 학회 논문은 하나의 카드 목록에서 통합 검색하며, 출처·학회/연도/주제/유형 필터를 함께 적용합니다. 같은 연도에서는 게시일이 있는 동향이 먼저 표시되고, 개별 날짜가 없는 학회 논문은 학회·제목순으로 표시됩니다.

- `data/robotics-conferences.json`: 누적 아카이브, 최초 수집 시각, 출처 상태
- `node scripts/update-robotics-conferences.mjs`: 수동 갱신. `update:research`의 일일 작업에도 포함됩니다.
- 일시적으로 목록에서 빠지거나 수집이 실패해도 기존 논문을 유지합니다. 제목 키워드 선별이므로 완전한 분야 목록을 보장하지 않습니다. 출처 상태를 화면에서 확인할 수 있습니다.
- 원문 초록이 제공된 경우 짧은 발췌를 표시하고, 한국어 요약은 별도로 작성된 항목만 표시합니다.

홈의 **오늘 업데이트**는 한국 시간(KST)을 기준으로 AI 동향, ROS·자율주행 동향, 보안 학회 아카이브를 함께 표시합니다. 오늘 게시·공고된 글과 오늘 새로 수집/변경된 글을 구분하며, 과거 학회 논문을 오늘 추가한 경우 학회 연도를 따로 표시합니다. 수집기는 `first_seen`과 `updated_at`을 보존하고, 기존 글의 알 수 없는 최초 수집일은 임의로 채우지 않습니다. 검증: `node --test scripts/daily-updates.test.mjs`, 미리보기 후 `node scripts/check-daily-updates.mjs`.

**Network Security Watch** (`#/network-security`)는 ROS Watch와 같은 통합 카드 목록·검색·필터·북마크·한영 TL;DR을 제공하며, 네트워크 보안 논문만 따로 모아봅니다. arXiv의 네트워크 보안 프리프린트(TLS·DNS·BGP·DDoS·침입탐지·무선·셀룰러·프로토콜·익명 통신)와 IEEE S&P·USENIX Security·ACM CCS·NDSS의 2025년 이후(및 NDSS 2024) 논문 중 네트워크 보안 제목을 키워드로 선별해 상한 없이 보관합니다. 주제는 프로토콜·라우팅·무선·DDoS/침입탐지·트래픽 분석·익명성으로 분류하며, 제목 키워드 선별이므로 완전한 분야 목록은 아닙니다. arXiv는 프리프린트입니다.

- `data/network-security.json`: arXiv 동향 스냅샷과 출처 상태
- `data/network-conferences.json`: 누적 학회 아카이브와 출처 상태
- `node scripts/update-research.mjs --network`: arXiv 동향만 갱신 / `node scripts/update-network-conferences.mjs`: 학회 아카이브만 갱신. 둘 다 일일 `update:research`와 Pages 배포에 포함됩니다.
- 수집 실패 시 기존 목록을 유지합니다. 검증: `node --test scripts/network-conferences.test.mjs`, 빌드 후 `node scripts/check-research-data.mjs`

**보안 이슈 Watch** (`#/security-news`)는 홈의 별도 배너와 AI Research Watch 바로 아래 사이드바 메뉴에서 열 수 있습니다. 보안뉴스·데일리시큐·The Hacker News·CISA의 RSS를 수집하며 국내·해외는 매체/기관 소재 기준입니다. 사건 발생 국가를 추정하지 않습니다. 제목과 짧은 원문 발췌를 게시일 최신순으로 표시하고 지역·출처·주제·기간 검색을 제공합니다.

- `data/security-news.json`: 출처별 최대 150건 보관, 실패 시 이전 목록 유지
- `node scripts/update-security-news.mjs`: 수동 수집. 일일 `update:research` 작업에 포함됩니다.
- `node --test scripts/security-news-feeds.test.mjs`, 미리보기 후 `node scripts/check-security-news.mjs`: 날짜·링크·필터와 배너/메뉴 동작 검증

## AI 에이전트 설계와 보안

`#/agents`에서 접속 지연 문의를 조사하는 가상 사례를 두 경로로 읽을 수 있습니다. AI에서는 도구 호출·워크플로·평가를, Security for AI에서는 실행 승인·메모리와 권한 위임·MCP 연결을 다룹니다. 홈과 사이드바, AI·LLM·Security for AI 목록, Network Security Watch에서 접근할 수 있습니다.

하단의 연구 목록은 AI Research Watch의 에이전트 항목만 표시하고 북마크와 추천을 공유합니다. 제목과 초록·발췌 키워드로 선별하므로 오분류나 누락이 있을 수 있습니다. **에이전트 보안**은 **AI 에이전트**의 하위 주제로 안전성 연구도 포함합니다. **대표 논문**에서 ReAct, AgentDojo와 Offensive 실험의 참고 논문 6편을 관련 문서와 함께 읽을 수 있습니다.

## AI·LLM 논문

`#/research` 상단의 **논문 전체**는 기관 동향을 제외합니다. **대표 논문**에서 기초 논문의 한영 요약과 관련 개념을 보거나, **LLM 논문**으로 좁힌 뒤 출처·연도·주제·유형을 조합할 수 있습니다. 학회 논문은 개별 게시일을 추정하지 않고 학회 연도로 정렬합니다.

- arXiv의 `cs.AI`, `cs.LG`, `cs.CL`, `cs.CV`, `cs.RO`, `cs.SD`, `cs.CR`을 함께 구독합니다. 공고일이 최신인 순서로 첫 번째 해당 분야와 LLM·강화학습·에이전트·에이전트 보안 주제별로 최대 60편씩 선별해 중복을 제거합니다. 여러 분야에 걸친 논문은 여러 주제로 검색할 수 있으며, 분류 코드와 키워드 기반이므로 전체 목록은 아닙니다.
- 매일 기존 워크플로에서 갱신합니다. 수동으로 arXiv만 갱신하려면 `node scripts/update-research.mjs --arxiv` 후 `npm run build`를 실행합니다. 대표 논문은 빌드 때 합치며 동일한 arXiv URL을 두 번 표시하지 않습니다.

## 학습 대시보드와 통합 검색

홈 검색창에 입력하면 업데이트 대신 문서·프로젝트·논문 및 동향·보안 이슈의 검색 결과와 건수를 보여 줍니다. 논문 및 동향에는 현재 Watch 목록에서 빠졌지만 북마크에 제목이 남은 글도 포함됩니다. 브라우저 뒤로 가기나 새로고침 시 해당 방문의 검색어, 필터, 추천일, 스크롤 위치를 복원합니다.

문서를 열면 최근 본 문서에 추가됩니다. 문서 상단에서 **읽음** 또는 **학습 완료**를 선택할 수 있고, **학습 완료**만 분야별 완료 수에 반영됩니다. 북마크한 글은 **읽을 예정 → 읽는 중 → 읽음 → 구현 완료** 중 하나로 표시할 수 있습니다. **학습 대시보드**(`#/dashboard`)에서 프로젝트, 최근 문서, 분야별 진도와 저장한 글을 확인하세요. 기록이 있으면 홈에도 이어 보기 링크가 나타납니다.

## 북마크 유지와 복원

AI·ROS·네트워크 Watch의 ☆를 누르면 제목, 원문 링크, 날짜, 주제와 제공된 요약을 브라우저에 저장합니다. `#/bookmarks`는 최신 피드에서 빠진 글도 저장한 내용으로 표시합니다. 서버나 다른 브라우저로 자동 동기화하지 않습니다.

**통합 백업 다운로드**는 북마크, 문서 열람 기록과 학습 상태, 읽기 상태, 프로젝트 진행 상태와 작업 공간, 방문 당시 추천을 평문 JSON으로 저장합니다. 기기를 옮기거나 브라우저 데이터를 삭제하기 전에 개인 공간에 보관하세요. **백업 불러오기**는 기존 기록을 우선하고 누락된 기록을 추가합니다. **북마크만 다운로드**와 이전 북마크 파일도 지원합니다.

쓰기 가능한 파일 선택을 지원하는 브라우저에서는 **다른 기기와 파일로 동기화**로 직접 선택한 북마크 전용 백업과 브라우저의 누락 항목을 양방향 병합합니다. 통합 백업에는 적용되지 않습니다. 개인 클라우드 폴더에 백업을 저장하고 각 기기에서 파일 갱신을 기다린 뒤 순서대로 실행하세요. 삭제는 전파하지 않으므로 지운 항목이 다시 나타날 수 있습니다. 동시 편집이 감지되면 중단합니다.

예전 ID만 남아 있으면 북마크 페이지에서 현재 피드와 2026-12-21까지 Git에 저장된 공개 수집 이력을 차례로 대조합니다. 전체 이력을 포함한 빌드가 필요하며, 과거 색인(`bookmark-history.json`)은 필요한 경우에만 내려받습니다. 일치하지 않는 항목도 원문 주소 또는 ID로 남겨 둡니다. 사이트 데이터를 지워 ID까지 사라진 경우에는 백업이 필요합니다.

### 북마크 기반 논문 추천

북마크 상단의 **맞춤 추천 논문**은 저장한 글의 주제와 제목 키워드를 AI·ROS·네트워크 Watch의 프리프린트 및 학회 논문과 비교합니다. 여러 번 저장한 주제와 구체적인 키워드를 우선하고, 동점이면 최근 논문을 먼저 보여줍니다. 이미 저장한 논문, 같은 제목, 같은 arXiv 논문의 다른 버전은 제외합니다. 북마크와 관심사는 외부로 보내지 않습니다.

추천 이유는 카드의 **공통점**에서 확인하세요. **다른 추천**으로 다음 후보를 보고 ☆로 저장하면 추천이 갱신됩니다. 좁은 화면에서는 한 편, 넓은 화면에서는 최대 세 편씩 표시합니다. 피드나 학습 문서를 불러오지 못해도 저장 목록과 백업은 사용할 수 있습니다.

## 토이 프로젝트 추천

사이드바의 **토이 프로젝트 추천**(`#/projects`)은 AI 에이전트 설계(`#/projects/agents`), LLM 보안(`#/projects/llm`), 순수 AI/ML(`#/projects/ai-ml`)에서 매일 하나씩 추천합니다. **AI 에이전트 설계** 안에서는 아래 세 유형마다 일일 추천이 하나씩 있습니다. 유형 선택은 전체 주제·일일 추천·북마크 기반·최근 연구와 함께 쓸 수 있습니다.

**지난 추천**에서 추천일(KST)을 고르면 그날의 프로젝트와 당시 대표 관련 논문을 다시 볼 수 있습니다. 2026-12-29부터의 수집 기록을 바탕으로 시작하며, Pages 예약·수동 갱신 때 `data/project-history.json`에 날짜별 프로젝트 ID와 대표 관련 논문을 저장합니다. 방문하지 않은 날의 공개 추천도 조회할 수 있습니다. 배포 전 이 브라우저에서 먼저 본 추천이 공개 기록과 다르면 같은 날짜의 **방문 당시** 항목에 남습니다.

**일일 추천**은 기본적으로 진행 중이거나 완료한 프로젝트를 제외합니다. 제외 옵션을 해제하거나 난이도·소요 시간 필터와 **다른 추천**으로 후보를 바꿀 수 있습니다. 대체 후보는 날짜가 바뀐 뒤 **지난 추천 → 해당 날짜 · 다른 추천**에서 확인할 수 있습니다. 공개 추천 기록은 바뀌지 않습니다.

카드에서 **진행 중으로 표시** 또는 **완료로 표시**를 누르면 날짜나 분야에 관계없이 상단의 **진행 중인 프로젝트** 또는 **완료한 프로젝트** 목록으로 이동합니다. 완료 목록은 기본으로 접혀 있습니다. 제목을 펼쳐 계획과 논문을 확인하고, 다른 상태를 선택해 목록을 옮기거나 **✓ 진행 중** 또는 **✓ 완료**를 다시 눌러 표시를 해제할 수 있습니다.

**작업 공간 열기**에서 시작·완료일(KST), 체크리스트, 실험 메모와 GitHub 저장소를 관리하고 Markdown 보고서를 내려받을 수 있습니다. 일시 중지해도 작업 기록은 대시보드에 남습니다. 개인 기록은 브라우저에 저장되며 공개 추천 파일이나 북마크 전용 백업이 아닌 통합 백업에 포함됩니다.

- **일반 설계**(`#/projects/agents/general`): 반복 검색, 병렬 계획, 역할 분담, 장기 기억, 자기 수정, 도구 선택을 구현합니다. 순수 AI/ML과 마찬가지로 보안 논문·북마크는 연결하지 않습니다.
- **Offensive**(`#/projects/agents/offensive`): 레드팀과 블루팀의 배송 게임, 기억 오염, 숨은 역할, 프롬프트 인젝션 기록 비교, 보상 해킹, 깃발 퍼즐을 다룹니다. 가상 환경과 미리 작성한 기록으로 에이전트의 실패를 측정합니다.
- **Defensive**(`#/projects/agents/defensive`): 경보 분류, 보고서 출처 추적, 기억 만료, 일정 재승인을 설계합니다. 기존 `#/projects/agents/security` 링크도 이 목록을 엽니다.

매일 08:17 KST로 예약된 Pages 작업은 arXiv를 수집하고 `dist/security-projects.json`에 추천일, 수집일, 세 분야의 대표 추천(`picks`)과 에이전트 유형별 추천(`agentPicks`)을 기록합니다. 에이전트 유형별 실험은 한국 날짜를 기준으로 하루 한 칸씩 순환합니다. 전체 추천에는 월·목·토에 일반 설계, 화·금에 Offensive, 수·일에 Defensive를 표시합니다. LLM 보안과 AI/ML은 당일 순번에서 두 칸씩 건너뛰며 최근 관련 논문이 있는 첫 실험을 우선합니다. 새 논문이 없으면 기본 참고 논문을 사용합니다. 자정 이후 배포 전에는 브라우저가 보유한 자료로 그날의 추천을 계산합니다.

추천일은 논문 발표일이 아닙니다. **최근 연구**는 북마크와 무관하게 AI Watch에서 최근 30일(UTC, 오늘 포함) 동안 제목이 일치하는 관련 논문 수 순으로 정렬합니다. AI·로봇·네트워크 일반 실험(`#/projects/archive`)은 세 Watch를 사용합니다. 날짜 없는 학회 자료와 일반 소식은 빼고 같은 제목이나 arXiv 번호는 한 번만 셉니다.

**북마크 기반**(`#/projects/saved`)은 원 논문·제목·태그 순으로 이 브라우저에서만 비교합니다. 저장한 글 하나를 기준으로 고를 수도 있습니다. **실험 계획 보기**에서 논문의 어떤 아이디어를 사용했는지, 무엇을 구현하고 측정할지 확인할 수 있습니다. Markdown 계획서와 공개 일일 추천 파일에는 북마크를 넣지 않습니다.

미리보기 후 `node scripts/check-research.mjs`, `node scripts/check-research-summaries.mjs`, `node scripts/check-bookmarks.mjs`로 확인할 수 있습니다.
