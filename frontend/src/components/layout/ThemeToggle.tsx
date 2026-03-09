import { useEffect, useState } from "react";
import { Moon, SunMedium } from "lucide-react";
import { Button } from "../ui/Button";

export const ThemeToggle = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    window.localStorage.setItem("thrive-hq-theme", nextDark ? "dark" : "light");
    setIsDark(nextDark);
  };

  return (
    <Button variant="ghost" className="rounded-full px-3" onClick={toggleTheme}>
      {isDark ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
    </Button>
  );
};
