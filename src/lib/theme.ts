export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "dv-photocheck-theme";

export const THEME_INIT_SCRIPT = `(function(){try{var saved=localStorage.getItem("${THEME_STORAGE_KEY}");var dark=saved?saved==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;var root=document.documentElement;root.classList.toggle("dark",dark);root.style.colorScheme=dark?"dark":"light";}catch(error){}})();`;
