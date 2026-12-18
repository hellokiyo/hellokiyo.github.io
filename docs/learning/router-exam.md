# v60 문제 구성과 장비 상태

[아키텍처](../architecture.md) · [개발 일지](../development/2026-12-19.md)

## 구현 선택

- data/mock-variants.js는 시험 시작 시 18개의 지문과 목표를 만든다. 기본과 5개 변형 모두 번호별 유형을 유지한다. 섞기는 각 번호에서 변형 1~5 중 하나를 추첨하므로 여러 시험에서 재출제할 수 있다. 장비 실습은 조건과 수치, 일부 지식 문제는 상황과 단서 배치를 바꾼다.
- pages/full-practical-mock.js는 순서형에서 라우터 콘솔 하나를 공유한다. 자유 모드는 문제별 독립 장비가 필요한 연습에 유지한다.
- pages/emulator-page.js는 선택 장비의 실행 설정, 저장 설정, 조회 이력, 키보드 기록을 분리한다. 조회 문제는 저장 확정 시점까지 수행한 조회만 인정한다. Tab은 domain/practical-lab.js의 현재 모드 도움말을 재사용한다. 연습 암호 명령은 방향키 기록에 넣지 않는다.
- 실습 과제는 ROUTER 2에 설정 후 복사하고, ROUTER 1로 이동해 다른 작업을 한 후 돌아오는 것이다. 이전 콘솔과 설정이 남고 두 장비가 서로 영향을 주지 않아야 한다. 저장을 취소한 경우 마지막 저장본만 채점한다.

## 참고 범위

- [국내 실습 및 합격 후기 모음](https://velog.io/tags/네트워크관리사-2급)과 [회차별 풀이 공개 설명](https://www.youtube.com/watch?v=a82OpKNZFxI)에서 연습 영역과 저장 절차를 확인했다. 개인 경험과 공개 요약이며 공식 출제 비율이나 채점 기준으로 사용하지 않았다.
- [Cisco IOS CLI 명령 참고서](https://www.cisco.com/c/en/us/td/docs/ios/oer/command/reference/oer_book.pdf#page=31)의 구성 저장과 [Microsoft Learn ipconfig](https://learn.microsoft.com/en-gb/windows-server/administration/windows-commands/ipconfig)의 옵션을 참고했다.
- 사용자 첨부 화면에서 문제와 장비의 분리, 비활성 장비, 제출 위치를 참고했다. 외부 문제지, 로고, 영상, 캡처는 추가하지 않았다. 실제 IOS 전체 명령이나 공식 시험 재현을 보장하지 않는다.
