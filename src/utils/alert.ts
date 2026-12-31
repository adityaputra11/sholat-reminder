import * as crypto from "crypto";
import * as vscode from "vscode";
import { fetchRandomQuote } from "../api/quote.api";
import { getIsShowCityName, getSettings } from "../config/db";
import { PrayName } from "../constant/pray.constant";
import { QuoteSholat } from "../constant/quote.constant";
import { Schedule } from "../model/pray.model";
import { Quote } from "../model/quote.model";

export type AlertCloseAction = "done" | "snooze" | "close";

function randomQuote<T>(array: T[]): T {
  const randomIndex = Math.floor(Math.random() * array.length);
  return array[randomIndex];
}

async function randomQuoteFromApi(): Promise<Quote> {
  const quote = await fetchRandomQuote();
  if (!quote) {
    return randomQuote(QuoteSholat);
  }
  return quote;
}

export function formatCityLabel(lokasi?: string): string {
  if (!lokasi) {
    return "";
  }
  const cleaned = lokasi.trim().replace(/^KOTA\s+/i, "");
  return cleaned.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createNonce(): string {
  return crypto.randomBytes(16).toString("base64");
}

function renderMizanEditorialHtml(
  cspSource: string,
  nonce: string,
  sholatName: string,
  sholatTime: string,
  quote: Quote
): string {
  const safeName = escapeHtml(sholatName);
  const safeTime = escapeHtml(sholatTime);
  const safeQuote = escapeHtml(quote.content);
  const safeAuthor = escapeHtml(quote.author);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
  <title>Waktu Sholat ${safeName} — Mizan</title>
  <style nonce="${nonce}">
    :root {
      color-scheme: light dark;
      --paper: light-dark(#F7F5F0, #161513);
      --surface: light-dark(#EFECE5, #1F1D1A);
      --ink: light-dark(#1C1B18, #F2EFE9);
      --ink-secondary: light-dark(#4F4C46, #C4BFB4);
      --ink-muted: light-dark(#5F5B53, #A8A399);
      --olive: light-dark(#2D4739, #84B39A);
      --on-olive: light-dark(#F7F5F0, #161513);
      --clay: light-dark(#7A4D32, #D49A76);
      --hairline: light-dark(#C9C2B5, #3A3731);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      background-color: var(--paper);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 16px;
      line-height: 1.65;
    }

    .card {
      width: min(540px, 100%);
      border: 1px solid var(--hairline);
      background-color: var(--paper);
      padding: clamp(1.75rem, 4vw, 2.5rem);
      border-radius: 2px;
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      font-size: 0.78rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--clay);
      margin-bottom: 1.25rem;
    }

    h1 {
      font-family: Georgia, 'Times New Roman', serif;
      font-weight: 400;
      font-size: clamp(2rem, 4vw, 2.45rem);
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--ink);
      margin-bottom: 0.5rem;
    }

    .time-info {
      font-size: 0.96rem;
      color: var(--ink-secondary);
      margin-bottom: 1.75rem;
    }

    blockquote.quote-box {
      border-inline-start: 2px solid var(--olive);
      background-color: var(--surface);
      padding: 1.25rem 1.4rem;
      margin-bottom: 2rem;
    }

    .quote-text {
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 1.15rem;
      font-style: italic;
      color: var(--ink);
      line-height: 1.6;
      margin-bottom: 0.65rem;
    }

    .quote-author {
      font-size: 0.78rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ink-muted);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      align-items: center;
    }

    button {
      font: inherit;
      font-size: 0.88rem;
      font-weight: 500;
      min-height: 44px;
      padding: 0.6rem 1.2rem;
      border-radius: 2px;
      cursor: pointer;
      border: 1px solid var(--hairline);
      background: transparent;
      color: var(--ink);
    }

    button:focus-visible {
      outline: 2px solid var(--olive);
      outline-offset: 2px;
    }

    button:hover {
      background-color: var(--surface);
      border-color: var(--olive);
    }

    button.primary {
      background-color: var(--olive);
      border-color: var(--olive);
      color: var(--on-olive);
    }

    button.primary:hover {
      opacity: 0.92;
    }

    .footer-meta {
      margin-top: 1.75rem;
      padding-top: 1rem;
      border-top: 1px solid var(--hairline);
      font-size: 0.78rem;
      color: var(--ink-muted);
      display: flex;
      justify-content: space-between;
      gap: 1rem;
    }

    @media (prefers-reduced-motion: no-preference) {
      button {
        transition: background-color 0.2s ease, border-color 0.2s ease, opacity 0.2s ease;
      }
      .card {
        animation: fadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes fadeUp {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
    }

    @media (forced-colors: active) {
      .card, blockquote.quote-box, button {
        border: 1px solid ButtonBorder;
      }
      button.primary {
        background-color: Highlight;
        color: HighlightText;
      }
      button:focus-visible {
        outline: 2px solid Highlight;
      }
    }
  </style>
</head>
<body>
  <main class="card" aria-labelledby="alert-title">
    <div class="eyebrow">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
        <rect x="6" y="6" width="12" height="12"></rect>
        <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)"></rect>
        <circle cx="12" cy="12" r="2.2"></circle>
      </svg>
      <span>Mizan &middot; Pengingat Sholat</span>
    </div>
    <h1 id="alert-title">Waktu Sholat ${safeName}</h1>
    <p class="time-info">Telah tiba pada pukul <strong>${safeTime}</strong>. Luangkan jeda sejenak dari layar.</p>
    <blockquote class="quote-box">
      <p class="quote-text">&ldquo;${safeQuote}&rdquo;</p>
      <footer class="quote-author">&mdash; ${safeAuthor}</footer>
    </blockquote>
    <div class="actions">
      <button type="button" class="primary" data-action="done" autofocus>Sudah Sholat ✓</button>
      <button type="button" data-action="snooze">Tunda 5 Menit</button>
      <button type="button" data-action="close">Tutup</button>
    </div>
    <footer class="footer-meta">
      <span>Sholat Reminder by Mizan</span>
      <span>mizans.xyz</span>
    </footer>
  </main>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    document.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        vscode.postMessage({ command: btn.getAttribute('data-action') });
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        vscode.postMessage({ command: 'close' });
      }
    });
  </script>
</body>
</html>`;
}

function renderGlassmorphismHtml(
  cspSource: string,
  nonce: string,
  backgroundUri: vscode.Uri,
  sholatName: string,
  sholatTime: string,
  quote: Quote
): string {
  const safeName = escapeHtml(sholatName);
  const safeTime = escapeHtml(sholatTime);
  const safeQuote = escapeHtml(quote.content);
  const safeAuthor = escapeHtml(quote.author);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${cspSource}; style-src ${cspSource} 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
  <title>Waktu Sholat ${safeName}</title>
  <style nonce="${nonce}">
    :root { color-scheme: dark; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 1.5rem;
      background-color: #111412;
      background-image: linear-gradient(rgba(0, 0, 0, 0.58), rgba(0, 0, 0, 0.78)), url('${backgroundUri}');
      background-size: cover;
      background-position: center;
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      text-align: center;
    }
    .container {
      background: rgba(18, 22, 20, 0.72);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      padding: 2.25rem;
      border-radius: 20px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      max-width: 500px;
      width: 100%;
    }
    h1 { font-size: 2rem; font-weight: 700; color: #4ade80; }
    .time-info { font-size: 1rem; margin-top: 0.5rem; color: #e5e7eb; }
    blockquote.quote-container {
      margin: 1.75rem 0;
      padding: 1.4rem;
      background: rgba(0, 0, 0, 0.32);
      border-radius: 14px;
      text-align: left;
      border-inline-start: 4px solid #4ade80;
    }
    .quote-text { font-size: 1.05rem; font-style: italic; line-height: 1.6; margin-bottom: 0.75rem; }
    .author { font-size: 0.88rem; font-weight: 600; color: #86efac; text-align: right; display: block; }
    .actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 0.65rem; }
    button {
      font: inherit;
      font-size: 0.9rem;
      min-height: 44px;
      padding: 0.6rem 1.35rem;
      cursor: pointer;
      border-radius: 999px;
      font-weight: 600;
      border: 1px solid rgba(255, 255, 255, 0.35);
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
    }
    button:focus-visible { outline: 2px solid #4ade80; outline-offset: 2px; }
    button.primary { background: #4ade80; border-color: #4ade80; color: #052e16; }
    @media (forced-colors: active) {
      .container, blockquote.quote-container, button { border: 1px solid ButtonBorder; }
      button.primary { background: Highlight; color: HighlightText; }
    }
  </style>
</head>
<body>
  <main class="container" aria-labelledby="alert-title">
    <h1 id="alert-title">Waktu Sholat ${safeName}</h1>
    <p class="time-info">Telah tiba pada pukul ${safeTime}</p>
    <blockquote class="quote-container">
      <p class="quote-text">&ldquo;${safeQuote}&rdquo;</p>
      <footer class="author">&mdash; ${safeAuthor}</footer>
    </blockquote>
    <div class="actions">
      <button type="button" class="primary" data-action="done" autofocus>Sudah Sholat ✓</button>
      <button type="button" data-action="snooze">Tunda 5 Menit</button>
      <button type="button" data-action="close">Tutup</button>
    </div>
  </main>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    document.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        vscode.postMessage({ command: btn.getAttribute('data-action') });
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        vscode.postMessage({ command: 'close' });
      }
    });
  </script>
</body>
</html>`;
}

export async function showFullScreenAlert(
  context: vscode.ExtensionContext,
  sholatName: string,
  sholatTime: string,
  onClose: (action: AlertCloseAction) => void
) {
  const { alertTheme } = getSettings();
  const panel = vscode.window.createWebviewPanel(
    "sholatNotification",
    `Waktu Sholat ${sholatName} Telah Tiba`,
    vscode.ViewColumn.One,
    { enableScripts: true }
  );

  const backgroundUri = panel.webview.asWebviewUri(
    vscode.Uri.joinPath(context.extensionUri, "media", "background.jpg")
  );
  const nonce = createNonce();
  const cspSource = panel.webview.cspSource;

  const quote = await randomQuoteFromApi();
  let chosenAction: AlertCloseAction = "close";

  panel.webview.html =
    alertTheme === "glassmorphism"
      ? renderGlassmorphismHtml(
          cspSource,
          nonce,
          backgroundUri,
          sholatName,
          sholatTime,
          quote
        )
      : renderMizanEditorialHtml(
          cspSource,
          nonce,
          sholatName,
          sholatTime,
          quote
        );

  context.subscriptions.push(
    panel.webview.onDidReceiveMessage(
      (message: { command?: AlertCloseAction }) => {
        if (
          message.command === "done" ||
          message.command === "snooze" ||
          message.command === "close"
        ) {
          chosenAction = message.command;
          panel.dispose();
        }
      }
    )
  );

  panel.onDidDispose(
    () => {
      onClose(chosenAction);
    },
    null,
    context.subscriptions
  );
}

export function generatePrayerTooltip(
  schedule: Schedule,
  lokasi?: string
): vscode.MarkdownString {
  const isJumah = new Date().getDay() === 5;
  const dzuhurTimeLabel = isJumah
    ? `${PrayName.Dzuhur} (Jum'at)`
    : PrayName.Dzuhur;
  const city = formatCityLabel(lokasi);
  const header = city
    ? `**Jadwal Sholat · ${city}**`
    : "**Jadwal Sholat Hari Ini**";

  return new vscode.MarkdownString(
    `${header}\n\n` +
      `| Sholat | Waktu |\n` +
      `| :--- | :---: |\n` +
      `| ${PrayName.Subuh} | ${schedule.subuh} |\n` +
      `| ${PrayName.Terbit} | ${schedule.terbit} |\n` +
      `| ${dzuhurTimeLabel} | ${schedule.dzuhur} |\n` +
      `| ${PrayName.Ashar} | ${schedule.ashar} |\n` +
      `| ${PrayName.Maghrib} | ${schedule.maghrib} |\n` +
      `| ${PrayName.Isya} | ${schedule.isya} |\n\n` +
      `_Klik status bar untuk menu cepat & checklist sholat._`
  );
}

export function buildStatusBar(
  context: vscode.ExtensionContext,
  sholatName: string,
  sholatTime: string,
  countdown: { hours: string; minutes: string; seconds: string },
  lokasi?: string
): string {
  const { doNotDisturb } = getSettings();
  const isShowCityName = getIsShowCityName(context);
  const city = isShowCityName ? formatCityLabel(lokasi) : "";
  const icon = doNotDisturb ? "$(bell-slash)" : "$(clock)";

  const hoursNum = Number(countdown.hours);
  const timeLeft =
    hoursNum > 0
      ? `${countdown.hours}j ${countdown.minutes}m`
      : `${countdown.minutes}m ${countdown.seconds}s`;

  const cityPart = city ? ` · ${city}` : "";
  return `${icon} ${sholatName} ${sholatTime} · ${timeLeft}${cityPart}`;
}

export function buildInPrayerStatusBar(
  context: vscode.ExtensionContext,
  sholatName: string,
  sholatTime: string,
  lokasi?: string
): string {
  const { doNotDisturb } = getSettings();
  const isShowCityName = getIsShowCityName(context);
  const city = isShowCityName ? formatCityLabel(lokasi) : "";
  const icon = doNotDisturb ? "$(bell-slash)" : "$(bell)";
  const cityPart = city ? ` · ${city}` : "";
  return `${icon} Waktu ${sholatName} (${sholatTime})${cityPart}`;
}
