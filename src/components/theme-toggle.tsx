"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-9 w-9 rounded-lg border border-[#e1e8f0] bg-white dark:border-slate-700 dark:bg-slate-800" />
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      title={isDark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
      aria-label={isDark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e1e8f0] bg-white text-slate-600 transition hover:bg-slate-50 hover:text-[#142b45] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
