// Three-way theme selector using Lucide icons and shared segmented control styling.
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "@/lib/theme";

interface ThemeToggleProps {
  compact?: boolean;
}

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Monitor }[] = [
  { value: "system", label: "Tema del sistema", icon: Monitor },
  { value: "light", label: "Tema claro", icon: Sun },
  { value: "dark", label: "Tema oscuro", icon: Moon },
];

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { preference, setPreference } = useTheme();

  return (
    <div className={`theme-toggle${compact ? " theme-toggle-compact" : ""}`} role="group" aria-label="Tema">
      {THEME_OPTIONS.map((option) => {
        const Icon = option.icon;
        const selected = option.value === preference;
        return (
          <button
            key={option.value}
            type="button"
            className="theme-toggle-button"
            aria-label={option.label}
            aria-pressed={selected}
            title={option.label}
            onClick={() => setPreference(option.value)}
          >
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
