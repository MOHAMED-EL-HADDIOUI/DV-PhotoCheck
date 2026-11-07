"use client";

const SUPPRESSED_PATTERNS = [
  "Created TensorFlow Lite XNNPACK delegate for CPU",
  "inference_feedback_manager.cc",
  "Feedback manager requires a model with a single signature inference",
  "gl_context.cc",
  "OpenGL error checking is disabled",
  "landmark_projection_calculator",
  "Graph successfully started running",
] as const;

const CONSOLE_METHODS = ["log", "info", "warn", "error"] as const;

let installed = false;

function isSuppressed(args: readonly unknown[]): boolean {
  return args.some(
    (argument) =>
      typeof argument === "string" &&
      SUPPRESSED_PATTERNS.some((pattern) => argument.includes(pattern)),
  );
}

function wrap(method: (typeof CONSOLE_METHODS)[number]): void {
  const original = console[method];
  const wrapped = ((...args: unknown[]) => {
    if (isSuppressed(args)) return;
    original.apply(console, args);
  }) as (typeof console)[typeof method];

  try {
    console[method] = wrapped;
  } catch {
    // Some hosts lock console methods; leaving them untouched is harmless.
  }
}

/**
 * Hides the known-benign stdout/stderr lines that MediaPipe and TFLite write
 * from WASM (XNNPACK delegate notices, GL context notes, graph warnings).
 * Everything that does not match a known pattern still reaches the console.
 */
export function suppressMediaPipeWasmLogs(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;

  for (const method of CONSOLE_METHODS) {
    wrap(method);
  }
}
