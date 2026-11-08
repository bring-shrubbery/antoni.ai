import { MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useState } from "react";

// The layout applies the saved theme before the page paints; this switches it
// and remembers the choice under the same "theme" key.
const DarkModeToggle = () => {
  const [theme, setThemeState] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    setThemeState(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  const setTheme = (next: "light" | "dark") => {
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    setThemeState(next);
  };

  // Rendered only once the theme is known, so the icon never flips on load.
  if (!theme) return <div className="size-6 ml-2 shrink-0" />;

  const Icon = theme === "dark" ? SunIcon : MoonIcon;

  return (
    <button
      type="button"
      className="group py-1 pl-2 cursor-pointer"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <Icon className="size-6 text-border group-hover:text-muted-foreground transition-colors" />
    </button>
  );
};

export default DarkModeToggle;
