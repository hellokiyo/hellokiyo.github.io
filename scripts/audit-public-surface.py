"""Read-only local inventory. No network, Git, mutation, or secret values in output.

Pattern matches are review candidates, not proof of compromise or absence of secrets.
Question-bank checks assess structure/provenance fields, not official answer correctness.
"""
from pathlib import Path
import argparse
import collections
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parent.parent
SKIP = {".git", ".codex", ".agents", "node_modules", "skill-validation-deps", "__pycache__"}
TEXT = {".js", ".cjs", ".html", ".css", ".json", ".md", ".txt", ".py", ".yml", ".yaml", ".ps1", ".bat", ".pem", ".key"}
SECRET_PATTERNS = {
    "private-key-header": r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
    "github-token-format": r"\bgh[pousr]_[A-Za-z0-9]{30,}\b",
    "openai-token-format": r"\bsk-(?:proj-)?[A-Za-z0-9_-]{35,}\b",
    "aws-access-id-format": r"\bAKIA[0-9A-Z]{16}\b",
    "google-key-format": r"\bAIza[0-9A-Za-z_-]{30,}\b",
}


def audit():
    files = [p for p in ROOT.rglob("*") if p.is_file() and not any(part in SKIP for part in p.relative_to(ROOT).parts)]
    result = {"scope": "local workspace only; not deployed headers, Git history, malware scan or legal clearance", "files": len(files), "secretCandidates": [], "credentialFilenameCandidates": [], "runtimeNetworkSites": [], "dynamicExecutionCandidates": [], "externalEntryScripts": [], "questionBanks": {}, "folderExposureCandidates": {}, "binaryExecutables": []}
    texts = {}
    for path in files:
        relative = path.relative_to(ROOT).as_posix()
        if path.suffix.lower() in {".exe", ".dll", ".msi"}:
            result["binaryExecutables"].append(relative)
        credential_name = path.name.startswith(".env") or path.name in {".npmrc", ".pypirc", "id_rsa", "credentials.json"} or path.suffix.lower() in {".pem", ".key"}
        if credential_name:
            result["credentialFilenameCandidates"].append(relative)
        if (path.suffix.lower() not in TEXT and not credential_name) or path.stat().st_size > 20 * 1024 * 1024:
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        texts[relative] = text
        if relative.startswith("scripts/audit-public-surface.py"):
            continue
        for name, pattern in SECRET_PATTERNS.items():
            for match in re.finditer(pattern, text):
                result["secretCandidates"].append({"file": relative, "line": text.count("\n", 0, match.start()) + 1, "kind": name})
        runtime = relative == "assets/network/app.js" or any(relative.startswith("assets/network/" + name + "/") for name in ["pages", "ui", "domain", "platform"])
        if runtime:
            for line_number, line in enumerate(text.splitlines(), 1):
                if re.search(r"\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon)", line):
                    result["runtimeNetworkSites"].append({"file": relative, "line": line_number, "code": line.strip()[:240]})
                if re.search(r"\beval\s*\(|\bnew\s+Function\s*\(", line):
                    result["dynamicExecutionCandidates"].append({"file": relative, "line": line_number})
    for entry in ["index.html", "assets/network/ui/question-sheet.html"]:
        text = texts.get(entry, "")
        for url in re.findall(r'<script[^>]+src="(https?://[^"]+)"', text):
            result["externalEntryScripts"].append({"entry": entry, "url": url})
    source = texts.get("assets/network/data/exam-papers.js", "")
    if "const banks=" in source:
        banks = json.JSONDecoder().raw_decode(source.split("const banks=", 1)[1])[0]
        latest = json.JSONDecoder().raw_decode(texts["assets/network/data/latest-paper.js"].split("window.LATEST_PAPER =", 1)[1].lstrip())[0]
        past = json.JSONDecoder().raw_decode(texts["assets/network/data/past-papers.js"].split("window.PAST_PAPERS =", 1)[1].lstrip())[0]
        banks["network"] = [latest, *past]
        for exam, papers in banks.items():
            questions = [q for paper in papers for q in paper.get("questions", [])]
            ids = [q.get("id") for q in questions]
            normalized = [re.sub(r"\s+", " ", str(q.get("question", ""))).strip() + json.dumps(q.get("options", []), ensure_ascii=True) for q in questions]
            result["questionBanks"][exam] = {
                "papers": len(papers), "questions": len(questions),
                "duplicateIds": len(ids) - len(set(ids)),
                "repeatedQuestionTextAndOptions": sum(n - 1 for n in collections.Counter(normalized).values() if n > 1),
                "invalidAnswerIndices": sum(not isinstance(q.get("answer"), int) or isinstance(q.get("answer"), bool) or not 0 <= q["answer"] < len(q.get("options", [])) for q in questions),
                "emptyQuestions": sum(not str(q.get("question", "")).strip() for q in questions),
                "missingImages": sum(not (ROOT / image).is_file() for q in questions for image in q.get("images", [])),
                "answerOnly": sum(q.get("explanationStatus") == "answer-only" for q in questions),
                "explicitLicenseFields": sum(bool(q.get("license") or q.get("licenseUrl")) for q in questions),
                "authorMentionInExplanation": sum(bool(re.search(r"해설작성자|해설 작성자|작성자", str(q.get("explanation", "")))) for q in questions),
                "replacementCharacters": sum(str(q.get("question", "")).count("\ufffd") + str(q.get("options", [])).count("\ufffd") for q in questions),
            }
    for folder in ["docs/development", "docs/test", "work", "audits", "materials", "assets/network/papers"]:
        group = [p for p in files if p.relative_to(ROOT).as_posix().startswith(folder + "/")]
        result["folderExposureCandidates"][folder] = {"files": len(group), "bytes": sum(p.stat().st_size for p in group)}
    result["entryHashes"] = {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in ["index.html", "sw.js"]}
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    output = (ROOT / args.output).resolve()
    if not output.is_relative_to(ROOT / "audits"):
        raise SystemExit("Output must stay in the workspace audits directory")
    result = audit()
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({key: result[key] for key in ["files", "secretCandidates", "runtimeNetworkSites", "dynamicExecutionCandidates", "externalEntryScripts", "questionBanks", "binaryExecutables"]}, ensure_ascii=True, indent=2))
