"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, ImageUp, Sparkles, X } from "lucide-react";
import Busy from "@restura/components/custom/Busy";
import { Button } from "@restura/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@restura/components/ui/dialog";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import ImportReview from "@restura/components/dashboard/menu/import/ImportReview";
import { menuImportStatus } from "@restura/actions/menu/import";
import { uploadImageToCloudinary } from "@restura/lib/api";
import type { DraftCategory } from "@restura/lib/menu/import";
import { cn } from "@restura/lib/utils";

type Status = Awaited<ReturnType<typeof menuImportStatus>>;
type Step = "pick" | "uploading" | "reading" | "review";

const MAX_IMAGES = 10;
const MAX_MB = 10;
const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

/** "Import from a photo" on the Dishes page: upload menu photos or a PDF, check what was read, add it all. */
export default function ImportButton({ businessId, className }: { businessId: string; className?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status | null>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("pick");
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [writeDescriptions, setWriteDescriptions] = useState(true);
  const [drafts, setDrafts] = useState<{ categories: DraftCategory[]; notes: string[] } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    menuImportStatus(businessId)
      .then(setStatus)
      .catch(() => setStatus(null));
  }, [businessId]);

  if (!status?.enabled) return null;

  const reset = () => {
    abort.current?.abort();
    setStep("pick");
    setFiles([]);
    setError("");
    setDrafts(null);
    setProgress(0);
  };
  const close = (o: boolean) => {
    setOpen(o);
    if (!o) reset();
  };

  const choose = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (!picked.length) return;
    const next = [...files, ...picked];
    const pdfs = next.filter(isPdf).length;
    if (pdfs && next.length > 1) return setError("Choose one PDF on its own, or up to 10 photos.");
    if (next.length > MAX_IMAGES) return setError(`Up to ${MAX_IMAGES} photos at a time.`);
    if (next.some((f) => f.size > MAX_MB * 1024 * 1024)) return setError(`Each file must be under ${MAX_MB} MB.`);
    setError("");
    setFiles(next);
  };

  const read = async () => {
    setError("");
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      setStep("uploading");
      const urls: { url: string }[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const form = new FormData();
        form.append("file", f);
        form.append("upload_preset", process.env.NEXT_PUBLIC_UPLOAD_PRESET as string);
        form.append("api_key", process.env.NEXT_PUBLIC_API_KEY as string);
        const res = await uploadImageToCloudinary(form, (e) => setProgress(Math.round(((i + (e.loaded / (e.total || e.loaded || 1))) * 100) / files.length)));
        urls.push({ url: res.data.secure_url ?? res.data.url });
        if (ctl.signal.aborted) return;
      }
      setStep("reading");
      const res = await fetch("/api/ai/menu-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, files: urls, writeDescriptions }),
        signal: ctl.signal,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStep("pick");
        return setError(body?.error || "Something went wrong. Please try again.");
      }
      setDrafts(body);
      setStep("review");
    } catch {
      if (ctl.signal.aborted) return;
      setStep("pick");
      setError("That didn't upload. Check your connection and try again.");
    }
  };

  const done = () => {
    close(false);
    menuImportStatus(businessId).then(setStatus).catch(() => {});
    router.refresh();
  };

  return (
    <>
      <Button variant="outline" className={cn("rounded-full", className)} onClick={() => setOpen(true)}>
        <Sparkles className="mr-2 h-4 w-4" aria-hidden />
        Import from a photo
        {status.free && <span className="ml-2 rounded-full bg-highlight/15 px-2 py-0.5 text-xs font-semibold text-highlight">1 free import</span>}
      </Button>
      <Dialog open={open} onOpenChange={close}>
        <DialogContent className={cn("rounded-2xl", step === "review" ? "max-w-4xl" : "max-w-lg")}>
          {!status.allowed ? (
            <>
              <DialogTitle className="sr-only">Menu import</DialogTitle>
              <p className="text-center text-sm text-muted-foreground">{status.message}</p>
              <UpgradeCard feature="aiMenuImport" className="border-0 p-0 shadow-none sm:p-0" />
            </>
          ) : step === "review" && drafts ? (
            <>
              <DialogHeader>
                <DialogTitle>Check your dishes</DialogTitle>
                <DialogDescription>Fix anything that was read wrong and untick what you don&apos;t want. Nothing is added until you press Add.</DialogDescription>
              </DialogHeader>
              <ImportReview businessId={businessId} initial={drafts.categories} notes={drafts.notes} onBack={reset} onDone={done} />
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Import your menu</DialogTitle>
                <DialogDescription>Add photos of your printed menu (up to 10), or one PDF. Straight-on photos in good light read best.</DialogDescription>
              </DialogHeader>
              {step === "pick" ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => input.current?.click()}
                    className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border p-8 text-sm text-muted-foreground transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ImageUp className="h-8 w-8" aria-hidden />
                    <span className="font-medium text-foreground">Choose photos or a PDF</span>
                    <span>JPG, PNG, WebP, HEIC or PDF · up to {MAX_MB} MB each</span>
                  </button>
                  <input
                    ref={input}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
                    className="sr-only"
                    onChange={(e) => {
                      choose(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  {files.length > 0 && (
                    <ul className="space-y-2">
                      {files.map((f, i) => (
                        <li key={`${f.name}-${f.size}-${f.lastModified}`} className="flex items-center gap-2 rounded-full border border-border py-1 pl-4 pr-1 text-sm">
                          {isPdf(f) ? <FileText className="h-4 w-4 shrink-0" aria-hidden /> : <ImageUp className="h-4 w-4 shrink-0" aria-hidden />}
                          <span className="flex-1 truncate">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                            aria-label={`Remove ${f.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-muted"
                          >
                            <X className="h-4 w-4" aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <label className="flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={writeDescriptions}
                      onChange={(e) => setWriteDescriptions(e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                    />
                    <span>
                      Write a short description for dishes that don&apos;t have one
                      <span className="block text-muted-foreground">You&apos;ll see and can edit every one before it&apos;s added.</span>
                    </span>
                  </label>
                  {error && (
                    <p role="alert" className="rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                      {error}
                    </p>
                  )}
                  <Button className="h-11 w-full rounded-full" disabled={!files.length} onClick={read}>
                    Read my menu
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 py-4 text-center" aria-live="polite">
                  <Busy>{step === "uploading" ? `Uploading… ${progress}%` : "Reading your menu… usually under a minute"}</Busy>
                  <div>
                    <Button variant="outline" className="rounded-full" onClick={reset}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
