/** Design tokens for the studio: Material Design 3 roles for the rojo palette, shape, elevation, motion and type. */
export const TOKENS_CSS = `
:root {
  color-scheme: light;
  --font-sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --primary: #A62B27;
  --on-primary: #FFFFFF;
  --primary-container: #FFD8D3;
  --on-primary-container: #3D0001;
  --secondary: #765551;
  --on-secondary: #FFFFFF;
  --secondary-container: #FFD8D3;
  --on-secondary-container: #2D1210;
  --tertiary: #765A00;
  --on-tertiary: #FFFFFF;
  --tertiary-container: #FFDF95;
  --on-tertiary-container: #251A00;
  --surface: #FFF7F6;
  --on-surface: #221918;
  --surface-variant: #F5DCD8;
  --on-surface-variant: #55413E;
  --outline: #87716E;
  --outline-variant: #D9C0BD;
  --surface-container-lowest: #FFFFFF;
  --surface-container-low: #FDF0EE;
  --surface-container: #F8EAE9;
  --surface-container-high: #F2E5E3;
  --surface-container-highest: #ECDFDD;
  --inverse-surface: #372E2C;
  --inverse-on-surface: #FAEDEC;
  --inverse-primary: #FFAFA5;
  --error: #B3261E;
  --on-error: #FFFFFF;
  --error-container: #F9DEDC;
  --on-error-container: #410E0B;
  --scrim: #000000;
  --shadow: #000000;
  --background: var(--surface);
  --surface-dim: color-mix(in srgb, var(--surface) 92%, var(--on-surface));
  --surface-bright: color-mix(in srgb, var(--surface) 86%, #ffffff);

  --shape-none: 0px;
  --shape-xs: 4px;
  --shape-s: 8px;
  --shape-m: 12px;
  --shape-l: 16px;
  --shape-xl: 28px;
  --shape-full: 999px;

  --elev-0: none;
  --elev-1: 0 1px 2px rgb(0 0 0 / 0.30), 0 1px 3px 1px rgb(0 0 0 / 0.15);
  --elev-2: 0 1px 2px rgb(0 0 0 / 0.30), 0 2px 6px 2px rgb(0 0 0 / 0.15);
  --elev-3: 0 1px 3px rgb(0 0 0 / 0.30), 0 4px 8px 3px rgb(0 0 0 / 0.15);
  --elev-4: 0 2px 3px rgb(0 0 0 / 0.30), 0 6px 10px 4px rgb(0 0 0 / 0.15);
  --elev-5: 0 4px 4px rgb(0 0 0 / 0.30), 0 8px 12px 6px rgb(0 0 0 / 0.15);

  --ease-emphasized: cubic-bezier(0.2, 0, 0, 1);
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-decelerated: cubic-bezier(0, 0, 0, 1);
  --dur-short: 150ms;
  --dur-medium: 250ms;
  --dur-long: 450ms;

  --text-display-large: 3.5625rem;
  --leading-display-large: 4rem;
  --tracking-display-large: -0.015625rem;
  --text-display-medium: 2.8125rem;
  --leading-display-medium: 3.25rem;
  --tracking-display-medium: 0;
  --text-display-small: 2.25rem;
  --leading-display-small: 2.75rem;
  --tracking-display-small: 0;
  --text-headline-large: 2rem;
  --leading-headline-large: 2.5rem;
  --tracking-headline-large: 0;
  --text-headline-medium: 1.75rem;
  --leading-headline-medium: 2.25rem;
  --tracking-headline-medium: 0;
  --text-headline-small: 1.5rem;
  --leading-headline-small: 2rem;
  --tracking-headline-small: 0;
  --text-title-large: 1.375rem;
  --leading-title-large: 1.75rem;
  --tracking-title-large: 0;
  --text-title-medium: 1rem;
  --leading-title-medium: 1.5rem;
  --tracking-title-medium: 0.009375rem;
  --text-title-small: 0.875rem;
  --leading-title-small: 1.25rem;
  --tracking-title-small: 0.00625rem;
  --text-body-large: 1rem;
  --leading-body-large: 1.5rem;
  --tracking-body-large: 0.03125rem;
  --text-body-medium: 0.875rem;
  --leading-body-medium: 1.25rem;
  --tracking-body-medium: 0.015625rem;
  --text-body-small: 0.75rem;
  --leading-body-small: 1rem;
  --tracking-body-small: 0.025rem;
  --text-label-large: 0.875rem;
  --leading-label-large: 1.25rem;
  --tracking-label-large: 0.00625rem;
  --text-label-medium: 0.75rem;
  --leading-label-medium: 1rem;
  --tracking-label-medium: 0.03125rem;
  --text-label-small: 0.6875rem;
  --leading-label-small: 1rem;
  --tracking-label-small: 0.03125rem;
  --text-code: 0.875rem;

  --space-3xs: 0.25rem;
  --space-2xs: 0.5rem;
  --space-xs: 0.75rem;
  --space-sm: 1rem;
  --space-md: 1.5rem;
  --space-lg: 2rem;
  --space-xl: 3rem;
  --space-2xl: 4rem;
  --space-3xl: 6rem;
  --space-4xl: 7.5rem;

  --container: 1300px;
  --container-pad: 48px;
  --text-column: 800px;
  --header-height: 72px;
  --statusbar-height: 40px;
  --rail-width: clamp(220px, 20vw, 280px);
  --toc-width: 200px;

  --hairline: 1px solid color-mix(in srgb, var(--outline-variant) 80%, transparent);
  --hairline-strong: 1px solid var(--outline-variant);

  --focus-ring: var(--primary);

}

:root[data-theme="dark"] {
  color-scheme: dark;
  --primary: #FFAFA5;
  --on-primary: #620004;
  --primary-container: #89020C;
  --on-primary-container: #FFD8D3;
  --secondary: #E2BCB7;
  --on-secondary: #442724;
  --secondary-container: #5D3D3A;
  --on-secondary-container: #FFD8D3;
  --tertiary: #E3C379;
  --on-tertiary: #3E2E00;
  --tertiary-container: #5A4300;
  --on-tertiary-container: #FFDF95;
  --surface: #191110;
  --on-surface: #ECDFDD;
  --surface-variant: #55413E;
  --on-surface-variant: #D9C0BD;
  --outline: #A28A87;
  --outline-variant: #55413E;
  --surface-container-lowest: #140C0B;
  --surface-container-low: #221918;
  --surface-container: #261D1C;
  --surface-container-high: #312726;
  --surface-container-highest: #3C3231;
  --inverse-surface: #ECDFDD;
  --inverse-on-surface: #372E2C;
  --inverse-primary: #A62B27;
  --error: #F2B8B5;
  --on-error: #601410;
  --error-container: #8C1D18;
  --on-error-container: #F9DEDC;
  --elev-0: none;
  --elev-1: 0 1px 2px rgb(0 0 0 / 0.45), 0 1px 3px 1px rgb(0 0 0 / 0.25);
  --elev-2: 0 1px 2px rgb(0 0 0 / 0.45), 0 2px 6px 2px rgb(0 0 0 / 0.25);
  --elev-3: 0 1px 3px rgb(0 0 0 / 0.45), 0 4px 8px 3px rgb(0 0 0 / 0.25);
  --elev-4: 0 2px 3px rgb(0 0 0 / 0.45), 0 6px 10px 4px rgb(0 0 0 / 0.25);
  --elev-5: 0 4px 4px rgb(0 0 0 / 0.45), 0 8px 12px 6px rgb(0 0 0 / 0.25);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    color-scheme: dark;
    --primary: #FFAFA5;
    --on-primary: #620004;
    --primary-container: #89020C;
    --on-primary-container: #FFD8D3;
    --secondary: #E2BCB7;
    --on-secondary: #442724;
    --secondary-container: #5D3D3A;
    --on-secondary-container: #FFD8D3;
    --tertiary: #E3C379;
    --on-tertiary: #3E2E00;
    --tertiary-container: #5A4300;
    --on-tertiary-container: #FFDF95;
    --surface: #191110;
    --on-surface: #ECDFDD;
    --surface-variant: #55413E;
    --on-surface-variant: #D9C0BD;
    --outline: #A28A87;
    --outline-variant: #55413E;
    --surface-container-lowest: #140C0B;
    --surface-container-low: #221918;
    --surface-container: #261D1C;
    --surface-container-high: #312726;
    --surface-container-highest: #3C3231;
    --inverse-surface: #ECDFDD;
    --inverse-on-surface: #372E2C;
    --inverse-primary: #A62B27;
    --error: #F2B8B5;
    --on-error: #601410;
    --error-container: #8C1D18;
    --on-error-container: #F9DEDC;
    --elev-0: none;
    --elev-1: 0 1px 2px rgb(0 0 0 / 0.45), 0 1px 3px 1px rgb(0 0 0 / 0.25);
    --elev-2: 0 1px 2px rgb(0 0 0 / 0.45), 0 2px 6px 2px rgb(0 0 0 / 0.25);
    --elev-3: 0 1px 3px rgb(0 0 0 / 0.45), 0 4px 8px 3px rgb(0 0 0 / 0.25);
    --elev-4: 0 2px 3px rgb(0 0 0 / 0.45), 0 6px 10px 4px rgb(0 0 0 / 0.25);
    --elev-5: 0 4px 4px rgb(0 0 0 / 0.45), 0 8px 12px 6px rgb(0 0 0 / 0.25);
  }
}
`;
