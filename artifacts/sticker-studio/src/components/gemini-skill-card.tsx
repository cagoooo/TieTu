import { useRef, useState } from "react";
import { Check, Copy, ExternalLink, ImageUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  GEMINI_SKILL_FALLBACK_RELATIVE_PATH,
  GEMINI_SKILL_NAME,
  GEMINI_SKILL_TOAST,
  safeGeminiSkillUrl,
} from "@/lib/gemini-skill";

/** 僅供頁底折疊手動備案預覽／複製使用，不作主流程下載 */
const SKILL_RAW_URL = `${import.meta.env.BASE_URL}${GEMINI_SKILL_FALLBACK_RELATIVE_PATH}`;
const MAX_SHEET_BYTES = 20 * 1024 * 1024;
const SKILL_SHARE_URL = safeGeminiSkillUrl();

interface GeminiSkillCardProps {
  /** 使用者上傳 Gemini 畫好的貼圖表（data URL），交給結果頁切圖 */
  onSheetUploaded: (dataUrl: string) => void;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 退回傳統複製方式
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * 「用自己的 Gemini 免費畫貼圖」：
 * 一鍵點分享超連結加入成自己的 Gemini 技能（免下載免上傳）→
 * 開新對話貼大頭照呼叫技能產 24 格貼圖表 → 上傳回本站自動切 24 張、去背、打包 LINE 格式。
 */
export function GeminiSkillCard({ onSheetUploaded }: GeminiSkillCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [actionHint, setActionHint] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "請選擇圖片檔", description: "支援 PNG、JPG、WEBP。", variant: "destructive" });
      return;
    }
    if (file.size > MAX_SHEET_BYTES) {
      toast({ title: "圖片太大了", description: "請用 20MB 以內的圖片。", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onSheetUploaded(String(reader.result));
    reader.onerror = () =>
      toast({ title: "讀取圖片失敗", description: "請換一張圖片再試一次。", variant: "destructive" });
    reader.readAsDataURL(file);
  };

  /** 主按鈕使用原生 <a target="_blank"> 直跳（絕不被瀏覽器封鎖彈窗），點擊時僅顯示非阻斷提示 */
  const handleOpenSkillClick = () => {
    setActionHint(
      "已開啟 Gemini 技能分享頁：請確認右上角 Google 帳號，按「加入／複製到我的技能」，再開新對話貼大頭照呼叫技能！",
    );
    toast({
      title: GEMINI_SKILL_TOAST.opened.title,
      description: GEMINI_SKILL_TOAST.opened.description,
      duration: 8000,
    });
  };

  const handleCopyShareLink = async () => {
    const ok = await copyTextToClipboard(SKILL_SHARE_URL);
    if (!ok) {
      toast({
        title: GEMINI_SKILL_TOAST.copyFailed.title,
        description: GEMINI_SKILL_TOAST.copyFailed.description,
        variant: "destructive",
      });
      return;
    }
    setCopiedLink(true);
    setActionHint("已複製分享連結！可貼到你常用的個人／學校 Google 帳號分頁開啟，或直接轉傳給同事好友。");
    toast({
      title: GEMINI_SKILL_TOAST.copied.title,
      description: GEMINI_SKILL_TOAST.copied.description,
      duration: 6000,
    });
    window.setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyFallbackPrompt = async () => {
    try {
      const res = await fetch(SKILL_RAW_URL, { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const content = await res.text();
      const ok = await copyTextToClipboard(content);
      if (!ok) throw new Error("clipboard denied");
      setCopiedPrompt(true);
      toast({
        title: GEMINI_SKILL_TOAST.promptCopied.title,
        description: GEMINI_SKILL_TOAST.promptCopied.description,
        duration: 5000,
      });
      window.setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      toast({
        title: GEMINI_SKILL_TOAST.promptCopyFailed.title,
        description: GEMINI_SKILL_TOAST.promptCopyFailed.description,
        variant: "destructive",
      });
    }
  };

  return (
    <section
      data-testid="gemini-skill-card"
      className="mb-5 rounded-[18px] border-[3px] border-ink bg-white px-4 py-4 text-ink sm:px-6 sm:py-5"
      style={{ boxShadow: "0 5px 0 #221B1C" }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-[19px] font-bold sm:text-[22px]">
          🆓 用自己的 Gemini 免費畫貼圖
        </h2>
        <span className="whitespace-nowrap rounded-full border-2 border-ink bg-[#FFE3EF] px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
          ⚡ 10 秒加入・免下載免上傳
        </span>
      </div>
      <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-[#5a4d4f] sm:text-[14px]">
        點分享連結直接加入成你自己的 Gemini 技能（手機、平板、電腦皆通），貼大頭照畫出 24 格貼圖表後，回本站一鍵切割去背打包 LINE 格式！
      </p>

      {/* 主行動列：原生超連結直跳 + 複製分享連結 */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <a
          href={SKILL_SHARE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleOpenSkillClick}
          data-testid="open-gemini-skill-share"
          className="font-display inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border-[2.5px] border-ink bg-coral px-5 py-2.5 text-[15px] font-bold text-white transition hover:brightness-105 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 sm:text-[16px]"
          style={{ boxShadow: "0 4px 0 #221B1C" }}
        >
          <span aria-hidden="true">🚀</span>
          <span>一鍵加入 Gemini 技能</span>
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={() => void handleCopyShareLink()}
          data-testid="copy-gemini-skill-link"
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[2.5px] border-ink bg-[#FFF4D6] px-4 py-2.5 text-[14px] font-bold text-ink transition hover:bg-[#ffebb3] active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2"
          style={{ boxShadow: "0 4px 0 #221B1C" }}
        >
          <span>{copiedLink ? "✅ 已複製連結" : "📋 複製分享連結"}</span>
        </button>
      </div>

      {actionHint && (
        <div
          role="status"
          data-testid="skill-action-feedback"
          className="mt-3 rounded-[12px] border-2 border-ink/20 bg-[#DDF4EF] px-3.5 py-2.5 text-[13px] font-semibold leading-relaxed text-ink"
        >
          💡 {actionHint}
        </div>
      )}

      {/* 精簡 3 步驟 */}
      <ol className="mt-4 grid gap-3 text-[13.5px] leading-relaxed md:grid-cols-3">
        <li className="rounded-[14px] border-2 border-ink/10 bg-[#FFF4D6] px-3.5 py-3">
          <div className="font-extrabold text-ink">① 點分享連結確認帳號</div>
          <p className="mt-1 text-[#4f4345]">
            點上方「一鍵加入 Gemini 技能」自動跳轉，確認右上角是你常用的 Google 帳號（想切換帳號或轉傳同事，可先按「複製分享連結」再貼到對應分頁）。
          </p>
        </li>
        <li className="rounded-[14px] border-2 border-ink/10 bg-[#FFF4D6] px-3.5 py-3">
          <div className="font-extrabold text-ink">② 一鍵加入自己的技能</div>
          <p className="mt-1 text-[#4f4345]">
            在 Gemini 頁面按下「加入／複製到我的技能」即完成安裝，免下載檔案、免手動上傳，電腦、平板與手機皆可操作。
          </p>
        </li>
        <li className="rounded-[14px] border-2 border-ink/10 bg-[#FFF4D6] px-3.5 py-3">
          <div className="font-extrabold text-ink">③ 產 24 格圖再回來切</div>
          <p className="mt-1 text-[#4f4345]">
            開新對話貼上一張臉部清楚的大頭照，打 <code className="rounded bg-white/80 px-1 font-mono text-[12px]">@</code> 呼叫技能說「幫我做 LINE 貼圖」；下載整張圖後按下方按鈕一鍵切 24 張、去背打包。
          </p>
        </li>
      </ol>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        data-testid="upload-sheet-input"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        data-testid="upload-sheet-button"
        className="font-display mt-4 flex w-full items-center justify-center gap-2 rounded-[16px] border-[3px] border-ink bg-[#7BC8A4] py-3 text-[17px] font-bold text-ink transition hover:brightness-105 active:translate-y-[2px] sm:text-[20px]"
        style={{ boxShadow: "0 5px 0 #221B1C" }}
      >
        <ImageUp className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span>上傳 Gemini 畫好的貼圖表</span>
      </button>
      <p className="mt-2 text-center text-[12px] text-[#7c7173]">
        這一步在你的瀏覽器裡完成，不用登入、不扣次數、不用 AI。
      </p>

      {/* 折疊進階備案：僅供學校網域封鎖外部共用時使用 */}
      <details
        data-testid="manual-skill-fallback"
        className="mt-3 rounded-[14px] border-2 border-dashed border-ink/25 bg-[#FFFDF8] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#5a4d4f]"
      >
        <summary className="cursor-pointer select-none font-bold text-ink">
          🔧 學校帳號無法開啟外部共用？點此看手動備案與更新方式
        </summary>
        <div className="mt-2.5 space-y-2 border-t border-ink/10 pt-2.5">
          <p>
            <b>常見排除：</b>部分學校教育帳號會限制外部 Gemini 技能共用，建議先點上方「複製分享連結」，改貼到個人 Gmail 分頁即可 10 秒加入。
          </p>
          <p>
            <b>手動建立備案：</b>若網路環境仍無法開啟共用頁，可複製下方完整技能提示詞（技能名稱：<code className="rounded bg-[#FFF4D6] px-1 font-mono text-[11.5px]">{GEMINI_SKILL_NAME}</code>），再到自己的 Gemini 技能手動貼上建立。
          </p>
          <div className="flex flex-wrap gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => void handleCopyFallbackPrompt()}
              data-testid="copy-manual-skill-prompt"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-ink bg-white px-3 py-1 text-[12px] font-bold text-ink hover:bg-[#FFF4D6]"
            >
              {copiedPrompt ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2e7d32]" aria-hidden="true" />
                  <span>已複製提示詞</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>複製完整技能提示詞</span>
                </>
              )}
            </button>
            <a
              href={SKILL_RAW_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="view-manual-skill-prompt"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-ink/40 bg-white px-3 py-1 text-[12px] font-bold text-ink/80 hover:border-ink hover:text-ink"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>在新分頁檢視提示詞</span>
            </a>
          </div>
          <p className="text-[12px] text-[#7c7173]">
            <b>技能更新方式：</b>若日後技能有新版調整，只要在 Gemini 技能列表刪除舊版，再重新點擊上方分享連結加入即可。
          </p>
        </div>
      </details>
    </section>
  );
}
