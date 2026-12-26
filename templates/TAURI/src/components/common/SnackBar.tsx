// Floating snackbar provider with semantic tone icons and auto-dismiss.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";

export type SnackBarTone = "neutral" | "success" | "danger";

interface SnackBarOptions {
  tone?: SnackBarTone;
}

interface SnackBarContextValue {
  show: (message: string, options?: SnackBarOptions) => void;
}

interface SnackBarState {
  message: string;
  tone: SnackBarTone;
}

const TONE_ICONS = {
  neutral: Info,
  success: CheckCircle2,
  danger: XCircle,
} as const;

const AUTO_DISMISS_MS = 3000;

const SnackBarContext = createContext<SnackBarContextValue | undefined>(undefined);

export function SnackBarProvider({ children }: PropsWithChildren) {
  const [snack, setSnack] = useState<SnackBarState | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const show = useCallback(
    (message: string, options?: SnackBarOptions) => {
      clearTimer();
      setSnack({ message, tone: options?.tone ?? "neutral" });
      timerRef.current = window.setTimeout(() => setSnack(null), AUTO_DISMISS_MS);
    },
    [clearTimer],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const value = useMemo<SnackBarContextValue>(() => ({ show }), [show]);
  const tone = snack?.tone ?? "neutral";
  const Icon = TONE_ICONS[tone];

  return (
    <SnackBarContext.Provider value={value}>
      {children}
      {snack !== null && (
        <div className="snackbar-host">
          <div className={`snackbar snackbar-${tone}`} role="alert" aria-live="polite">
            <Icon size={20} strokeWidth={2} className="snackbar-icon" aria-hidden="true" />
            <span className="snackbar-text">{snack.message}</span>
          </div>
        </div>
      )}
    </SnackBarContext.Provider>
  );
}

export function useSnackBar(): SnackBarContextValue {
  const context = useContext(SnackBarContext);
  if (context === undefined) {
    throw new Error("useSnackBar must be used inside SnackBarProvider");
  }
  return context;
}
