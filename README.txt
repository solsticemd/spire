스파이어 (가제) - 웹 3D 팀 대전 프로토타입

[혼자 연습]  index.html 을 더블클릭하면 크롬/엣지에서 바로 실행됩니다. (봇전)

조작
  WASD 이동 / Space 점프 / 마우스 조준 / 좌클릭 공격
  우클릭 조준경(린) / Q E Shift F 스킬 (F는 레벨 6)
  V 1인칭-3인칭 전환 / R 재장전(린) / C 미니맵 층 바꾸기 / P 일시정지(혼자 할 때만)
  미니맵 우클릭 = 그 지점까지 자동 이동 (층이 다르면 도약 패드/낙하 구멍을 알아서 거쳐 감)
  마우스 고정이 안 되면 방향키로 시점 조작

규칙: 3대3 라인전. 각 층(기반층/중앙층/첨탑층)에 포탑 2개와 억제기가 있고,
억제기를 하나라도 부수면 심장을 공격할 수 있습니다. 심장을 먼저 부수면 승리.
층 이동: 청록 원판(도약 패드)을 밟으면 위층으로 점프, 주황 테두리 구멍으로 뛰어내리면 아래층.


============================================================
온라인 설정 (회원가입/로그인 + 친구 대전)  — 처음 한 번, 약 15분, 비용 0원
============================================================
온라인은 "웹 주소(https)"로 열어야 동작합니다. (파일 더블클릭으로는 안 됨)
필요한 것: 구글 계정(Firebase), GitHub 계정(웹 주소 만들기)

[1] Firebase 프로젝트 만들기 (계정 저장 + 방/연결 중계)
  1. https://console.firebase.google.com 접속 → "프로젝트 추가" → 이름 spire → 애널리틱스는 끄기
  2. 왼쪽 "빌드" → Authentication → "시작하기" → 로그인 방법 → "이메일/비밀번호" 켜기 → 저장
  3. 왼쪽 "빌드" → Realtime Database → "데이터베이스 만들기" → 위치는 아무거나(싱가포르 추천)
     → "잠금 모드로 시작" → 만들어지면 "규칙" 탭 → 내용을 모두 지우고
     firebase-rules.json 파일 내용을 붙여넣고 "게시"
  4. 왼쪽 위 톱니 → "프로젝트 설정" → 일반 → 아래 "내 앱" → 웹(</>) 아이콘 → 닉네임 spire → 앱 등록
     나오는 firebaseConfig 의 값(apiKey, authDomain, projectId, appId)을 firebase-config.js 에 붙여넣기
     databaseURL 은 Realtime Database 화면 맨 위의 주소(https://…firebasedatabase.app 또는 …firebaseio.com)를 복사해서 넣기

[2] GitHub Pages 로 웹 주소 만들기
  1. https://github.com 에서 New repository → 이름 spire → Public → 만들기
  2. "uploading an existing file" 링크 → spire 폴더 안의 모든 파일과 js 폴더를 끌어다 놓기 → Commit
     (firebase-config.js 에 위에서 받은 값이 들어간 상태여야 함)
  3. Settings → Pages → Branch: main / root → Save → 1~2분 뒤 https://아이디.github.io/spire/ 에서 열림
  4. Firebase 콘솔 → Authentication → Settings → 승인된 도메인 → "도메인 추가" → 아이디.github.io

[3] 사용
  - 처음 열면 회원가입(아이디, 이메일, 비밀번호) → 로그인
  - 영웅을 고르고 "빠른 매칭"(자동으로 빈 방을 찾고, 없으면 새로 만들어 30초 대기 후 빈 자리는 봇으로 채움)
    또는 "친구 방 만들기"(초대 링크/코드를 친구에게 보냄)
  - 방장(방을 만든 사람)의 브라우저가 게임을 계산합니다. 방장이 나가면 그 판은 끝납니다.

알려 둘 점 (지금 버전의 한계)
  - 로그인은 아이디+비밀번호입니다. 입력한 이메일은 계정 정보에 저장만 되고, 인증 메일이나
    비밀번호 재설정 메일은 아직 보내지 않습니다. (비밀번호를 잊으면 새 아이디를 만들어야 함)
  - 방장 방식이라 방장이 마음먹으면 반칙이 가능하고, 방장의 인터넷이 느리면 모두 느립니다.
    정식 서비스 단계에서는 전용 서버로 바꿔야 합니다.
  - 일부 회사/학교 망에서는 WebRTC 가 막혀 연결이 안 될 수 있습니다.
  - Firebase 무료 요금제(Spark) 한도 안에서 친구들끼리 하기에는 충분합니다.

파일 구조
  index.html, style.css, firebase-config.js(설정값), firebase-rules.json(데이터베이스 규칙)
  js/data.js   맵 상수, 영웅 정의(새 영웅은 여기에 데이터로 추가)
  js/world.js  3층 맵, 바닥/구멍 판정
  js/units.js  유닛, 물리, 전투, 병력/포탑 AI, 시야
  js/hero.js   기본 공격과 스킬
  js/ai.js     자동 이동 길찾기, 영웅 봇
  js/net.js    온라인 동기화(방장 서버 방식, WebRTC)
  js/lobby.js  회원가입/로그인, 빠른 매칭, 방, 대기실
  js/hud.js    HUD, 미니맵
  js/main.js   입력, 카메라, 게임 루프
  js/lib/      Firebase 라이브러리, js/three.min.js
