import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

let currentTheme: Theme = "light";
let initialized = false;
let hasExplicitChoice = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

function readStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "dark" || stored === "light" ? stored : null;
  } catch {
    return null;
  }
}

function persistTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable in private or locked-down contexts.
  }
}

function initialize(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  const stored = readStoredTheme();
  hasExplicitChoice = stored !== null;
  currentTheme = stored ?? getSystemTheme();
  applyTheme(currentTheme);

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener(
    "change",
    () => {
      if (hasExplicitChoice) return;
      currentTheme = getSystemTheme();
      applyTheme(currentTheme);
      emit();
    },
  );

  window.addEventListener("storage", (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    hasExplicitChoice =
      event.newValue === "dark" || event.newValue === "light";
    currentTheme = hasExplicitChoice
      ? (event.newValue as Theme)
      : getSystemTheme();
    applyTheme(currentTheme);
    emit();
  });
}

export function subscribeToTheme(listener: () => void): () => void {
  initialize();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getThemeSnapshot(): Theme {
  return currentTheme;
}

export function getThemeServerSnapshot(): Theme {
  return "light";
}

export function setStoredTheme(theme: Theme): void {
  initialize();
  hasExplicitChoice = true;
  currentTheme = theme;
  applyTheme(theme);
  persistTheme(theme);
  emit();
}

export function toggleStoredTheme(): void {
  initialize();
  setStoredTheme(getThemeSnapshot() === "dark" ? "light" : "dark");
}
