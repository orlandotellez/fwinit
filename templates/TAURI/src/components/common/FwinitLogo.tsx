// fwinit ASCII wordmark rendered in the accent token and shrunk to fit its container width.
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

const LOGO_LINES = [
  "███████╗ ██╗    ██╗ ██╗ ███╗   ██╗ ██╗ ████████╗",
  "██╔════╝ ██║    ██║ ██║ ████╗  ██║ ██║ ╚══██╔══╝",
  "█████╗   ██║ █╗ ██║ ██║ ██╔██╗ ██║ ██║    ██║   ",
  "██╔══╝   ██║███╗██║ ██║ ██║╚██╗██║ ██║    ██║   ",
  "██║      ╚███╔███╔╝ ██║ ██║ ╚████║ ██║    ██║   ",
  "╚═╝       ╚══╝╚══╝  ╚═╝ ╚═╝  ╚═══╝ ╚═╝    ╚═╝   ",
];

const DISPLAY_LINES = LOGO_LINES.map((line) => line.replace(/ /g, "\u00A0"));
const MONO_ADVANCE_RATIO = 0.61;
const MIN_FONT_SIZE = 4;
const LINE_HEIGHT_RATIO = 1.12;
const LONGEST_LINE = LOGO_LINES.reduce((max, line) => Math.max(max, line.length), 0);

interface FwinitLogoProps {
  fontSize?: number;
}

export function FwinitLogo({ fontSize = 12 }: FwinitLogoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (element === null) return;

    const update = (width: number) => setAvailableWidth(width);
    update(element.getBoundingClientRect().width);

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry !== undefined) update(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fittedFontSize =
    availableWidth > 0
      ? Math.min(fontSize, availableWidth / (LONGEST_LINE * MONO_ADVANCE_RATIO))
      : fontSize;
  const effectiveFontSize = Math.max(MIN_FONT_SIZE, Math.floor(fittedFontSize * 100) / 100);

  return (
    <div ref={containerRef} className="fwinit-logo" role="img" aria-label="fwinit">
      <div className="fwinit-logo-lines" aria-hidden="true">
        {DISPLAY_LINES.map((line, index) => {
          const lineStyle: CSSProperties = {
            fontSize: effectiveFontSize,
            lineHeight: `${effectiveFontSize * LINE_HEIGHT_RATIO}px`,
          };
          return (
            <span key={index} className="fwinit-logo-line" style={lineStyle}>
              {line}
            </span>
          );
        })}
      </div>
    </div>
  );
}
