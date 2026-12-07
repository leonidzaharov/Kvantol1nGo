"use client";

import { useId, useState, type ReactNode } from "react";

export function LessonImageResource({ url, children }: { url: string; children: ReactNode }) {
  const labelId = useId();
  const statusId = useId();
  const [status, setStatus] = useState("");
  const [copying, setCopying] = useState(false);

  async function copyAddress() {
    setCopying(true);
    setStatus("");
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Адрес скопирован. Вставь его между кавычками после src=");
    } catch {
      setStatus("Не удалось скопировать адрес. Нажми «Открыть картинку», затем Ctrl+L и Ctrl+C, чтобы скопировать адрес из строки браузера.");
    } finally {
      setCopying(false);
    }
  }

  return (
    <span role="group" aria-labelledby={labelId} className="my-3 flex max-w-full flex-col gap-3 rounded-xl border-2 border-neutral-200 p-4 text-base">
      <span id={labelId} className="min-w-0 break-words font-bold text-neutral-700">{children}</span>
      <span className="flex flex-wrap gap-3">
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg border-2 border-neutral-200 px-3 py-2 font-bold text-sky-600 underline focus-visible:outline-2 focus-visible:outline-offset-2">Открыть картинку</a>
        <button type="button" disabled={copying} aria-describedby={status ? statusId : undefined} onClick={copyAddress} className="min-h-11 rounded-lg border-2 border-neutral-200 px-3 py-2 font-bold text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">Скопировать адрес</button>
      </span>
      <span id={statusId} role="status" aria-live="polite" aria-atomic="true" className="empty:hidden text-sm leading-relaxed text-neutral-600">{status}</span>
    </span>
  );
}
