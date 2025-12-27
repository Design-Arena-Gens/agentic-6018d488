'use client';

import { useCallback, useMemo, useState, useTransition } from "react";
import type { ScriptItem } from "@/types";

interface DashboardProps {
  initialQueue: ScriptItem[];
  initialHistory: ScriptItem[];
  envError?: string | null;
}

interface ScriptResult {
  script: string;
  title: string;
  hashtags: string[];
}

const defaultScriptResult: ScriptResult = {
  script: "",
  title: "",
  hashtags: [],
};

const toHashtagString = (tags: string[]) =>
  tags.map((tag) => `#${tag.replace(/^#+/, "")}`).join(" ");

const parseHashtags = (value: string): string[] =>
  value
    .split(/\s|,/)
    .map((tag) => tag.trim().replace(/^#+/, ""))
    .filter((tag) => tag.length > 0);

const formatDateTimeLocal = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value);
  const iso = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  return iso;
};

const formatRelativeTime = (iso: string) => {
  const target = new Date(iso);
  const diffMs = target.getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);

  if (Number.isNaN(diffMinutes)) {
    return "unknown";
  }

  if (diffMinutes > 0) {
    if (diffMinutes < 60) {
      return `in ${diffMinutes} min`;
    }

    const hours = Math.round(diffMinutes / 60);
    return `in ${hours} hour${hours === 1 ? "" : "s"}`;
  }

  if (diffMinutes > -60) {
    return `${Math.abs(diffMinutes)} min ago`;
  }

  const hours = Math.round(Math.abs(diffMinutes) / 60);
  return `${hours} hour${hours === 1 ? "" : "s"} ago`;
};

export function Dashboard({
  initialQueue,
  initialHistory,
  envError,
}: DashboardProps) {
  const [scriptState, setScriptState] = useState<ScriptResult>(
    initialQueue.length > 0
      ? {
          script: initialQueue[0].script,
          title: initialQueue[0].title,
          hashtags: initialQueue[0].hashtags,
        }
      : defaultScriptResult,
  );
  const [niche, setNiche] = useState("");
  const [theme, setTheme] = useState("");
  const [callToAction, setCallToAction] = useState("Subscribe for more!");
  const [lengthSeconds, setLengthSeconds] = useState(45);
  const [isGenerating, startGenerating] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [queue, setQueue] = useState<ScriptItem[]>(initialQueue);
  const [history, setHistory] = useState<ScriptItem[]>(initialHistory);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(envError ?? null);

  const [scheduledFor, setScheduledFor] = useState(() => {
    const nextMorning = new Date();
    nextMorning.setHours(9, 0, 0, 0);
    if (nextMorning.getTime() < Date.now()) {
      nextMorning.setDate(nextMorning.getDate() + 1);
    }
    return formatDateTimeLocal(nextMorning);
  });

  const hashtagValue = useMemo(
    () => toHashtagString(scriptState.hashtags),
    [scriptState.hashtags],
  );

  const refreshData = useCallback(async () => {
    try {
      const [queueResponse, historyResponse] = await Promise.all([
        fetch("/api/queue", { cache: "no-store" }),
        fetch("/api/history", { cache: "no-store" }),
      ]);

      if (!queueResponse.ok) {
        throw new Error("Unable to refresh queue");
      }

      if (!historyResponse.ok) {
        throw new Error("Unable to refresh history");
      }

      const queueJson = await queueResponse.json();
      const historyJson = await historyResponse.json();
      setQueue(queueJson.items);
      setHistory(historyJson.items);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  const handleGenerate = useCallback(() => {
    setMessage(null);
    setError(null);

    startGenerating(async () => {
      try {
        const response = await fetch("/api/generate-script", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            niche,
            theme,
            callToAction,
            lengthSeconds,
          }),
        });

        if (!response.ok) {
          const payload = await response.json();
          throw new Error(payload.error ?? "Failed generating script");
        }

        const payload = (await response.json()) as ScriptResult;
        setScriptState(payload);
        setMessage("Script drafted successfully");
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }, [niche, theme, callToAction, lengthSeconds, startGenerating]);

  const handleUpload = useCallback(async () => {
    setMessage(null);
    setError(null);
    setIsUploading(true);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          script: scriptState.script,
          title: scriptState.title,
          hashtags: scriptState.hashtags,
        }),
      });

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error ?? "Upload failed");
      }

      setMessage(`Uploaded successfully: ${payload.videoUrl}`);
      await refreshData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsUploading(false);
    }
  }, [scriptState, refreshData]);

  const handleSchedule = useCallback(async () => {
    setMessage(null);
    setError(null);
    setIsScheduling(true);

    try {
      const response = await fetch("/api/schedule", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          script: scriptState.script,
          title: scriptState.title,
          hashtags: scriptState.hashtags,
          scheduledFor: new Date(scheduledFor).toISOString(),
        }),
      });

      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error ?? "Unable to schedule upload");
      }

      setMessage("Upload scheduled");
      await refreshData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsScheduling(false);
    }
  }, [scriptState, scheduledFor, refreshData]);

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-8">
      <header>
        <h1 className="text-3xl font-semibold text-white">
          Agentic YouTube Shorts Publisher
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Draft viral scripts with GPT, generate polished shorts, and push them
          straight to YouTube automatically on your schedule.
        </p>
      </header>

      {(message || error) && (
        <div
          className={[
            "rounded-md border px-4 py-3 text-sm",
            message
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200",
          ].join(" ")}
        >
          {message ?? error}
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        <div className="space-y-6 rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 shadow-lg">
          <h2 className="text-xl font-medium text-white">
            1. Draft your hook & script
          </h2>
          <div className="space-y-4">
            <label className="block text-sm text-slate-300">
              Niche / Target audience
              <input
                type="text"
                value={niche}
                onChange={(event) => setNiche(event.target.value)}
                placeholder="AI productivity tips"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <label className="block text-sm text-slate-300">
              Theme / Angle
              <input
                type="text"
                value={theme}
                onChange={(event) => setTheme(event.target.value)}
                placeholder="Use free automation tools to save 2 hours daily"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <label className="block text-sm text-slate-300">
              Call to action focus
              <input
                type="text"
                value={callToAction}
                onChange={(event) => setCallToAction(event.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <label className="block text-sm text-slate-300">
              Target length (seconds)
              <input
                type="number"
                min={20}
                max={58}
                value={lengthSeconds}
                onChange={(event) => {
                  const nextValue = Number.parseInt(event.target.value, 10);
                  setLengthSeconds(
                    Number.isFinite(nextValue) ? nextValue : 45,
                  );
                }}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !niche}
              className="inline-flex w-full items-center justify-center rounded-md bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
            >
              {isGenerating ? "Drafting with GPT…" : "Generate with GPT-4o mini"}
            </button>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 shadow-lg">
          <div>
            <label className="block text-sm text-slate-300">
              YouTube title
              <input
                type="text"
                value={scriptState.title}
                onChange={(event) =>
                  setScriptState((previous) => ({
                    ...previous,
                    title: event.target.value,
                  }))
                }
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </label>
          </div>

          <div>
            <label className="block text-sm text-slate-300">
              Script (narration)
              <textarea
                value={scriptState.script}
                onChange={(event) =>
                  setScriptState((previous) => ({
                    ...previous,
                    script: event.target.value,
                  }))
                }
                rows={10}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </label>
          </div>

          <div>
            <label className="block text-sm text-slate-300">
              Hashtags
              <input
                type="text"
                value={hashtagValue}
                onChange={(event) =>
                  setScriptState((previous) => ({
                    ...previous,
                    hashtags: parseHashtags(event.target.value),
                  }))
                }
                placeholder="#automation #productivity"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid gap-3 border-t border-slate-700/60 pt-4 sm:grid-cols-2">
            <label className="block text-sm text-slate-300">
              Schedule for
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(event) => setScheduledFor(event.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <div className="flex flex-col gap-2 pt-4 sm:pt-7">
              <button
                type="button"
                onClick={handleSchedule}
                disabled={
                  isScheduling ||
                  !scriptState.script ||
                  !scriptState.title ||
                  scriptState.hashtags.length === 0
                }
                className="inline-flex items-center justify-center rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                {isScheduling ? "Scheduling…" : "Schedule Daily Upload"}
              </button>
              <button
                type="button"
                onClick={handleUpload}
                disabled={
                  isUploading ||
                  !scriptState.script ||
                  !scriptState.title ||
                  scriptState.hashtags.length === 0
                }
                className="inline-flex items-center justify-center rounded-md border border-indigo-400 px-4 py-2 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-500"
              >
                {isUploading ? "Uploading…" : "Upload Right Now"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-medium text-white">Scheduled queue</h2>
            <button
              type="button"
              onClick={refreshData}
              className="text-xs font-medium text-indigo-300 hover:text-indigo-400"
            >
              Refresh
            </button>
          </div>
          {queue.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              No uploads scheduled yet. Generate a script and hit schedule to
              queue your next short.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {queue.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-slate-700/60 bg-slate-800/60 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        {new Date(item.scheduledFor).toLocaleString()} •{" "}
                        {formatRelativeTime(item.scheduledFor)}
                      </p>
                    </div>
                    <span
                      className={[
                        "text-xs font-semibold uppercase tracking-wide",
                        item.status === "pending"
                          ? "text-amber-300"
                          : item.status === "uploading"
                            ? "text-indigo-300"
                            : item.status === "error"
                              ? "text-rose-300"
                              : "text-emerald-300",
                      ].join(" ")}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-2 max-h-24 overflow-hidden text-sm text-slate-300">
                    {item.script}
                  </p>
                  {item.lastError && (
                    <p className="mt-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                      Last error: {item.lastError}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 shadow-lg">
          <h2 className="text-xl font-medium text-white">Publishing trail</h2>
          {history.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              No uploads processed yet. Once cron runs you&apos;ll see the
              outcomes listed here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-slate-700/60 bg-slate-800/60 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {item.videoUrl ? (
                      <a
                        href={item.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                      >
                        View
                      </a>
                    ) : (
                      <span className="text-xs uppercase text-slate-400">
                        {item.status}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 max-h-24 overflow-hidden text-sm text-slate-300">
                    {item.script}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
