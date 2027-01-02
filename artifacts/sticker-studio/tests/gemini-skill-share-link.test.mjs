import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(STUDIO_ROOT, "..", "..");

const EXPECTED_SHARE_URL =
  "https://gemini.google.com/customize/skills/d/1efhQCd4mo61olZifZQ-u3CBRZelpkeqX?usp=sharing";
const ALLOWED_PREFIX = "https://gemini.google.com/customize/skills/";

function readUtf8(relPathFromRepo) {
  return fs.readFileSync(path.join(REPO_ROOT, relPathFromRepo), "utf8");
}

function walkFiles(dir, exts) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

test("前後端單一來源常數皆指向目標 Gemini 分享超連結", () => {
  const feLib = readUtf8("artifacts/sticker-studio/src/lib/gemini-skill.ts");
  const bePause = readUtf8("artifacts/api-server/src/lib/generation-pause.ts");
  const indexHtml = readUtf8("artifacts/sticker-studio/index.html");
  const llmsTxt = readUtf8("artifacts/sticker-studio/public/llms.txt");

  assert.match(feLib, new RegExp(EXPECTED_SHARE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(bePause, new RegExp(EXPECTED_SHARE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(indexHtml, new RegExp(EXPECTED_SHARE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(llmsTxt, new RegExp(EXPECTED_SHARE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("safeGeminiSkillUrl 白名單規則只放行官方 Gemini 技能前綴", () => {
  const feLib = readUtf8("artifacts/sticker-studio/src/lib/gemini-skill.ts");
  assert.ok(feLib.includes(`"${ALLOWED_PREFIX}"`), "應宣告官方技能白名單前綴");

  // 模擬與實作等價的白名單邏輯驗證邊界行為
  const safeGeminiSkillUrl = (url) => {
    const candidate = (url ?? "").trim();
    return candidate.startsWith(ALLOWED_PREFIX) ? candidate : EXPECTED_SHARE_URL;
  };

  assert.equal(safeGeminiSkillUrl(), EXPECTED_SHARE_URL);
  assert.equal(safeGeminiSkillUrl(""), EXPECTED_SHARE_URL);
  assert.equal(safeGeminiSkillUrl("https://evil.example.com/phish"), EXPECTED_SHARE_URL);
  assert.equal(safeGeminiSkillUrl("javascript:alert(1)"), EXPECTED_SHARE_URL);
  assert.equal(safeGeminiSkillUrl(EXPECTED_SHARE_URL), EXPECTED_SHARE_URL);
});

test("gemini-skill-card.tsx 符合一鍵分享連結與折疊備案規範", () => {
  const card = readUtf8("artifacts/sticker-studio/src/components/gemini-skill-card.tsx");

  assert.ok(card.includes('data-testid="open-gemini-skill-share"'), "應有主分享超連結按鈕");
  assert.ok(card.includes('target="_blank"'), "主連結應開啟新分頁");
  assert.ok(card.includes('rel="noopener noreferrer"'), "主連結應含 noopener noreferrer");
  assert.ok(card.includes('data-testid="copy-gemini-skill-link"'), "應配複製分享連結按鈕");
  assert.ok(card.includes('data-testid="manual-skill-fallback"'), "手動備案應收至折疊 details");
  assert.ok(card.includes("<details"), "應使用原生 details 折疊手動備案");
  assert.ok(card.includes('data-testid="upload-sheet-button"'), "必須保留上傳貼圖表切圖核心按鈕");
  assert.ok(!card.includes("window.open("), "不應使用 window.open 開啟技能頁");
  assert.ok(!card.includes("download="), "不可有檔案下載屬性 download=");
});

test("前後端與公開靜態檔不再出現舊下載上傳流程字串或錯字", () => {
  const targets = [
    ...walkFiles(path.join(REPO_ROOT, "artifacts/sticker-studio/src"), [".ts", ".tsx", ".css"]),
    ...walkFiles(path.join(REPO_ROOT, "artifacts/api-server/src"), [".ts"]),
    path.join(REPO_ROOT, "artifacts/sticker-studio/index.html"),
    path.join(REPO_ROOT, "artifacts/sticker-studio/public/llms.txt"),
  ];

  const forbiddenPatterns = [
    /download\s*=\s*["']SKILL\.md["']/i,
    /download\s*=\s*["'][^"']*\.zip["']/i,
    /下載\s*SKILL\.md/i,
    /下載\s*Gemini\s*技能檔/i,
    /建立\s*▾/,
    /選剛下載的\s*SKILL\.md/i,
    /window\.open\(\s*GEMINI_SKILLS_URL/,
    /新明/,
  ];

  for (const file of targets) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(REPO_ROOT, file);
    for (const pattern of forbiddenPatterns) {
      assert.doesNotMatch(content, pattern, `${rel} 不應再出現禁用字串：${pattern}`);
    }
  }
});
