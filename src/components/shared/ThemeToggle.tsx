import { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const isDarkMode = document.documentElement.classList.toggle('dark');
    setIsDark(isDarkMode);
    if (isDarkMode) {
      localStorage.theme = 'dark';
    } else {
      localStorage.theme = 'light';
    }
  };

  return (
    <button onClick={toggleTheme} className="text-text-muted hover:text-text-primary transition-colors p-2 rounded-full hover:bg-background">
      {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  );
}
