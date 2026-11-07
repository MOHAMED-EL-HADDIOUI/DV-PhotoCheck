"use client";

import { LockKeyhole, ScanLine } from "lucide-react";
import { useT } from "@/i18n/provider";

export function PhotoSpecimen() {
  const t = useT();

  return (
    <div className="relative mx-auto w-full max-w-[27rem] lg:me-2">
      <div
        aria-hidden="true"
        className="absolute inset-x-7 top-8 h-[93%] rotate-[2.7deg] rounded-[1.7rem] border border-[#c9cabb] bg-[#e6e4d8]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-4 top-4 h-[94%] -rotate-[1.4deg] rounded-[1.7rem] border border-[#d3d2c5] bg-[#f0eee5]"
      />
      <div className="relative overflow-hidden rounded-[1.7rem] border border-[#cfd3c8] bg-card p-3.5 shadow-[0_32px_80px_-40px_rgba(15,40,30,0.55)] sm:p-4">
        <div className="mb-3 flex items-center justify-between px-1 pt-0.5">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-accent" />
            <span className="text-[0.625rem] font-bold uppercase tracking-[0.13em] text-muted-foreground">
              {t("DV entry framing guide")}
            </span>
          </div>
          <span className="rounded-md border border-border bg-secondary/80 px-2 py-1 text-[0.625rem] font-bold tabular-nums text-muted-foreground">
            600 × 600
          </span>
        </div>

        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#f1f0e8]">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,#ffffff_0%,#f8f7f0_58%,#e8e7dc_100%)]"
          />
          <svg
            viewBox="0 0 400 400"
            aria-hidden="true"
            className="absolute inset-0 size-full"
          >
            <defs>
              <linearGradient id="specimen-shirt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#234b3e" />
                <stop offset="100%" stopColor="#17372d" />
              </linearGradient>
              <linearGradient id="specimen-skin" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d7b092" />
                <stop offset="100%" stopColor="#bd8f70" />
              </linearGradient>
            </defs>
            <path
              d="M78 404c7-67 48-110 122-110s115 43 122 110Z"
              fill="url(#specimen-shirt)"
            />
            <path
              d="M163 302c0 27 16 41 37 41s37-14 37-41l-10-11h-54Z"
              fill="#b98465"
            />
            <ellipse cx="200" cy="219" rx="86" ry="103" fill="url(#specimen-skin)" />
            <path
              d="M114 213c-4-82 33-136 88-136 60 0 94 57 86 139-8-24-14-44-16-67-27 10-80 17-125 4-9 21-15 40-33 60Z"
              fill="#3a2c26"
            />
            <path
              d="M151 202c12-7 25-7 37 0"
              fill="none"
              stroke="#5e4438"
              strokeLinecap="round"
              strokeWidth="6"
            />
            <path
              d="M213 202c12-7 25-7 37 0"
              fill="none"
              stroke="#5e4438"
              strokeLinecap="round"
              strokeWidth="6"
            />
            <ellipse cx="169" cy="222" rx="7" ry="8" fill="#2d211d" />
            <ellipse cx="231" cy="222" rx="7" ry="8" fill="#2d211d" />
            <path
              d="M198 225c-2 13-6 24 2 29"
              fill="none"
              stroke="#9d6e57"
              strokeLinecap="round"
              strokeWidth="4"
            />
            <path
              d="M176 273c14 9 37 9 49-1"
              fill="none"
              stroke="#895a49"
              strokeLinecap="round"
              strokeWidth="5"
            />
            <path
              d="M143 204c-7-5-12-1-12 6s5 10 12 6M257 204c7-5 12-1 12 6s-5 10-12 6"
              fill="#c48f70"
              stroke="#b0785c"
              strokeWidth="2"
            />
            <path
              d="M111 213c-12 42 4 110 31 135M289 213c12 42-4 110-31 135"
              fill="none"
              stroke="#4a352c"
              strokeWidth="13"
              strokeLinecap="round"
            />
          </svg>

          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#f6d477]/0 via-[#f4cc60]/30 to-[#f6d477]/0 scan-sweep"
          />
          <div className="absolute start-4 top-4 flex items-center gap-1.5 rounded-md border border-white/80 bg-white/75 px-2 py-1 text-[0.5625rem] font-bold uppercase tracking-[0.1em] text-[#315c4b] backdrop-blur">
            <ScanLine className="size-3" aria-hidden="true" />
            {t("Local scan")}
          </div>

          <div className="absolute inset-x-5 top-[20%] flex items-center gap-2">
            <span className="h-px flex-1 bg-[#0d5c45]/20" />
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[0.5rem] font-bold uppercase tracking-[0.05em] text-[#376052]">
              {t("head 50–69%")}
            </span>
            <span className="h-px flex-1 bg-[#0d5c45]/20" />
          </div>
          <div className="absolute inset-x-5 top-[36%] flex items-center gap-2">
            <span className="h-px flex-1 bg-[#b98112]/35" />
            <span className="rounded-full bg-[#fff9e6]/90 px-2 py-0.5 text-[0.5rem] font-bold uppercase tracking-[0.05em] text-[#7b5b17]">
              {t("eye line 56–69%")}
            </span>
            <span className="h-px flex-1 bg-[#b98112]/35" />
          </div>
          <div className="absolute inset-x-5 bottom-[18%] flex items-center gap-2">
            <span className="h-px flex-1 bg-[#0d5c45]/20" />
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[0.5rem] font-bold uppercase tracking-[0.05em] text-[#376052]">
              {t("chin")}
            </span>
            <span className="h-px flex-1 bg-[#0d5c45]/20" />
          </div>

          {[
            "start-3 top-3 border-s-2 border-t-2",
            "end-3 top-3 border-e-2 border-t-2",
            "bottom-3 start-3 border-b-2 border-s-2",
            "bottom-3 end-3 border-b-2 border-e-2",
          ].map((position) => (
            <span
              key={position}
              aria-hidden="true"
              className={`absolute size-5 rounded-[2px] border-[#1d4739]/60 ${position}`}
            />
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["Format", "JPEG"],
            ["Dimensions", "600²"],
            ["Processing", "On-device"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border border-border/80 bg-secondary/40 px-2.5 py-2"
            >
              <p className="text-[0.5625rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                {t(label)}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-foreground">
                {t(value)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute -bottom-6 -start-3 flex items-center gap-2 rounded-xl border border-[#d5dacf] bg-card px-3.5 py-2.5 shadow-lg sm:-start-7">
        <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
          <LockKeyhole className="size-4" aria-hidden="true" />
        </span>
        <span>
          <span className="block text-xs font-bold text-foreground">
            {t("Zero uploads")}
          </span>
          <span className="block text-[0.625rem] text-muted-foreground">
            {t("Your image stays in this tab")}
          </span>
        </span>
      </div>
    </div>
  );
}
