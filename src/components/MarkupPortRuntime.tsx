"use client";

import { useEffect, useLayoutEffect } from "react";
import type { ExternalScript } from "@/lib/routes";

let injected = false;

export function MarkupPortRuntime({
  externalScripts = [],
  inlineScripts = [],
  preInline = [],
  prePaint = "",
  inlineScriptTarget,
}: {
  externalScripts?: ExternalScript[];
  inlineScripts?: string[];
  preInline?: string[];
  prePaint?: string;
  inlineScriptTarget?: string;
}) {
  const scriptHost = () =>
    (inlineScriptTarget ? document.querySelector(inlineScriptTarget) : null) ?? document.body;

  useLayoutEffect(() => {
    try {
      document.querySelectorAll("template[shadowrootmode]").forEach((node) => {
        const tpl = node as HTMLTemplateElement;
        const host = tpl.parentElement;
        if (!host) return;
        if (host.shadowRoot) { tpl.remove(); return; }
        const mode = (tpl.getAttribute("shadowrootmode") as "open" | "closed") || "open";
        try {
          host.attachShadow({
            mode,
            delegatesFocus: tpl.hasAttribute("shadowrootdelegatesfocus"),
            clonable: tpl.hasAttribute("shadowrootclonable"),
          }).appendChild(tpl.content);
          tpl.remove();
        } catch { /* host type can't carry a shadow root */ }
      });
    } catch (e) {
      console.warn("[MarkupPortRuntime] shadow-DOM hydration error", e);
    }
  }, []);

  useLayoutEffect(() => {
    if (!prePaint || !prePaint.trim()) return;
    let s: HTMLScriptElement | null = null;
    try {
      s = document.createElement("script");
      s.textContent = prePaint;
      document.head.appendChild(s);
    } catch (e) {
      console.warn("[MarkupPortRuntime] prePaint error", e);
    }
    return () => { s?.remove(); };
  }, [prePaint]);

  useEffect(() => {
    if (injected) return;
    injected = true;

    for (const code of preInline) {
      if (!code || !code.trim()) continue;
      try {
        const s = document.createElement("script");
        s.textContent = code;
        document.head.appendChild(s);
      } catch (e) {
        console.warn("[MarkupPortRuntime] preInline error", e);
      }
    }

    const fireReady = () => {
      try {
        document.dispatchEvent(new Event("DOMContentLoaded", { bubbles: true, cancelable: false }));
      } catch { /* noop */ }
      try { window.dispatchEvent(new Event("load")); } catch { /* noop */ }
    };

    const runInlineScripts = () => {
      for (const code of inlineScripts) {
        if (!code || !code.trim()) continue;
        try {
          const s = document.createElement("script");
          s.textContent = code;
          scriptHost().appendChild(s);
        } catch (e) {
          console.warn("[MarkupPortRuntime] inline script error", e);
        }
      }
    };

    const applyAttrs = (el: HTMLScriptElement, attrs: string) => {
      const re = /([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(attrs))) {
        if (!m[0]) { re.lastIndex++; continue; }
        const name = m[1].toLowerCase();
        if (name === "src" || name === "async") continue;
        try { el.setAttribute(m[1], m[2] ?? m[3] ?? ""); } catch { /* invalid attr */ }
      }
    };

    let i = 0;
    const injectNext = () => {
      if (i >= externalScripts.length) {
        runInlineScripts();
        fireReady();
        return;
      }
      const def = externalScripts[i++];
      const s = document.createElement("script");
      applyAttrs(s, def.attrs || "");
      s.async = false;
      s.addEventListener("load", injectNext);
      s.addEventListener("error", () => {
        console.warn("[MarkupPortRuntime] failed to load", def.src);
        injectNext();
      });
      s.src = def.src;
      scriptHost().appendChild(s);
    };

    injectNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
