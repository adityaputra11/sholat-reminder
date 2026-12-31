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
  if (!lokasi) {return "";}
  const cleaned = lokasi.trim().replace(/^KOTA\s+/i, "");
  return cleaned
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMizanEditorialHtml(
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
  <style>
    :root {
      color-scheme: light dark;
      --paper: light-dark(#F7F5F0, #161513);
      --surface: light-dark(#EFECE5, #1F1D1A);
      --ink: light-dark(#1C1B18, #F2EFE9);
      --ink-secondary: light-dark(#58554E, #B5B0A5);
      --ink-muted: light-dark(#7C786F, #8F8A7F);
      --olive: light-dark(#2D4739, #7BA890);
      --on-olive: light-dark(#F7F5F0, #161513);
      --clay: light-dark(#8C5A3C, #C88D69);
      --hairline: light-dark(#E2DDD3, #2E2C27);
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
      line-height: 1.65;
    }

    .card {
      width: min(540px, 100%);
      border: 1px solid var(--hairline);
      background-color: var(--paper);
      padding: 2.5rem;
      border-radius: 2px;
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      font-size: 0.72rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--clay);
      margin-bottom: 1.25rem;
    }

    h1 {
      font-family: Georgia, 'Times New Roman', serif;
      font-weight: 400;
      font-size: 2.35rem;
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: var(--ink);
      margin-bottom: 0.5rem;
    }

    .time-info {
      font-size: 0.95rem;
      color: var(--ink-secondary);
      margin-bottom: 1.75rem;
    }

    .quote-box {
      border-left: 2px solid var(--olive);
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
      font-family: inherit;
      font-size: 0.85rem;
      font-weight: 500;
      padding: 0.65rem 1.15rem;
      border-radius: 2px;
      cursor: pointer;
      border: 1px solid var(--hairline);
      background: transparent;
      color: var(--ink);
      transition: background-color 0.2s ease, border-color 0.2s ease;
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
      font-size: 0.75rem;
      color: var(--ink-muted);
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="eyebrow">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
        <rect x="6" y="6" width="12" height="12"></rect>
        <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)"></rect>
        <circle cx="12" cy="12" r="2.2"></circle>
      </svg>
      <span>Mizan &middot; Pengingat Sholat</span>
    </div>
    <h1>Waktu Sholat ${safeName}</h1>
    <p class="time-info">Telah tiba pada pukul <strong>${safeTime}</strong>. Luangkan jeda sejenak dari layar.</p>
    <div class="quote-box">
      <p class="quote-text">&ldquo;${safeQuote}&rdquo;</p>
      <div class="quote-author">&mdash; ${safeAuthor}</div>
    </div>
    <div class="actions">
      <button class="primary" onclick="send('done')">Sudah Sholat ✓</button>
      <button onclick="send('snooze')">Tunda 5 Menit</button>
      <button onclick="send('close')">Tutup</button>
    </div>
    <div class="footer-meta">
      <span>Sholat Reminder by Mizan</span>
      <span>mizans.xyz</span>
    </div>
  </main>
  <script>
    const vscode = acquireVsCodeApi();
    function send(command) {
      vscode.postMessage({ command });
    }
  </script>
</body>
</html>`;
}

function renderGlassmorphismHtml(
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
  <style>
    body {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
      margin: 0;
      background-image: linear-gradient(rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.75)), url('${backgroundUri}');
      background-size: cover;
      background-position: center;
      color: white;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      text-align: center;
      overflow: hidden;
    }
    .container {
      background: rgba(255, 255, 255, 0.06);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      padding: 40px;
      border-radius: 24px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
      max-width: 500px;
      width: 90%;
    }
    h1 { font-size: 2.1em; font-weight: 700; margin: 0; color: #4ade80; }
    .time-info { font-size: 1.05em; margin-top: 8px; opacity: 0.85; }
    .quote-container {
      margin: 28px 0;
      padding: 24px;
      background: rgba(0, 0, 0, 0.25);
      border-radius: 16px;
      text-align: left;
      border-left: 4px solid #4ade80;
    }
    q { font-size: 1.05em; font-style: italic; line-height: 1.6; display: block; margin-bottom: 12px; }
    .author { font-size: 0.88em; font-weight: 600; color: #4ade80; text-align: right; display: block; }
    .actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; }
    button {
      padding: 10px 22px;
      font-size: 0.92em;
      cursor: pointer;
      border-radius: 999px;
      font-weight: 600;
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: rgba(255, 255, 255, 0.1);
      color: white;
    }
    button.primary { background: #4ade80; border-color: #4ade80; color: #064e3b; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Waktu Sholat ${safeName}</h1>
    <div class="time-info">Telah tiba pada pukul ${safeTime}</div>
    <div class="quote-container">
      <q>${safeQuote}</q>
      <span class="author">— ${safeAuthor}</span>
    </div>
    <div class="actions">
      <button class="primary" onclick="send('done')">Sudah Sholat ✓</button>
      <button onclick="send('snooze')">Tunda 5 Menit</button>
      <button onclick="send('close')">Tutup</button>
    </div>
  </div>
  <script>
    const vscode = acquireVsCodeApi();
    function send(command) { vscode.postMessage({ command }); }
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

  const quote = await randomQuoteFromApi();
  let chosenAction: AlertCloseAction = "close";

  panel.webview.html =
    alertTheme === "glassmorphism"
      ? renderGlassmorphismHtml(backgroundUri, sholatName, sholatTime, quote)
      : renderMizanEditorialHtml(sholatName, sholatTime, quote);

  context.subscriptions.push(
    panel.webview.onDidReceiveMessage((message: { command?: AlertCloseAction }) => {
      if (
        message.command === "done" ||
        message.command === "snooze" ||
        message.command === "close"
      ) {
        chosenAction = message.command;
        panel.dispose();
      }
    })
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
  const header = city ? `**Jadwal Sholat · ${city}**` : "**Jadwal Sholat Hari Ini**";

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
