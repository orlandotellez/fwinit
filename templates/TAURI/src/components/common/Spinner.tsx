// Indeterminate accent ring spinner used by loading states and buttons.
interface SpinnerProps {
  size?: "sm" | "lg";
  label?: string;
}

export function Spinner({ size = "sm", label = "Cargando" }: SpinnerProps) {
  return (
    <span
      className={`spinner${size === "lg" ? " spinner-lg" : ""}`}
      role="progressbar"
      aria-label={label}
    />
  );
}
