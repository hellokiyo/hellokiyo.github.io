// Build deterministic practice sets from our concept cards and independent calculations.
// Years organize study sets only. No imported papers, images or answer keys are read.
const fs = require("node:fs");
const path = require("node:path");
const dir = path.join(__dirname, "../assets/network/data");
global.window = global;
require(path.join(dir, "questions.js"));
const practice = require(path.join(dir, "exam-practice.js"));
const write = (name, text) => fs.writeFileSync(path.join(dir, name + ".js"), text + "\n");
function drill(category, question, correct, distractors, explanation) {
  return {
    category,
    question,
    options: [correct, ...distractors].map(String),
    answer: 0,
    explanation,
  };
}
function calculation(exam, n) {
  const x = n + 3,
    t = n % 6,
    k = Math.floor(n / 6) + 2;
  const numeric = (category, prompt, result, why) =>
    drill(category, prompt, result, [result + 1, result - 1, result + 2], why);
  if (exam === "linux-master-2") {
    const mode = 256 + (n % 256);
    const bits = (value) =>
      [...value.toString(8)]
        .map((octal) => [..."rwx"].map((letter, i) => (octal & (4 >> i) ? letter : "-")).join(""))
        .join("");
    if (t === 0 || t === 1)
      return drill(
        "권한",
        "일반 파일의 권한이 " + bits(mode) + "일 때 chmod에 전달할 8진수는?",
        mode.toString(8),
        [1, 2, 3].map((d) => (mode ^ d).toString(8)),
        "소유자·그룹·기타 순서로 r=4, w=2, x=1을 더하면 " + mode.toString(8) + "입니다.",
      );
    if (t === 2)
      return numeric(
        "파일 시스템",
        k +
          " KiB 블록을 쓰는 볼륨에서 " +
          (k * x - 1) +
          " KiB를 저장할 때 필요한 데이터 블록 수는? 희소 파일과 압축은 제외합니다.",
        x,
        "파일 크기를 블록 크기로 나누고 나머지가 있으면 올립니다.",
      );
    if (t === 3)
      return numeric(
        "셸",
        "빈 파일에 매 작업마다 " +
          k +
          "줄씩 덧붙입니다. " +
          x +
          "회 뒤 wc -l의 결과는? 각 줄은 개행으로 끝납니다.",
        k * x,
        "덧붙이기는 기존 내용을 유지하므로 반복 수와 줄 수를 곱합니다.",
      );
    if (t === 4)
      return numeric(
        "프로세스",
        "부모 하나가 자식 " +
          k +
          "개를 만들고 각 자식은 " +
          x +
          "개의 자식을 만듭니다. 모두 살아 있을 때 이 트리의 프로세스 수는?",
        1 + k + k * x,
        "부모 하나, 직계 자식, 손자 프로세스를 모두 합합니다.",
      );
    return numeric(
      "셸",
      x +
        "줄 로그에서 head -n " +
        (k + 3) +
        " | tail -n 4 로 출력한 첫 줄의 원래 번호는? 첫 줄은 1번입니다.",
      k,
      "앞에서 지정한 줄 수까지 남긴 후 마지막 네 줄의 시작 번호를 구합니다.",
    );
  }
  if (exam === "information-processing-engineer") {
    const exercises = [
      [
        "SQL",
        k + "행과 " + x + "행의 테이블을 조건 없이 CROSS JOIN한 결과 행 수는?",
        k * x,
        "두 테이블의 모든 행 쌍을 만듭니다.",
      ],
      [
        "배열",
        "0부터 시작하는 " + k + "열 배열을 행 우선으로 펼칩니다. [" + x + "][1]의 1차원 인덱스는?",
        x * k + 1,
        "앞선 행 수에 열 수를 곱한 뒤 열 인덱스를 더합니다.",
      ],
      [
        "자료구조",
        "정점이 " + x + "개인 트리의 간선 수는?",
        x - 1,
        "연결된 비순환 무방향 그래프에는 정점 수보다 하나 적은 간선이 있습니다.",
      ],
      [
        "테스트",
        "연결 성분 하나인 제어 흐름 그래프의 노드가 " +
          x +
          "개, 간선이 " +
          (x + k) +
          "개입니다. 순환 복잡도는?",
        k + 2,
        "간선 수에서 노드 수를 빼고 2를 더합니다.",
      ],
      [
        "자료구조",
        "빈 큐에 " + x + "개를 넣고 " + k + "개를 꺼낸 뒤 하나 더 넣었습니다. 남은 원소 수는?",
        x - k + 1,
        "삽입 수에서 제거 수를 뺍니다.",
      ],
      [
        "프로그래밍",
        "Python에서 len(range(0, " + x * k + ", " + k + "))의 값은?",
        x,
        "끝값은 포함하지 않고 0부터 간격만큼 증가합니다.",
      ],
    ];
    return numeric(...exercises[t]);
  }
  if (exam === "pc") {
    const exercises = [
      [
        "저장장치",
        x + " GiB 디스크 두 개를 RAID 1로 묶은 가용 GiB는? 메타데이터는 제외합니다.",
        x,
        "미러링은 두 장치에 동일한 데이터를 저장합니다.",
      ],
      [
        "메모리",
        k + " GiB 모듈 4개에서 하나를 분리했습니다. 남은 용량은 몇 MiB인가요?",
        k * 3072,
        "남은 세 모듈의 GiB 합계에 1024를 곱합니다.",
      ],
      [
        "전원",
        "12 V 회로에 " + k + " A가 흐릅니다. 직류 소비 전력은 몇 W인가요?",
        12 * k,
        "직류 전력은 전압과 전류의 곱입니다.",
      ],
      [
        "저장장치",
        x + " MiB 파일을 4 KiB 단위로 할당할 때 필요한 클러스터 수는?",
        x * 256,
        "MiB를 KiB로 환산한 뒤 4로 나눕니다.",
      ],
      [
        "화면",
        "가로 " +
          x * 8 +
          "픽셀, 세로 480픽셀인 24비트 영상 한 장의 비압축 크기는 몇 바이트인가요? 패딩은 없습니다.",
        x * 8 * 480 * 3,
        "픽셀 수에 픽셀당 3바이트를 곱합니다.",
      ],
      [
        "전송",
        x + " MB 파일을 8 Mbps로 복사하는 이상적인 시간은 몇 초인가요? 십진 단위입니다.",
        x,
        "8비트가 1바이트이므로 초당 1 MB입니다.",
      ],
    ];
    return numeric(...exercises[t]);
  }
  const size = [16, 32, 64, 128][n % 4],
    base = 256 - size;
  const addr = (last) => "10." + Math.floor(n / 200) + "." + (n % 200) + "." + last;
  const prefix = 32 - Math.log2(size);
  if (t === 0 || t === 1)
    return drill(
      "서브넷",
      addr(base + 5) + "/" + prefix + "가 속한 구간의 마지막 사용 가능 호스트는?",
      addr(254),
      [addr(255), addr(base), addr(base + 1)],
      "구간은 " +
        addr(base) +
        "부터 " +
        addr(255) +
        "까지입니다. 브로드캐스트 바로 앞이 마지막 호스트입니다.",
    );
  if (t === 2 || t === 3)
    return drill(
      "서브넷",
      addr(base + 7) + "/" + prefix + "의 네트워크 주소는?",
      addr(base),
      [addr(base + 1), addr(254), addr(255)],
      "블록 크기가 " + size + "이므로 마지막 옥텟을 해당 크기의 배수로 내립니다.",
    );
  if (t === 4)
    return numeric(
      "전송",
      x +
        " MB 자료를 40 Mbps 회선으로 보내는 데 필요한 시간은 몇 ms인가요? 십진 단위이며 지연과 헤더는 무시합니다.",
      x * 200,
      "MB에 8을 곱해 Mb로 바꾸고 속도로 나눈 뒤 1000을 곱합니다.",
    );
  return numeric(
    "스위칭",
    "스위치 " +
      k +
      "대에 각각 단말 " +
      x +
      "대가 한 포트씩 연결됩니다. 단말 전용으로 사용한 포트 수는?",
    k * x,
    "장비별 단말 포트 수를 모두 합하고 업링크는 제외합니다.",
  );
}
function rounds(exam, name, counts, length) {
  const pool = exam === "network" ? STUDY_QUESTIONS : practice.get({ id: exam, name }).questions;
  let serial = 0;
  return counts.flatMap((count, offset) =>
    Array.from({ length: count }, (_, i) => {
      const year = 2026 - offset,
        round = count - i,
        id = "own-" + exam + "-" + year + "-" + String(round).padStart(2, "0");
      const seed = serial++;
      const questions = Array.from({ length }, (_, index) => {
        const number = index + 1;
        const source =
          index % 2 === 0 && index / 2 < pool.length
            ? pool[(index / 2 + seed * 7) % pool.length]
            : calculation(
                exam,
                seed * length + (index % 2 ? Math.floor(index / 2) : length / 2 + index / 2),
              );
        const options = [...source.options],
          answer = (index * 3 + seed + Math.floor(index / 4)) % 4;
        [options[answer], options[source.answer]] = [options[source.answer], options[answer]];
        return {
          ...source,
          id: id + "-" + number,
          paperId: id,
          number,
          options,
          answer,
          images: [],
          sourceKind: "self-authored",
          explanationStatus: "explained",
        };
      });
      return {
        id,
        examId: exam,
        title: name + " · 자체 연습 " + year + "-" + round,
        date: year + "-" + String(round * 3).padStart(2, "0") + "-01",
        year,
        round,
        standardLabel: "자체 제작",
        previousStandard: year < 2025 || (year === 2025 && round < 3),
        answerStatus: "자체 해설",
        expectedCount: length,
        pendingNumbers: [],
        questions,
      };
    }),
  );
}
const [latest, ...past] = rounds("network", "네트워크관리사 2급", [4, 4, 3, 3, 3], 50);
const banks = {
  pc: rounds("pc", "PC정비사 2급", [3, 4, 4, 3], 50),
  "linux-master-2": rounds("linux-master-2", "리눅스마스터 2급", [2, 2, 2, 2, 1], 80),
  "information-processing-engineer": rounds(
    "information-processing-engineer",
    "정보처리기사",
    [2, 3, 2],
    100,
  ),
};
const banner = "// Generated by scripts/build-original-rounds.cjs\n";
write("latest-paper", banner + "window.LATEST_PAPER = " + JSON.stringify(latest) + ";");
write(
  "past-papers",
  banner + "window.PAST_PAPERS = " + JSON.stringify(past) + ";\nwindow.PENDING_PAPERS = [];",
);
write(
  "exam-papers",
  banner +
    "(function(root){const banks=" +
    JSON.stringify(banks) +
    ';const api={get:(id)=>banks[id]||[]};root.ExamPapers=api;if(typeof module!=="undefined")module.exports=api;})(typeof window!=="undefined"?window:globalThis);',
);
