"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const FORMATS = ["png", "svg", "eps", "pdf", "jpeg"] as const;

const formatToLabel: Record<(typeof FORMATS)[number], string> = {
  png: "PNG",
  svg: "SVG",
  eps: "EPS",
  pdf: "PDF",
  jpeg: "JPEG",
};

const QrcodeGenerator = () => {
  const [text, setText] = useState("https://example.com");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFormat, setPreviewFormat] =
    useState<(typeof FORMATS)[number]>("png");

  const canGenerate = text.trim().length > 0;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const generatePreview = useCallback(async () => {
    if (!canGenerate) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/qr?text=${encodeURIComponent(text)}&format=${previewFormat}`,
      );
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      setError(() =>
        err instanceof Error ? err.message : "Something went wrong",
      );
    } finally {
      setLoading(false);
    }
  }, [canGenerate, previewFormat, text]);

  const download = useCallback(
    async (format: (typeof FORMATS)[number]) => {
      if (!canGenerate) return;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/qr?text=${encodeURIComponent(text)}&format=${format}`,
        );
        if (!res.ok) {
          throw new Error(`Request failed (${res.status})`);
        }

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `qrcode.${format}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch (err) {
        setError(() =>
          err instanceof Error ? err.message : "Something went wrong",
        );
      } finally {
        setLoading(false);
      }
    },
    [canGenerate, text],
  );

  const previewTitle = useMemo(() => {
    if (!canGenerate) return "Enter text to generate a preview.";
    if (loading) return "Generating preview…";
    return `Preview (${formatToLabel[previewFormat]})`;
  }, [canGenerate, loading, previewFormat]);

  useEffect(() => {
    debounceRef.current && clearTimeout(debounceRef.current);

    if (!canGenerate) return;

    debounceRef.current = setTimeout(() => {
      generatePreview();
    }, 450);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [canGenerate, generatePreview, previewFormat, text]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  return (
    <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
      <div className="w-full">
        <h1 className="text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
          QR Code Generator
        </h1>

        <div className="mt-8 flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Text to encode
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="https://example.com"
              className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-base text-zinc-900 shadow-sm outline-none transition focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-600 dark:focus:ring-zinc-800"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Preview format
              <select
                value={previewFormat}
                onChange={(event) =>
                  setPreviewFormat(event.target.value as any)
                }
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-600 dark:focus:ring-zinc-800"
              >
                {FORMATS.map((format) => (
                  <option key={format} value={format}>
                    {formatToLabel[format]}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={generatePreview}
              disabled={!canGenerate || loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background transition hover:bg-[#383838] dark:hover:bg-[#ccc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Generating…" : "Generate preview"}
            </button>
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
              {error}
            </div>
          ) : null}

          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                {previewTitle}
              </h2>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {text.trim() || "—"}
              </span>
            </div>

            <div className="flex min-h-55 items-center justify-center overflow-hidden rounded-xl border border-dashed border-zinc-200 bg-white text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
              {previewUrl ? (
                previewFormat === "svg" ? (
                  <object
                    data={previewUrl}
                    type="image/svg+xml"
                    className="h-64 w-64"
                    aria-label="QR code preview"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt="QR code preview"
                    className="h-64 w-64"
                  />
                )
              ) : (
                <p className="text-sm">
                  No preview yet. Click &quot;Generate preview&quot; above.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {FORMATS.map((format) => (
              <button
                key={format}
                type="button"
                onClick={() => download(format)}
                disabled={!canGenerate || loading}
                className="flex h-11 items-center justify-center gap-2 rounded-full border border-solid border-black/8 bg-white px-5 text-sm font-medium text-zinc-900 transition hover:border-transparent hover:bg-black/4 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-[#1a1a1a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Download {formatToLabel[format]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
};

export default QrcodeGenerator;
