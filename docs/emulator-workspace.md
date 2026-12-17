# 실기 프로그램 연습실 · v50

현재는 v53입니다. 추가된 Windows8유형·라우터17유형·문제지의 최신 사용법은 [2026-12-18 보고서](emulator-server-audit-2026-12-18.md)를 참고하세요. 아래 초기 구현 범위는 버전별 이력과 함께 읽습니다.

2026-12-16 기준. UTP 작업대를 유지하고 Windows·라우터 작업 공간을 새로 구성했다.

## 바로 시작

1. 사이트에서 **실기 → 프로그램 선택**을 연다.
2. Windows 실습용 / Router Emulator / 모의고사 중 하나를 고른다.
3. 문제 조건을 읽고 창이나 콘솔에서 직접 작업한다.
4. 답안 확인/제출을 누르면 지정한 조건별 결과를 볼 수 있다.

### Windows

왼쪽 목록에서 **네트워크 속성** 또는 **DNS**를 선택한다.

- 네트워크: 이더넷 → 속성 → IPv4 → 속성. 수동 IP와 DNS를 선택해 입력하고 보조 DNS·고급의 추가 게이트웨이까지 설정한다. IPv4 확인 후 이더넷 속성에서도 **확인 또는 적용**을 눌러야 가상 어댑터에 적용된다. 취소하면 적용 전 상태를 유지한다.
- DNS: 새 영역 → icqa.or.kr → 속성·SOA. 시간 단위는 화면에 표시한 분/일/시간이다. 새 호스트(A)에서 www와 IP를, 새 별칭(CNAME)에서 ftp와 대상 FQDN을 입력한다. 확인 시 적용하며 취소는 초안을 버린다.
- 다른 Windows 항목은 **준비** 표시다. 제공되지 않은 설정을 지원하는 것처럼 채점하지 않는다. 정방향 DNS만 구현했으며 PTR·실제 질의·동적 업데이트·zone transfer는 구현하지 않았다.

### 라우터

문제 유형을 고르고 문제의 ROUTER 번호를 확인한다. 오른쪽에서 장비를 선택해 프롬프트 뒤에 명령만 입력한다. 장비 4대의 상태는 서로 다르다.

- enable → configure terminal → interface 또는 line → 설정 → end → copy running-config startup-config → Enter.
- en / conf t / ip add / copy r s 등 모호하지 않은 축약을 지원한다. 오타는 설정을 변경하지 않고 오류를 출력한다.
- `show interfaces`는 설정한 IP·주석·대역폭·클럭을, `show users/flash/processes`는 명시된 학습용 예시 출력을 보여준다. 물리 연결/패킷/CPU/플래시를 측정하는 것은 아니다.
- 15개 유형: IP, 대역폭, 클럭, 주석, Secondary IP, VTY 암호, 자동 종료, 콘솔 암호, 활성화, 호스트 이름+콘솔, 인터페이스·사용자·라우팅·플래시·프로세스 확인.
- **풀이 순서·명령 해설**은 필요할 때 펼친다. 답안 확인은 startup-config와 해당 문제의 조건을 확인한다. write memory는 명령으로 동작하지만 이 문제 묶음에서는 copy 저장 조건을 충족하지 않는다.

### 모의고사

제공 문제 중 IP/대역폭/클럭 3개를 묶은 **자체 20분 라우터 연습**이다. 공식 모의고사의 전체 문제/배점/시간을 복제하지 않는다. 문제1~3을 전환하고 지정 장비에 설정한다. 제출 또는 시간 만료 후 입력은 잠긴다. 모의고사 시작은 라우터 장비를 새로 준비하므로 연습 상태와 섞지 않는다. 페이지를 나가면 interval은 해제되며 같은 모드로 돌아오면 deadline으로 남은 시간을 계산한다. 새로고침은 장비·시간을 초기화한다.

### UTP

`#lab/cable`에서 기존 색 선택·드래그·핀 교환·직결/교차 예제를 이용한다. UTP 화면에서는 케이블 조건만 검사한다. 실제 압착·도통 검사는 실물로 연습해야 한다.

## 범위와 출처

자체 HTML/JS 시뮬레이터다. 공식 EXE/MSI·Windows·IOS의 실행/변환본이 아니다. 공식 로고와 바이너리를 재배포하지 않는다. 설치·로그인·API·실제 네트워크 명령·외부 학습 기록 전송은 없다. 가상 장비와 DNS는 탭 메모리만 사용하고 필기 기록/점수와 섞지 않는다.

- [Router Emulator 공식 안내](https://www.icqa.or.kr/cn/board/dataroom/21)
- [모의고사 예제 프로그램 공식 안내](https://www.icqa.or.kr/cn/board/dataroom/20)
- [실습용 에뮬레이터 공식 안내](https://www.icqa.or.kr/cn/board/dataroom/18)
- 문제/화면은 사용자가 2026-12-16 제공한 텍스트와 7개 캡처를 참고했다. 명령 오타 banwidth→bandwidth, no shoutdown→no shutdown을 교정했다. console 프롬프트는 config-line이며, login은 요구한 문제에만 조건으로 판정한다. 제공 IPv4 지문의 게이트웨이가 다른 서브넷인 점은 지문 그대로 표시하고 통신 가능으로 해석하지 않는다.

## 개발 수정 위치

| 책임 | 파일 |
|---|---|
| 문제·기대 조건·공식 출처 | assets/network/data/emulator-tasks.js |
| 콘솔 문법·모드·저장·상태 | assets/network/domain/practical-lab.js |
| 런처·문제 탭·장비 선택·타이머 | assets/network/pages/emulator-page.js |
| DNS 창·초안 확인·레코드·검사 | assets/network/ui/emulator-dns.js |
| IPv4 창·적용/취소 | assets/network/ui/lab-windows.js |
| Windows 10 실습 영역 스타일 | assets/network/css/emulator.css |
| 라우트·이벤트·해제 연결 | assets/network/app.js |

기존 practicalStudy의 완료/진행 데이터는 삭제하지 않는다. 기존 단계별 화면 코드는 이전 회귀 테스트와 이력을 위해 보존하지만 현재 실기 진입점은 새 연습실이다. 현재 실습장 상태는 백업에 포함하지 않는다.

## v50 세부 설정창과 원문 풀이

- 네트워크 속성은 첨부 순서의7개 구성 요소와 선택/체크 상태·설명을 표시한다. IPv4와 IPv6는 선택 후 속성 버튼으로 각각 연다. IPv6 주소·0~128 접두사·게이트웨이·DNS를 입력하고 확인/취소할 수 있다. 제공 문제의 채점 대상은 IPv4이므로 IPv6 추가 연습을 공식 문제 채점으로 환산하지 않는다.
- IPv4/IPv6의 **고급(V)…**은 별도 창이다. IP 주소·게이트웨이의 추가/편집/제거, 메트릭, DNS 사용 순서, 접미사·등록 옵션을 다룬다. IPv4 WINS 탭에는 서버 목록·LMHOSTS 체크·NetBIOS 선택이 있다. LMHOSTS 파일 가져오기는 현재 비활성 표시이며 실제 파일을 읽지 않는다. IPv6 고급 창에는 WINS 탭을 표시하지 않는다.
- 추가 창 확인 → 고급 창 확인 → 프로토콜 확인 → 연결 속성 확인/적용 순서로 반영한다. 하위 취소는 그 창의 초안만 버린다. 입력 중 재렌더링으로 칸이 초기화되지 않도록 변경 이벤트 처리를 구분했다.
- DNS에서 **정방향 조회 영역 우클릭 → 새 영역**을 선택한다. 모바일에서는 동작(A) 메뉴 또는 새 영역 버튼도 이용할 수 있다. 시작→형식→이름→파일→동적 업데이트→완료의6단계를 진행하며 기본은 주 영역이다. 마지막 마침 전에는 영역이 적용되지 않는다. 생성 후 트리/목록에서 영역을 선택하면 SOA·NS·레코드 목록을 본다.
- 영역 우클릭→속성은 일반 탭으로 열린다. SOA·이름 서버·WINS·영역 전송 탭을 선택할 수 있다. SOA 기본값은 제공 캡처의 Serial0/ICQAServer./hostmaster.이며 문제의 값을 직접 입력한다. 분/시간/일 단위는 초로 환산해 비교한다. 탭 이동은 초안을 보존하고 취소는 버리며 적용은 창을 유지한다. 서버/WINS/전송 허용 설정은 모형의 상태만 보관하고 실제 서버 동작을 실행하지 않는다.
- 풀이의 번호/줄바꿈/표현은 **내가 작성한 원문**으로 보존한다. 원본은 docs/study/practical-user-notes.txt이며 python scripts/build-emulator-solutions.py로 emulator-solutions.js를 생성한다. 생성 결과만 직접 수정하지 않는다. 오타와 기술 보정은 별도 접기에만 표시한다.
- `exit`는 한 단계씩, `end`는 설정 모드에서 바로 관리자 EXEC Router#로 나온다. 따라서 원문의 exit2회도 맞고 end1회도 가능하다. 기존 자동 생성 풀이로 원문을 대체하지 않는다.

## v51 검증과 속성 보완
SOA의 증가·찾아보기는 로컬연습데이터를 사용한다. 일반의 에이징은 확인/취소 후 상위 적용으로 저장하는 모형이다. 실제 레코드 청소는 수행하지 않는다. [첨부화면 대조·직접 버튼 검증·남은 범위](emulator-screen-audit-2026-12-16.md).

## v53 Windows 추가 과제와 문제지

[실습 순서·화면별 반영·검증/제한](emulator-server-audit-2026-12-18.md). 라우터는 기본 게이트웨이·DHCP pool이 추가되어17유형이다.

| 책임 | 파일 |
|---|---|
| Windows 고정/변형 목표·지문, 라우터 변형 | assets/network/data/emulator-exercises.js |
| DHCP·IIS·사용자와 초안 확인/채점 | assets/network/ui/emulator-server.js |
| 보안 정책·서비스와 즉시 동작/설정 확인 | assets/network/ui/emulator-policy.js |
| 떠 있는 시험지·분리창·이동·해제 | assets/network/ui/emulator-question-sheet.js |

EmulatorPage가 공통 문제 선택과 모듈 조립을 담당한다. DNS의 getTarget은 같은 목표 객체를 읽는다. 내부 렌더는 타이머만 정리하고, 실제 unmount는 문제지/분리창까지 닫는다. 공식 전체 MMC가 아니며 여전히 단일 server 모듈 안에 DHCP/IIS/사용자 책임이 모여 있는 구조다. 유형 확장이 커지면 과제별 컨트롤러를 나눌 여지가 있다.

## v55 분리창과 종합 모의고사

[새 창 검증·문제 이동·45개 단독풀이·18문항 전체풀이](emulator-detached-verification-2026-12-18.md). `question-sheet.html`는 별도 정적 페이지이며 메모리 메시지만 받는다. `FullPracticalMock`은 기존 EmulatorPage를 allowFullMock:false인 독립 자식으로 생성해 중첩 모의고사 재귀 생성을 막는다. 공개 openTask/inspect/questionInfo만 사용하고 도메인 상태를 직접 수정하지 않는다. 질문 DOM을 유지해 이동 중 폼 상태를 보존한다. 시간/전체 제출은 종합 모듈 소유다.
