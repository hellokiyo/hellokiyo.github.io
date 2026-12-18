# Windows 실습과 채점

[구조](../architecture.md) · [작업 기록](../development/2026-12-19.md)

모의고사에서 화면에 보이는 입력값과 확인을 마친 값은 다를 수 있다. pages/full-practical-mock.js가 각 실습 인스턴스를 유지하고 ui/emulator-policy.js 등에서 적용한 상태를 inspect로 읽는다. 단순 용어 문제라면 입력값 비교가 간단하지만 속성 창에서는 취소 동작까지 구분해야 한다.

8번에서 서비스를 중지하고 시작 유형을 바꾼 뒤 취소해 보자. 다시 열어 서비스 중지와 시작 유형 적용 여부를 따로 확인한다. 시작 유형까지 적용해야 정답이다.

## 한 줄 답안의 순서

mock-stations.js의 parseAnswer는 표기된 항목을 먼저 위치별로 정리한다. 칸별 입력이라면 필요 없는 처리지만 한 줄 답안에서는 순서와 항목명이 다를 수 있다. 9번에서 B와 A를 명시해 역순으로 작성하면 정상 처리되고 A를 두 번 쓰면 거절되는지 tests/test-full-practical-mock.cjs에서 확인한다.
