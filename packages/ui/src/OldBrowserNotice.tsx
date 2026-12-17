"use client";

// Plain ES5 on purpose: it has to run (and show something) in the very browsers that can't render our CSS.
// Colors are literal and styles inline because the stylesheet itself may be ignored there.
// Tailwind v4 needs roughly Chrome 111 / Safari 16.4 / Firefox 128, so color-mix() and @layer are the probes.
const ID = "old-browser-notice";
const SCRIPT = `(function(){try{
var ok=typeof CSS!=="undefined"&&CSS.supports&&CSS.supports("color","color-mix(in srgb,red,blue)")&&typeof CSSLayerBlockRule!=="undefined";
var bar=document.getElementById("${ID}");
if(ok||!bar)return;
bar.style.display="flex";
var btn=bar.getElementsByTagName("button")[0];
if(btn)btn.addEventListener("click",function(){bar.style.display="none"});
}catch(e){}})()`;

/**
 * Warns visitors on browsers too old for the app's CSS. Render it as the first child of <body>.
 * The bar is rendered by React but hidden; the script only reveals it, so React never sees a node it didn't create.
 */
export function OldBrowserNotice() {
  return (
    <>
      <div
        id={ID}
        role="status"
        suppressHydrationWarning
        style={{
          display: "none",
          alignItems: "center",
          justifyContent: "space-between",
          background: "#ffd23f",
          color: "#1b1736",
          borderBottom: "2px solid #1b1736",
          padding: "8px 8px 8px 16px",
          font: "600 14px/1.4 system-ui, sans-serif",
          position: "relative",
          zIndex: 2147483647,
        }}
      >
        <span style={{ flex: 1, minWidth: 0 }}>
          Browser kamu sudah terlalu lama, jadi tampilan situs ini bisa berantakan. Coba buka pakai Chrome atau Safari versi terbaru ya.
        </span>
        <button
          type="button"
          aria-label="Tutup peringatan"
          style={{
            marginLeft: 8,
            minWidth: 44,
            minHeight: 44,
            background: "transparent",
            border: 0,
            color: "#1b1736",
            font: "700 24px/1 system-ui, sans-serif",
            cursor: "pointer",
          }}
        >
          ×
        </button>
      </div>
      {/* text/javascript on the server so it runs while the HTML parses; text/plain on the client so React doesn't
          warn about rendering a <script> (see Next's "Preventing flash before hydration" guide). */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: SCRIPT }}
      />
    </>
  );
}
