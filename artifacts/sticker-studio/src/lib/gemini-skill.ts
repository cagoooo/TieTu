/**
 * Google Gemini 技能（SKILLS）一鍵分享超連結單一來源模組。
 *
 * 設計規範（見 gemini-skill-share-link-ux）：
 * - 純資料與純函式模組，不依賴 React Hook，前後端與回歸測試可安全共用。
 * - 主流程全面改採官方分享超連結，一鍵跳轉加入成自己的技能（免下載檔案、免手動上傳）。
 */

export const GEMINI_SKILL_SHARE_URL =
  "https://gemini.google.com/customize/skills/d/1efhQCd4mo61olZifZQ-u3CBRZelpkeqX?usp=sharing";

export const GEMINI_SKILL_ALLOWED_PREFIX =
  "https://gemini.google.com/customize/skills/";

export const GEMINI_SKILL_NAME = "line-sticker-24-grid";

/** 僅供折疊進階備案預覽／複製提示詞使用（絕不掛 download 屬性當主流程） */
export const GEMINI_SKILL_FALLBACK_RELATIVE_PATH =
  "skills/line-sticker-24-grid/SKILL.md";

/** 白名單驗證：只允許官方 Gemini 技能網址，避免外部網址誤植或注入 */
export function safeGeminiSkillUrl(url?: string | null): string {
  const candidate = (url ?? "").trim();
  if (candidate.startsWith(GEMINI_SKILL_ALLOWED_PREFIX)) {
    return candidate;
  }
  return GEMINI_SKILL_SHARE_URL;
}

export const GEMINI_SKILL_TOAST = {
  opened: {
    title: "已開啟 Gemini 技能分享頁",
    description:
      "確認右上角是你常用的 Google 帳號後，按「加入／複製到我的技能」，再開新對話貼大頭照呼叫技能即可！",
  },
  copied: {
    title: "已複製 Gemini 技能分享連結",
    description:
      "可貼到個人或學校 Google 帳號的瀏覽器分頁開啟，也能直接轉傳到老師群組或好友！",
  },
  copyFailed: {
    title: "複製失敗",
    description: "瀏覽器未授權剪貼簿權限，請長按或右鍵複製「一鍵加入 Gemini 技能」連結。",
  },
  promptCopied: {
    title: "已複製手動備案提示詞",
    description: "請貼到 Gemini 技能頁手動建立技能。",
  },
  promptCopyFailed: {
    title: "讀取備案提示詞失敗",
    description: "請改點「在新分頁預覽完整提示詞」手動全選複製。",
  },
} as const;
