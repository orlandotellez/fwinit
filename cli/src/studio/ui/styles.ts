/** Styles for the studio shell and components: Material Design 3 surfaces, shape, elevation and type. */
export const STUDIO_CSS = `
*,
*::before,
*::after {
  box-sizing: border-box;
}

* {
  margin: 0;
}

html {
  -webkit-text-size-adjust: 100%;
  height: 100%;
}

body {
  min-height: 100%;
  height: 100%;
  overflow: hidden;
  background-color: var(--surface);
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-medium);
  letter-spacing: var(--tracking-body-medium);
  font-synthesis-weight: none;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  transition:
    background-color var(--dur-medium) var(--ease-standard),
    color var(--dur-medium) var(--ease-standard);
}

svg {
  display: block;
  flex: none;
}

a {
  color: var(--primary);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  transition: color var(--dur-short) var(--ease-standard);
}

a:hover {
  text-decoration-thickness: 2px;
}

button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
}

button {
  background: none;
  border: 0;
  cursor: pointer;
}

[hidden] {
  display: none !important;
}

:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}

::selection {
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.skip {
  position: absolute;
  left: -9999px;
  top: 0;
  z-index: 60;
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--shape-full);
  background: var(--primary);
  color: var(--on-primary);
  font-family: var(--font-sans);
  font-size: var(--text-label-large);
  font-weight: 500;
}

.skip:focus {
  left: var(--space-sm);
  top: var(--space-2xs);
}

.topbar {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 50;
  height: var(--header-height);
  background: color-mix(in srgb, var(--surface-container) 92%, transparent);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid color-mix(in srgb, var(--outline-variant) 75%, transparent);
  transition:
    background-color var(--dur-medium) var(--ease-standard),
    box-shadow var(--dur-medium) var(--ease-standard);
}

.topbar__inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  grid-template-areas: "brand actions tabs";
  align-items: center;
  gap: var(--space-md);
  height: 100%;
  padding-inline: var(--space-lg);
}

.brand {
  display: inline-flex;
  grid-area: brand;
  align-items: center;
  justify-self: start;
  gap: var(--space-2xs);
  min-width: 0;
  margin-left: -8px;
  padding: 4px 8px;
  border-radius: var(--shape-m);
  color: var(--on-surface);
  text-decoration: none;
  cursor: pointer;
  flex: none;
  transition:
    background-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard);
}

.brand:hover {
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface);
  text-decoration: none;
}

.brand:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.ascii-logo {
  display: inline-flex;
  align-items: center;
  flex: none;
  color: var(--primary);
  --logo-size: 7px;
  --logo-size-md: 5.8px;
  --logo-size-sm: 4.6px;
}

.ascii-logo__art {
  margin: 0;
  color: inherit;
  font-family: var(--font-mono);
  font-size: var(--logo-size, 7px);
  line-height: 1.05;
  letter-spacing: 0;
  white-space: pre;
  user-select: none;
}

.brand__div {
  color: var(--outline);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
}

.brand__page {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-large);
  font-weight: 500;
  letter-spacing: var(--tracking-label-large);
}

.tabs {
  display: inline-flex;
  grid-area: tabs;
  align-items: center;
  justify-self: end;
  gap: 2px;
  min-width: 0;
  padding: 4px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
}

.tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2xs);
  min-height: 40px;
  padding: 0 18px;
  border-radius: var(--shape-full);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-large);
  line-height: var(--leading-label-large);
  font-weight: 500;
  letter-spacing: var(--tracking-label-large);
  white-space: nowrap;
  transition:
    background-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard);
}

.tab:hover {
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface);
}

.tab[aria-selected='true'] {
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.tab__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  padding: 0 7px;
  border-radius: var(--shape-full);
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  line-height: 18px;
}

.tab[aria-selected='true'] .tab__count {
  background: var(--primary);
  color: var(--on-primary);
}

.view-select-wrap {
  display: none;
  grid-area: select;
  min-width: 0;
}

.view-select {
  width: 100%;
  max-width: 100%;
  height: 40px;
  padding: 0 34px 0 12px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background-color: var(--surface-container-high);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none' stroke='%23a8a29e' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-label-large);
  font-weight: 500;
  letter-spacing: var(--tracking-label-large);
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}

.view-select:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.topbar__actions {
  display: flex;
  grid-area: actions;
  align-items: center;
  justify-content: flex-end;
  justify-self: end;
  gap: var(--space-2xs);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3xs);
  padding: 2px 10px;
  border: 1px solid transparent;
  border-radius: var(--shape-full);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  line-height: var(--leading-label-medium);
  letter-spacing: var(--tracking-label-medium);
  white-space: nowrap;
}

.badge--version {
  color: var(--on-surface-variant);
  background: var(--surface-container-high);
  border-color: var(--outline-variant);
}

.badge--accent {
  color: var(--on-primary-container);
  background: var(--primary-container);
}

.badge--muted {
  color: var(--on-surface-variant);
  background: var(--surface-container-highest);
}

.badge--project {
  color: var(--on-tertiary-container);
  background: var(--tertiary-container);
}

.btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2xs);
  min-height: 40px;
  padding: 0 20px;
  border: 1px solid var(--outline);
  border-radius: var(--shape-full);
  background: transparent;
  color: var(--primary);
  font-family: var(--font-sans);
  font-size: var(--text-label-large);
  line-height: var(--leading-label-large);
  font-weight: 500;
  letter-spacing: var(--tracking-label-large);
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  text-decoration: none;
  transition:
    background-color var(--dur-short) var(--ease-standard),
    border-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard),
    box-shadow var(--dur-short) var(--ease-standard);
}

.btn::before {
  content: '';
  position: absolute;
  inset: 0;
  background: currentColor;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--dur-short) var(--ease-standard);
}

.btn:hover::before {
  opacity: 0.08;
}

.btn:focus-visible::before {
  opacity: 0.1;
}

.btn:active::before {
  opacity: 0.12;
}

.btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.btn--primary {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}

.btn--primary:disabled {
  background: color-mix(in srgb, var(--on-surface) 12%, transparent);
  border-color: transparent;
  color: color-mix(in srgb, var(--on-surface) 38%, transparent);
}

.btn--sm {
  min-height: 32px;
  padding: 0 10px;
  border-radius: var(--shape-s);
  font-size: var(--text-label-medium);
  line-height: 1.2;
}

.btn--ghost {
  border-color: transparent;
  color: var(--on-surface-variant);
}

.btn--ghost:hover {
  color: var(--on-surface);
}

.btn--danger {
  border-color: color-mix(in srgb, var(--error) 32%, var(--outline-variant));
  color: var(--error);
}

.btn--danger:hover::before {
  opacity: 0.1;
}

.btn--icon {
  width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
  border-color: transparent;
  border-radius: var(--shape-full);
  background: transparent;
  color: var(--on-surface-variant);
}

.btn--icon:hover {
  color: var(--on-surface);
}

.btn[data-copied='true'] {
  border-color: transparent;
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.nav-toggle {
  display: none;
}

.nav-bars {
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  width: 18px;
  height: 18px;
}

.nav-bars span {
  display: block;
  height: 2px;
  border-radius: var(--shape-full);
  background: currentColor;
}

.drawer-scrim {
  display: none;
}

.theme-toggle .icon-sun {
  display: block;
}

.theme-toggle .icon-moon {
  display: none;
}

:root[data-theme='dark'] .theme-toggle .icon-sun {
  display: none;
}

:root[data-theme='dark'] .theme-toggle .icon-moon {
  display: block;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) .theme-toggle .icon-sun {
    display: none;
  }

  :root:not([data-theme]) .theme-toggle .icon-moon {
    display: block;
  }
}

.shell {
  padding-top: var(--header-height);
  padding-bottom: var(--statusbar-height);
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: var(--surface);
}

.view {
  display: none;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.view[data-active='true'] {
  display: grid;
}

.view--skills {
  grid-template-columns: var(--rail-width) minmax(0, 1fr) var(--toc-width);
  grid-template-rows: minmax(0, 1fr);
}

.view--specs {
  grid-template-columns: var(--rail-width) minmax(0, 1fr) var(--toc-width);
  grid-template-rows: minmax(0, 1fr);
}

.view--design {
  grid-template-columns: var(--rail-width) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}

.view--projects {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}

.rail,
.pane,
.toc {
  min-width: 0;
  min-height: 0;
  height: 100%;
}

.rail {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: var(--hairline-strong);
  background: var(--surface-container-low);
}

.rail__head {
  display: grid;
  gap: var(--space-2xs);
  min-width: 0;
  padding: var(--space-xs);
  border-bottom: var(--hairline);
}

.rail__title {
  padding-inline: var(--space-2xs);
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-title-small);
  line-height: var(--leading-title-small);
  font-weight: 600;
}

.rail__hint {
  padding-inline: var(--space-2xs);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
}

.rail__group,
.rail__section {
  display: grid;
  gap: var(--space-3xs);
  min-width: 0;
}

.rail__section {
  margin-top: var(--space-xs);
  padding-top: var(--space-xs);
  border-top: var(--hairline);
}

.rail__group[hidden] {
  display: none;
}

.rail__section-title {
  margin: 0;
  padding: 6px var(--space-xs) 2px;
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.rail__body {
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--space-3xs) var(--space-3xs) var(--space-md);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.rail__body::-webkit-scrollbar,
.pane::-webkit-scrollbar,
.toc::-webkit-scrollbar {
  width: 10px;
}

.rail__body::-webkit-scrollbar-thumb,
.pane::-webkit-scrollbar-thumb,
.toc::-webkit-scrollbar-thumb {
  border: 3px solid transparent;
  border-radius: var(--shape-full);
  background: var(--outline-variant);
  background-clip: padding-box;
}

.field {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: 0 var(--space-xs);
  border: 1px solid transparent;
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
  transition:
    background-color var(--dur-short) var(--ease-standard),
    box-shadow var(--dur-short) var(--ease-standard);
}

.field:focus-within {
  background: var(--surface-container-highest);
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}

.field svg {
  opacity: 0.85;
}

.field__input {
  flex: 1 1 0;
  width: 100%;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-medium);
}

.field__input:focus-visible {
  outline: none;
}

.field__input::placeholder {
  color: var(--on-surface-variant);
  opacity: 0.8;
}

.field kbd {
  flex: none;
  margin-left: auto;
  min-width: 24px;
  padding: 1px 6px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-xs);
  background: var(--surface-container-lowest);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  line-height: 1.4;
  text-align: center;
}

.segmented {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
  width: 100%;
  min-width: 0;
  padding: 3px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
}

.segmented button {
  min-width: 0;
  min-height: 36px;
  padding: 0 var(--space-2xs);
  border-radius: var(--shape-full);
  background: transparent;
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 500;
  letter-spacing: var(--tracking-label-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition:
    background-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard);
}

.segmented button + button {
  border-left: 0;
}

.segmented button:hover {
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface);
}

.segmented button[aria-pressed='true'] {
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.segmented--three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.group {
  margin-top: var(--space-xs);
}

.row--group {
  min-height: 34px;
}

.row--group .row__name {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.row--group .row__meta {
  padding: 1px 8px;
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  letter-spacing: 0;
}

.group__body {
  display: grid;
  gap: 2px;
  min-width: 0;
  margin-left: var(--space-2xs);
  padding-left: var(--space-2xs);
  border-left: var(--hairline);
}

.group__path {
  padding: 2px var(--space-xs) var(--space-3xs);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-2xs);
  width: 100%;
  min-width: 0;
  min-height: 34px;
  padding: 6px 10px;
  border-radius: var(--shape-m);
  color: var(--on-surface-variant);
  text-align: left;
  transition:
    color var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard);
}

.row:hover {
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface);
}

.row[aria-current='true'] {
  border-radius: var(--shape-full);
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.row__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--on-surface-variant);
  transition: color var(--dur-short) var(--ease-standard);
}

.row[aria-current='true'] .row__icon {
  color: var(--primary);
}

.row__name {
  min-width: 0;
  max-width: 100%;
  font-family: var(--font-mono);
  font-size: var(--text-code);
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row__meta {
  min-width: 0;
  max-width: 9rem;
  margin-left: auto;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  overflow: hidden;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row[aria-current='true'] .row__meta {
  color: color-mix(in srgb, var(--on-secondary-container) 78%, transparent);
}

.row--dir .row__name {
  color: var(--on-surface);
  font-weight: 500;
}

.row--file[aria-current='true'] .row__name {
  color: var(--on-secondary-container);
}

.row--skill {
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
  align-content: center;
  min-height: 46px;
  padding-block: 8px;
}

.row--skill .row__name {
  color: var(--on-surface);
  font-size: var(--text-body-medium);
  white-space: normal;
  overflow-wrap: anywhere;
  text-overflow: clip;
}

.row--skill[aria-current='true'] .row__name {
  color: var(--on-secondary-container);
}

.row--skill .row__meta {
  max-width: none;
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
  text-align: left;
}

.row--skill[aria-current='true'] .row__meta {
  color: color-mix(in srgb, var(--on-secondary-container) 78%, transparent);
}

.row--design {
  position: relative;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 8px;
  padding-left: 12px;
  border-radius: var(--shape-s);
}

.row--design .row__name {
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-body-medium);
  font-weight: 500;
}

.row--design .row__meta {
  max-width: 10rem;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
}

.row--design-project .row__meta {
  max-width: 12rem;
}

.row--design[aria-current='true'] {
  border-radius: var(--shape-s);
  background: color-mix(in srgb, var(--primary) 12%, var(--surface-container));
  color: var(--on-surface);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 18%, transparent);
}

.row--design[aria-current='true']::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 7px;
  bottom: 7px;
  width: 3px;
  border-radius: var(--shape-full);
  background: var(--primary);
}

.row--design[aria-current='true'] .row__name,
.row--design[aria-current='true'] .row__meta {
  color: var(--on-surface);
}

.row__lead {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--on-surface-variant);
}

.row--design[aria-current='true'] .row__lead {
  color: var(--primary);
}

.row__lead-dot {
  display: block;
  width: 9px;
  height: 9px;
  border-radius: var(--shape-full);
  background: var(--primary);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--outline) 32%, transparent);
}

.row__lead-dot--none {
  background: var(--outline-variant);
}

.row--design-mine .row__meta {
  max-width: 10rem;
}

.row--design-mine .row__meta-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row--empty {
  margin: var(--space-2xs) var(--space-xs);
  padding: 10px 12px;
  border-radius: var(--shape-m);
  background: var(--surface-container);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-body-small);
  line-height: var(--leading-body-small);
}

.tree {
  display: grid;
  min-width: 0;
}

.tree__children {
  min-width: 0;
  margin-left: var(--space-3xs);
  padding-left: var(--space-3xs);
  border-left: var(--hairline);
}

.tree__toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3xs);
  min-width: 0;
}

.tree__toggle .row__name {
  flex: 1 1 auto;
  min-width: 0;
}

.tree__chevron {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--on-surface-variant);
  transition: transform var(--dur-short) var(--ease-standard);
}

.tree__chevron[data-open='true'] {
  transform: rotate(90deg);
}

.pane {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--space-md) clamp(var(--space-sm), 2.5vw, var(--space-lg)) var(--space-xl);
  background: var(--surface);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.meta {
  display: grid;
  margin-top: var(--space-lg);
  padding: 4px var(--space-md);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
}

.pane[data-detail='skills'] > .meta {
  max-width: 880px;
  margin-inline: auto;
}

.meta__row {
  display: grid;
  grid-template-columns: minmax(104px, 132px) minmax(0, 1fr);
  gap: var(--space-sm);
  align-items: baseline;
  padding: var(--space-xs) 0;
  border-bottom: var(--hairline);
}

.meta__row:last-child {
  border-bottom: 0;
}

.meta__key {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.meta__value {
  min-width: 0;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.meta__value--strong {
  color: var(--on-surface);
}

.filelist {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2xs);
  max-width: 880px;
  margin-inline: auto;
  margin-bottom: var(--space-lg);
}

.filelist__item {
  max-width: 24ch;
  padding: 6px 14px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background: var(--surface-container-low);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition:
    color var(--dur-short) var(--ease-standard),
    border-color var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard);
}

.filelist__item:hover {
  background: var(--surface-container-high);
  color: var(--on-surface);
}

.filelist__item[aria-current] {
  border-color: transparent;
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.doc-plain {
  overflow-x: auto;
  padding: var(--space-sm);
  background: var(--surface-container-lowest);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-code);
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.doc-head {
  max-width: 880px;
  margin-inline: auto;
  margin-bottom: var(--space-md);
  padding-bottom: var(--space-sm);
  border-bottom: var(--hairline-strong);
}

.doc-head__path {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  overflow-wrap: anywhere;
}

.doc-head__title {
  margin-top: var(--space-3xs);
  color: var(--on-surface);
  font-size: clamp(1.5rem, 2.6vw, var(--text-headline-medium));
  font-weight: 500;
  line-height: var(--leading-headline-medium);
  letter-spacing: var(--tracking-headline-medium);
  text-wrap: balance;
}

.doc-head__stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2xs) var(--space-xs);
  margin-top: var(--space-2xs);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
}

.doc-head__stats .btn {
  min-height: 32px;
  padding: 0 12px;
  font-size: var(--text-label-medium);
}

.doc {
  min-width: 0;
  max-width: 880px;
  margin-inline: auto;
  color: var(--on-surface-variant);
  font-size: var(--text-body-large);
  line-height: var(--leading-body-large);
  letter-spacing: var(--tracking-body-large);
}

.doc > * + * {
  margin-top: var(--space-sm);
}

.doc h1,
.doc h2,
.doc h3,
.doc h4,
.doc h5,
.doc h6 {
  color: var(--on-surface);
  font-weight: 500;
  scroll-margin-top: calc(var(--header-height) + var(--space-md));
  text-wrap: balance;
}

.doc h1 {
  margin-top: var(--space-lg);
  font-size: var(--text-headline-small);
  line-height: var(--leading-headline-small);
}

.doc h2 {
  margin-top: var(--space-lg);
  padding-top: var(--space-sm);
  border-top: var(--hairline);
  font-size: var(--text-title-large);
  line-height: var(--leading-title-large);
}

.doc h3 {
  margin-top: var(--space-md);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  color: var(--on-surface);
}

.doc h4,
.doc h5,
.doc h6 {
  margin-top: var(--space-sm);
  font-size: var(--text-title-small);
  line-height: var(--leading-title-small);
  color: var(--on-surface-variant);
}

.doc strong {
  color: var(--on-surface);
  font-weight: 600;
}

.doc em {
  font-style: italic;
}

.doc del {
  color: var(--on-surface-variant);
}

.doc a {
  color: var(--primary);
  text-decoration-style: solid;
}

.doc ul,
.doc ol {
  padding-left: 1.35em;
}

.doc li + li {
  margin-top: 0.25em;
}

.doc li > ul,
.doc li > ol {
  margin-top: 0.25em;
}

.doc li::marker {
  color: var(--primary);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
}

.doc li:has(> input[type='checkbox']) {
  list-style: none;
  margin-left: -1.15em;
}

.doc input[type='checkbox'] {
  appearance: none;
  width: 16px;
  height: 16px;
  margin-right: 0.5em;
  border: 1px solid var(--outline);
  border-radius: var(--shape-xs);
  vertical-align: -2px;
}

.doc input[type='checkbox'][checked] {
  background: var(--primary);
  border-color: var(--primary);
}

.doc blockquote {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--outline-variant);
  border-left: 4px solid var(--primary);
  border-radius: var(--shape-m);
  background: var(--surface-container-low);
  color: var(--on-surface-variant);
}

.doc blockquote p + p {
  margin-top: var(--space-2xs);
}

.doc hr {
  height: 0;
  border: 0;
  border-top: var(--hairline-strong);
}

.doc code {
  padding: 0.125em 0.375em;
  border-radius: var(--shape-xs);
  background: var(--surface-container-highest);
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: 0.9em;
  overflow-wrap: anywhere;
}

.doc pre {
  max-width: 100%;
  min-width: 0;
  overflow-x: auto;
  padding: var(--space-sm);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-lowest);
  scrollbar-width: thin;
}

.doc pre code {
  padding: 0;
  border-radius: 0;
  background: none;
  color: var(--on-surface);
  font-size: var(--text-code);
  line-height: 1.6;
  overflow-wrap: normal;
  white-space: pre;
}

.doc .table-wrap {
  max-width: 100%;
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.doc table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-body-medium);
}

.doc th,
.doc td {
  min-width: 7rem;
  padding: 6px 10px;
  border: 1px solid var(--outline-variant);
  text-align: left;
  vertical-align: top;
}

.doc .table-wrap th:first-child,
.doc .table-wrap td:first-child {
  border-left: 0;
}

.doc .table-wrap th:last-child,
.doc .table-wrap td:last-child {
  border-right: 0;
}

.doc .table-wrap thead tr:first-child th {
  border-top: 0;
}

.doc .table-wrap tbody tr:last-child td {
  border-bottom: 0;
}

.doc th {
  background: var(--surface-container-high);
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  letter-spacing: 0.02em;
  font-weight: 600;
}

.doc td {
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
}

.doc .md-img {
  display: inline-flex;
  padding: 0 var(--space-3xs);
  border: 1px dashed var(--outline);
  border-radius: var(--shape-xs);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
}

.spec-image {
  display: grid;
  justify-items: center;
  width: min(100%, 880px);
  max-width: 100%;
  min-width: 0;
  margin: var(--space-md) auto 0;
  padding: var(--space-sm);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
  box-sizing: border-box;
}

.spec-image__img {
  display: block;
  max-width: 100%;
  height: auto;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-lowest);
}

.spec-image__error {
  padding: var(--space-sm);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-body-medium);
  text-align: center;
}

.design-head {
  max-width: 1200px;
  margin: 0 auto var(--space-md);
  padding-bottom: var(--space-sm);
  border-bottom: var(--hairline-strong);
}

.design-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: var(--space-md);
  max-width: 1200px;
  margin: 0 auto;
  align-items: start;
}

.design-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-width: 0;
  padding: var(--space-sm);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
  box-shadow: var(--elev-1);
  overflow: hidden;
  transition:
    border-color var(--dur-short) var(--ease-standard),
    box-shadow var(--dur-short) var(--ease-standard),
    transform var(--dur-short) var(--ease-standard);
}

.design-card:hover {
  border-color: color-mix(in srgb, var(--primary) 32%, var(--outline-variant));
  box-shadow: var(--elev-3);
}

.design-card__media {
  position: relative;
  aspect-ratio: 16 / 10;
  margin: calc(var(--space-sm) * -1) calc(var(--space-sm) * -1) 0;
  border-bottom: 1px solid var(--outline-variant);
  background: var(--surface-container);
  overflow: hidden;
  pointer-events: none;
}

.design-card__frame {
  position: absolute;
  top: 0;
  left: 0;
  width: 200%;
  height: 200%;
  border: 0;
  background: var(--surface-container-lowest);
  transform: scale(0.5);
  transform-origin: top left;
  overflow: hidden;
}

.design-card__frame::-webkit-scrollbar {
  display: none;
}

.design-card__fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 6px;
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
}

.design-card__fallback-mark {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-highest);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-title-large);
  font-weight: 600;
}

.design-card__fallback-label {
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.design-card--mine .design-card__frame {
  pointer-events: none;
}

.design-card__body {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.design-card--project {
  border-color: color-mix(in srgb, var(--tertiary) 45%, var(--outline-variant));
}

.design-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2xs);
  flex-wrap: wrap;
}

.design-card__badges {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3xs);
  flex-wrap: wrap;
}

.design-card__path {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  overflow-wrap: anywhere;
}

.design-card__dashboards {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3xs);
}

.design-chip {
  padding: 2px 8px;
  border-radius: var(--shape-full);
  background: var(--surface-container-highest);
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
}

.design-chip--muted {
  opacity: 0.6;
}

.design-hint {
  display: grid;
  gap: 4px;
  max-width: 1200px;
  margin: 0 auto var(--space-sm);
  padding: 12px 16px;
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-low);
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
}

.design-hint__title {
  margin: 0;
  color: var(--on-surface);
  font-size: var(--text-title-small);
  font-weight: 600;
}

.design-hint__note {
  margin: 0;
  color: var(--on-surface-variant);
}

.rail__empty {
  margin: 4px 0 0;
  padding: 8px 10px;
  color: var(--on-surface-variant);
  font-size: var(--text-label-medium);
}

.design-card__name {
  color: var(--on-surface);
  font-size: var(--text-title-large);
  line-height: var(--leading-title-large);
  font-weight: 500;
}

.design-card__title {
  color: var(--on-surface);
  font-size: var(--text-title-small);
  line-height: var(--leading-title-small);
  font-weight: 500;
}

.design-card__desc {
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
}

.design-card__command {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  flex-wrap: wrap;
}

.design-command {
  flex: 1 1 12rem;
  min-width: 0;
  padding: 6px 10px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-lowest);
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  overflow-x: auto;
  white-space: nowrap;
}

.design-card__command .btn,
.design-card__actions .btn,
.design-gallery__head .btn {
  min-height: 32px;
  padding: 0 12px;
  font-size: var(--text-label-medium);
}

.design-card__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2xs);
}

.design-card__date {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
}

.design-card__actions--mine {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}

.design-card__actions--mine .btn {
  min-height: 32px;
  padding: 0 9px;
  font-size: var(--text-label-small);
}

.design-card__actions--mine .btn--primary {
  width: 100%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.design-card__menu-wrap {
  position: relative;
  flex: none;
}

.design-card__actions--mine .design-card__more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  min-height: 32px;
  padding: 0;
  border: 1px solid var(--outline-variant);
  color: var(--on-surface-variant);
}

.design-card__actions--mine .design-card__more[aria-expanded='true'] {
  background: var(--surface-container-high);
  color: var(--on-surface);
}

.design-card__menu {
  position: absolute;
  right: 0;
  bottom: calc(100% + 6px);
  z-index: 20;
  display: grid;
  gap: 2px;
  min-width: 148px;
  padding: 4px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-high);
  box-shadow: var(--elev-2);
}

.design-card__menu-item {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--shape-s);
  background: transparent;
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  text-align: left;
  cursor: pointer;
}

.design-card__menu-item:hover,
.design-card__menu-item:focus-visible {
  background: var(--surface-container-highest);
}

.design-card__menu-item--danger {
  color: var(--error);
}

.design-confirm-wrap {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: var(--space-md);
}

.design-confirm__scrim {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--scrim) 45%, transparent);
}

.design-confirm {
  position: relative;
  z-index: 1;
  display: grid;
  gap: var(--space-sm);
  width: min(420px, 100%);
  padding: var(--space-md);
  border: var(--hairline-strong);
  border-radius: var(--shape-l);
  background: var(--surface-container);
  box-shadow: var(--elev-2);
}

.design-confirm__eyebrow {
  margin: 0;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  overflow-wrap: anywhere;
}

.design-confirm__title {
  margin: 0;
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  font-weight: 600;
}

.design-confirm__text {
  margin: 0;
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: 1.5;
}

.design-confirm__error {
  margin: 0;
  padding: var(--space-xs);
  border: 1px solid color-mix(in srgb, var(--error) 40%, var(--outline-variant));
  border-radius: var(--shape-s);
  background: var(--error-container);
  color: var(--on-error-container);
  font-size: var(--text-body-small);
  line-height: 1.4;
}

.design-confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2xs);
}

.design-confirm__actions .btn {
  min-height: 34px;
  padding: 0 12px;
  border-radius: var(--shape-s);
  font-size: var(--text-label-medium);
}

.design-confirm__danger {
  border-color: color-mix(in srgb, var(--error) 45%, var(--outline-variant));
  background: var(--error-container);
  color: var(--on-error-container);
}

.design-confirm__danger:hover:not(:disabled) {
  border-color: var(--error);
}

.design-chip--system {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 2px 8px;
  border: 1px solid var(--outline-variant);
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
  font-style: normal;
}

.design-chip__dot {
  display: inline-block;
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: var(--shape-full);
  background: var(--primary);
}

.design-chip__dot--none {
  background: var(--outline-variant);
}

.design-chip__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pane[data-mode='gallery'] {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.design-gallery {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  gap: var(--space-sm);
  width: 100%;
  max-width: none;
  margin-inline: 0;
  min-width: 0;
  min-height: 0;
}

.design-gallery__head {
  display: grid;
  gap: var(--space-2xs);
  min-width: 0;
}

.design-gallery__brief {
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
}

.design-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3xs);
}

.design-tabs__tab {
  padding: 6px 12px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background: transparent;
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  cursor: pointer;
}

.design-tabs__tab[aria-selected='true'] {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}

.design-gallery__viewport {
  position: relative;
  flex: 0 0 auto;
  min-width: 0;
  min-height: 480px;
  overflow: hidden;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-lowest);
}

.design-gallery__frame {
  display: block;
  width: 100%;
  height: 70vh;
  border: 0;
  background: var(--surface-container-lowest);
}

.design-gallery__loading {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  background: var(--surface-container-lowest);
}

.toc {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--space-md) var(--space-2xs) var(--space-lg);
  border-left: var(--hairline-strong);
  background: var(--surface-container-low);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.toc__title {
  padding-inline: var(--space-2xs);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toc__list {
  display: grid;
  gap: 2px;
  margin-top: var(--space-xs);
}

.toc__link {
  display: block;
  padding: 6px 10px;
  border-radius: var(--shape-full);
  color: var(--on-surface-variant);
  font-size: var(--text-label-large);
  line-height: var(--leading-label-large);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition:
    color var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard);
}

.toc__link:hover {
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface);
  text-decoration: none;
}

.toc__link[aria-current] {
  background: var(--secondary-container);
  color: var(--on-secondary-container);
  font-weight: 500;
}

.toc__link[data-level='3'] {
  padding-left: var(--space-md);
  color: var(--on-surface-variant);
  font-size: var(--text-label-medium);
}

.toc__link[data-level='4'],
.toc__link[data-level='5'],
.toc__link[data-level='6'] {
  display: none;
}

.empty {
  display: grid;
  justify-items: center;
  gap: var(--space-xs);
  max-width: 560px;
  margin: var(--space-2xl) auto;
  padding: var(--space-xl) var(--space-lg);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
  box-shadow: var(--elev-1);
  text-align: center;
}

.empty__icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: var(--space-3xs);
  border-radius: var(--shape-l);
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.empty__title {
  color: var(--on-surface);
  font-size: var(--text-title-large);
  line-height: var(--leading-title-large);
  font-weight: 500;
}

.empty__text {
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
}

.empty__path {
  width: 100%;
  margin-top: var(--space-3xs);
  padding: var(--space-2xs) var(--space-sm);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-highest);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-body-small);
  overflow-wrap: anywhere;
}

.empty__hint {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
}

.loading {
  padding: var(--space-lg) var(--space-sm);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  animation: pulse 1.6s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.45;
  }

  50% {
    opacity: 1;
  }
}

.statusbar {
  position: fixed;
  inset: auto 0 0 0;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
  height: var(--statusbar-height);
  padding-inline: var(--space-lg);
  border-top: var(--hairline-strong);
  background: var(--surface-container);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  overflow: hidden;
}

body[data-editor='true'] .statusbar {
  display: none;
}

body[data-editor='true'] .shell {
  padding-bottom: 0;
}

body[data-editor='true'] .rail,
body[data-editor='true'] .drawer-scrim {
  bottom: 0;
}

body[data-editor='true'] .drawer-scrim {
  inset: var(--header-height) 0 0 0;
}

body[data-view='projects'] .statusbar {
  display: none;
}

body[data-view='projects'] .shell {
  padding-bottom: 0;
}

body[data-view='projects'] .tabs,
body[data-view='projects'] .view-select-wrap,
body[data-view='projects'] .nav-toggle {
  display: none;
}

.statusbar__item {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.statusbar__spacer {
  flex: 1 1 0;
  min-width: 0;
}

.statusbar__dot {
  flex: none;
  color: var(--primary);
  animation: pulse 2.4s ease-in-out infinite;
}

@media (max-width: 1280px) {
  .view--specs,
  .view--skills,
  .view--design {
    grid-template-columns: var(--rail-width) minmax(0, 1fr);
  }

  .toc {
    display: none;
  }
}

@media (max-width: 1100px) {
  .ascii-logo__art {
    font-size: var(--logo-size-md, 5.8px);
  }
}

@media (max-width: 820px) {
  .shell {
    padding-inline: 0;
    padding-bottom: 0;
  }

  .topbar__inner {
    padding-inline: var(--space-sm);
  }

  .statusbar {
    display: none;
  }

  .topbar__inner {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: "select actions";
    gap: var(--space-2xs);
  }

  .brand,
  .tabs {
    display: none;
  }

  .view-select-wrap {
    display: block;
  }

  .nav-toggle {
    display: inline-flex;
  }

  .view--skills,
  .view--specs,
  .view--design {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }

  .rail {
    position: fixed;
    top: var(--header-height);
    bottom: 0;
    left: 0;
    z-index: 45;
    width: min(86vw, 340px);
    transform: translateX(-100%);
    transition: transform var(--dur-medium) var(--ease-emphasized);
    border-bottom: 0;
    box-shadow: var(--elev-3);
  }

  body[data-drawer='open'] .view[data-active='true'] .rail {
    transform: translateX(0);
  }

  body[data-drawer='open'] .drawer-scrim {
    display: block;
    position: fixed;
    inset: var(--header-height) 0 0 0;
    z-index: 44;
    background: color-mix(in srgb, var(--scrim) 45%, transparent);
  }

  .pane {
    padding: var(--space-md) var(--space-sm) var(--space-xl);
  }

}

@media (max-width: 640px) {
  .ascii-logo__art {
    font-size: var(--logo-size-sm, 4.6px);
  }
}

@media (max-width: 520px) {
  .meta__row {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }

  .topbar__inner {
    gap: var(--space-2xs);
  }

  .tab {
    padding: 0 10px;
    font-size: var(--text-label-medium);
  }

  .brand .badge--version {
    display: none;
  }

  .btn--icon {
    width: 40px;
    height: 40px;
    min-height: 40px;
  }
}

@media (max-width: 430px) {
  .tab__count,
  .statusbar [data-status-counts] {
    display: none;
  }

  .tabs {
    gap: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

.design-mode-switch {
  width: 100%;
  padding: 3px;
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
}

.design-mode-switch button {
  min-height: 32px;
  font-weight: 600;
}

.design-mode-switch button[aria-pressed='true'] {
  background: var(--surface-container-lowest);
  color: var(--primary);
  box-shadow: var(--elev-1);
}

.design-mine {
  display: grid;
  gap: var(--space-sm);
  max-width: 1200px;
  margin: 0 auto var(--space-md);
  padding: var(--space-md);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
  box-shadow: var(--elev-1);
}

.design-mine__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.design-mine__heading {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.design-mine__title-row {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  flex-wrap: wrap;
}

.design-mine__title {
  color: var(--on-surface);
  font-size: var(--text-title-large);
  line-height: var(--leading-title-large);
  font-weight: 500;
}

.design-mine__count {
  font-family: var(--font-mono);
}

.design-mine__hint {
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
}

.design-mine__empty {
  display: grid;
  justify-items: center;
  gap: var(--space-xs);
  padding: var(--space-xl) var(--space-md);
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-lowest);
  color: var(--on-surface-variant);
  text-align: center;
}

.design-mine__empty-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: var(--shape-l);
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.design-mine__empty-title {
  color: var(--on-surface);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  font-weight: 600;
}

.design-mine__empty-text {
  max-width: 46ch;
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: 1.45;
}

.design-mine__error,
.design-new-form__error,
.design-assets__error {
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--error) 40%, var(--outline-variant));
  border-radius: var(--shape-s);
  background: var(--error-container);
  color: var(--on-error-container);
  font-size: var(--text-body-small);
  line-height: 1.4;
}

.design-mine__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: var(--space-sm);
  align-items: stretch;
}

.design-card--mine {
  gap: 0;
  height: 100%;
  padding: 0;
  background: var(--surface-container-lowest);
}

.design-card--mine:hover {
  transform: translateY(-2px);
}

.design-card--mine .design-card__media {
  margin: 0;
  border-bottom: 1px solid var(--outline-variant);
  border-radius: 0;
}

.design-card--mine .design-card__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 8px;
  padding: var(--space-sm);
}

.design-card--mine .design-card__head {
  align-items: flex-start;
}

.design-card--mine .design-card__name {
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
}

.design-card--mine .design-card__actions {
  margin-top: auto;
}

.design-card__delete {
  color: var(--error);
}

.design-card__delete:hover {
  color: var(--error);
}

.projects-pane {
  display: grid;
  align-content: start;
  gap: var(--space-md);
  height: 100%;
  min-width: 0;
  overflow-y: auto;
  padding: var(--space-md);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.projects-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
  padding-bottom: var(--space-sm);
  border-bottom: var(--hairline);
}

.projects-head__heading {
  display: grid;
  gap: var(--space-3xs);
  min-width: 0;
}

.projects-head__actions {
  display: flex;
  gap: var(--space-2xs);
  flex-wrap: wrap;
}

.projects-title {
  color: var(--on-surface);
  font-size: var(--text-headline-medium);
  line-height: var(--leading-headline-medium);
  font-weight: 500;
}

.projects-subtitle {
  max-width: 70ch;
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
}

.projects-error {
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--error) 40%, var(--outline-variant));
  border-radius: var(--shape-s);
  background: var(--error-container);
  color: var(--on-error-container);
  font-size: var(--text-body-small);
  line-height: 1.4;
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: var(--space-sm);
  align-items: stretch;
}

.projects-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-width: 0;
  padding: var(--space-md);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
  box-shadow: var(--elev-1);
  transition:
    border-color var(--dur-short) var(--ease-standard),
    box-shadow var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard);
}

.projects-card:hover,
.projects-card:focus-within {
  border-color: color-mix(in srgb, var(--primary) 36%, var(--outline-variant));
  background: var(--surface-container);
  box-shadow: var(--elev-3);
}

.projects-card[aria-current='true'] {
  border-color: color-mix(in srgb, var(--primary) 50%, var(--outline-variant));
  background: var(--surface-container);
}

.projects-card__open {
  display: grid;
  gap: var(--space-2xs);
  width: 100%;
  min-width: 0;
  padding: 0;
  text-align: left;
  color: inherit;
  cursor: pointer;
  border-radius: var(--shape-s);
}

.projects-card__open:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 4px;
}

.projects-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2xs);
  min-width: 0;
}

.projects-card__name {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--on-surface);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  font-weight: 600;
  overflow-wrap: anywhere;
}

.projects-card__head .badge {
  flex: none;
  align-self: flex-start;
}

.projects-card__path {
  display: block;
  max-width: 100%;
  overflow: hidden;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.projects-card__meta {
  color: color-mix(in srgb, var(--on-surface-variant) 82%, transparent);
  font-size: var(--text-label-medium);
}

.projects-card__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-2xs);
  margin-top: auto;
  padding-top: var(--space-2xs);
  border-top: var(--hairline);
}

.projects-card__remove {
  color: var(--on-surface-variant);
}

.projects-card__remove:hover {
  border-color: color-mix(in srgb, var(--error) 35%, var(--outline-variant));
  background: color-mix(in srgb, var(--error) 10%, transparent);
  color: var(--error);
}

.projects-empty {
  display: grid;
  justify-items: center;
  gap: var(--space-sm);
  width: 100%;
  max-width: 560px;
  margin-inline: auto;
  padding: var(--space-xl) var(--space-lg);
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
  text-align: center;
}

.projects-empty__title {
  color: var(--on-surface);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  font-weight: 600;
}

.projects-empty__text {
  max-width: 46ch;
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
}

.projects-empty__actions {
  display: flex;
  gap: var(--space-2xs);
  flex-wrap: wrap;
  justify-content: center;
}

.projects-form {
  grid-template-columns: minmax(0, 1fr);
}

.projects-field-row {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  min-width: 0;
}

.projects-field-row .design-input {
  flex: 1 1 0;
  min-width: 0;
}

.projects-pick {
  flex: none;
}

.wizard-counter {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.wizard-question {
  color: var(--on-surface);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  font-weight: 600;
  overflow-wrap: anywhere;
}

.wizard-help {
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: 1.45;
}

.wizard-options,
.wizard-checkboxes {
  display: grid;
  gap: var(--space-2xs);
  min-width: 0;
}

.wizard-option {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2xs);
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-high);
  color: var(--on-surface);
  cursor: pointer;
  transition:
    border-color var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard);
}

.wizard-option:hover {
  border-color: color-mix(in srgb, var(--primary) 32%, var(--outline-variant));
}

.wizard-option.is-selected {
  border-color: color-mix(in srgb, var(--primary) 55%, var(--outline-variant));
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.wizard-option:focus-within {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}

.wizard-option__input {
  flex: none;
  margin-top: 2px;
  accent-color: var(--primary);
}

.wizard-option__body {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.wizard-option__label {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: var(--text-body-medium);
  font-weight: 600;
  overflow-wrap: anywhere;
}

.wizard-option__default {
  padding: 1px 6px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
  font-weight: 500;
}

.wizard-option__hint {
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
  line-height: 1.4;
}

.wizard-confirm {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2xs);
}

.wizard-confirm__option {
  min-height: 40px;
  padding: 8px 12px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-high);
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-body-medium);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard);
}

.wizard-confirm__option:hover {
  border-color: color-mix(in srgb, var(--primary) 32%, var(--outline-variant));
}

.wizard-confirm__option.is-selected {
  border-color: color-mix(in srgb, var(--primary) 55%, var(--outline-variant));
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.wizard-confirm__option:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}

.wizard-input {
  min-width: 0;
}

.wizard-summary-wrap {
  display: grid;
  gap: var(--space-sm);
  min-width: 0;
}

.wizard-summary {
  display: grid;
  margin: 0;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-high);
  overflow: hidden;
}

.wizard-summary__row {
  display: grid;
  grid-template-columns: minmax(0, 132px) minmax(0, 1fr);
  gap: var(--space-2xs);
  padding: 8px 12px;
  border-top: 1px solid var(--outline-variant);
}

.wizard-summary__row:first-child {
  border-top: 0;
}

.wizard-summary__term {
  min-width: 0;
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}

.wizard-summary__desc {
  min-width: 0;
  margin: 0;
  color: var(--on-surface);
  font-size: var(--text-body-small);
  overflow-wrap: anywhere;
}

.wizard-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  flex-wrap: wrap;
}

.wizard-actions .btn--primary {
  margin-left: auto;
}

@media (max-width: 560px) {
  .wizard-summary__row {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }

  .wizard-actions .btn {
    flex: 1 1 auto;
  }

  .wizard-actions .btn--primary {
    margin-left: 0;
  }
}

.design-picker {
  display: grid;
  gap: var(--space-md);
  max-width: 1200px;
  margin: 0 auto;
}

.design-picker__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
  padding-bottom: var(--space-sm);
  border-bottom: var(--hairline);
}

.design-picker__heading {
  display: grid;
  gap: var(--space-3xs);
  min-width: 0;
}

.design-picker__title {
  color: var(--on-surface);
  font-size: var(--text-headline-medium);
  line-height: var(--leading-headline-medium);
  font-weight: 500;
}

.design-picker__subtitle {
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
}

.design-picker__empty {
  margin: 0;
}

.design-picker__form {
  max-width: 760px;
}

.design-picker__grid {
  align-items: stretch;
}

.design-picker__back {
  display: flex;
  justify-content: center;
  margin-top: var(--space-sm);
}

.design-system-section {
  display: grid;
  gap: var(--space-sm);
  width: 100%;
  margin: 0 0 var(--space-md);
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.design-section__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
  padding-bottom: var(--space-xs);
  border-bottom: var(--hairline);
}

.design-section__heading {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.design-section__title {
  color: var(--on-surface);
  font-size: var(--text-title-large);
  line-height: var(--leading-title-large);
  font-weight: 500;
}

.design-section__subtitle {
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
}

.design-system-section__body {
  min-width: 0;
}

.design-drawer-wrap {
  position: fixed;
  inset: 0;
  z-index: 60;
}

.design-drawer__scrim {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--scrim) 45%, transparent);
}

.design-drawer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(420px, 92vw);
  padding: var(--space-md);
  overflow-y: auto;
  border-left: var(--hairline-strong);
  background: var(--surface-container);
  box-shadow: var(--elev-2);
  animation: design-drawer-in var(--dur-medium) var(--ease-emphasized);
}

.design-drawer .design-new-form {
  grid-template-columns: minmax(0, 1fr);
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}

@keyframes design-drawer-in {
  from {
    transform: translateX(100%);
  }

  to {
    transform: translateX(0);
  }
}

.design-new-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  gap: var(--space-sm);
  align-items: end;
  padding: var(--space-sm);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container);
  box-shadow: var(--elev-1);
}

.design-new-form__title {
  grid-column: 1 / -1;
  color: var(--on-surface);
  font-size: var(--text-title-small);
  line-height: var(--leading-title-small);
  font-weight: 600;
}

.design-new-form__actions {
  display: flex;
  gap: var(--space-2xs);
  align-items: center;
}

.design-new-form__error {
  grid-column: 1 / -1;
}

.design-field {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.design-field__label {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.design-field__hint {
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
}

.design-system-control {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.design-system-swatch {
  width: 18px;
  height: 18px;
  border-radius: var(--shape-full);
}

.design-input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 34px;
  padding: 6px 10px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-lowest);
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-body-small);
  line-height: 1.35;
}

textarea.design-input {
  resize: vertical;
  min-height: 66px;
}

.design-input:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}

.projects-select {
  padding-right: 30px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background-color: var(--surface-container-high);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none' stroke='%23a8a29e' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  color: var(--on-surface);
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}

.projects-select option {
  background-color: var(--surface-container-high);
  color: var(--on-surface);
}

.projects-select:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}

.view--design[data-design-mode='editor'][data-design-stage='editor'] {
  grid-template-columns: minmax(0, 1fr);
}

.view--design[data-design-mode='editor'][data-design-stage='editor'] > .rail,
.view--design[data-design-mode='editor'][data-design-stage='editor'] > .pane {
  display: none;
}

.design-editor {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  background: var(--surface);
}

.design-editor__toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-2xs);
  min-width: 0;
  padding: var(--space-2xs) var(--space-sm);
  border-bottom: var(--hairline-strong);
  background: var(--surface-container-low);
}

.design-editor__toolbar-group {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  min-width: 0;
}

.design-editor__toolbar-group--left {
  justify-self: start;
}

.design-editor__toolbar-group--center {
  justify-self: center;
  padding-inline: var(--space-2xs);
  border-left: var(--hairline);
  border-right: var(--hairline);
}

.design-editor__toolbar-group--right {
  justify-self: end;
}

.design-editor__name-field {
  display: inline-flex;
  min-width: 0;
}

.design-editor__name {
  width: min(220px, 22vw);
}

.design-editor__select {
  width: min(190px, 20vw);
}

.design-editor__system-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.design-editor__toolbar-label {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  white-space: nowrap;
}

.design-editor__system-chip {
  max-width: 150px;
  border-radius: var(--shape-s);
}

.design-editor__toolbar .btn,
.design-mine .btn,
.design-new-form .btn {
  min-height: 34px;
  padding: 0 12px;
  border-radius: var(--shape-s);
  font-size: var(--text-label-medium);
}

.design-editor__toolbar .design-input,
.design-editor__toolbar .btn {
  height: 34px;
  min-height: 34px;
}

.design-editor__back {
  width: 34px;
  padding: 0;
  justify-content: center;
}

.design-editor__btn-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.design-editor__icon-btn {
  width: 34px;
  height: 34px;
  min-height: 34px;
  padding: 0;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-lowest);
  color: var(--on-surface-variant);
}

.design-editor__icon-btn:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary);
}

.design-editor__viewport {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-high);
}

.design-editor__viewport-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 0 9px;
  border-radius: var(--shape-xs);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard);
}

.design-editor__viewport-btn:hover {
  color: var(--on-surface);
}

.design-editor__viewport-btn[aria-pressed='true'] {
  background: var(--primary-container);
  color: var(--on-primary-container);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 30%, transparent);
  font-weight: 600;
}

.design-editor__viewport-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.design-editor__save {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background: var(--surface-container-lowest);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  white-space: nowrap;
}

.design-editor__save::before {
  content: '';
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: var(--shape-full);
  background: var(--outline);
}

.design-editor__save[data-state='saving'] {
  color: var(--on-surface-variant);
}

.design-editor__save[data-state='saving']::before {
  background: var(--tertiary);
  animation: pulse 1.2s ease-in-out infinite;
}

.design-editor__save[data-state='error'] {
  border-color: color-mix(in srgb, var(--error) 45%, var(--outline-variant));
  color: var(--error);
}

.design-editor__save[data-state='error']::before {
  background: var(--error);
}

.design-editor__save-error {
  color: var(--error);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.design-editor__body {
  display: grid;
  grid-template-columns: minmax(220px, 260px) minmax(0, 1fr);
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}

.design-editor[data-left-collapsed='true'] .design-editor__body {
  grid-template-columns: 34px minmax(0, 1fr);
}

.design-editor[data-left-collapsed='true'] .design-editor__left {
  display: flex;
  justify-content: center;
  padding: 6px 2px;
}

.design-editor__panel-toggle {
  flex: none;
  width: 26px;
  min-width: 26px;
  min-height: 30px;
  padding: 0;
  color: var(--on-surface-variant);
  font-size: 18px;
  line-height: 1;
}

.design-editor__panel-toggle:hover {
  color: var(--primary);
}

.design-editor__panel {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--surface-container-low);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.design-editor__left {
  border-right: var(--hairline-strong);
}

.design-editor__left-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-sm) 0;
}

.design-editor__left-title {
  margin: 0;
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-title-small);
  font-weight: 600;
}

.design-editor__tabs {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  gap: 2px;
  padding: 6px;
  border-bottom: var(--hairline);
  background: var(--surface-container-low);
}

.design-editor__left-modes {
  z-index: 4;
}

.design-editor__subtabs {
  position: static;
}

.design-screens-panel {
  gap: var(--space-sm);
}

.design-screens__add {
  justify-self: start;
}

.design-screens__group {
  display: grid;
  gap: 2px;
}

.design-screens__group-title {
  padding: 4px 8px;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.design-screen-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: var(--shape-s);
  background: transparent;
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  text-align: left;
  cursor: pointer;
}

.design-screen-row:hover {
  background: color-mix(in srgb, var(--on-surface) 6%, transparent);
  color: var(--on-surface);
}

.design-screen-row[aria-current='true'] {
  border-color: var(--primary);
  background: var(--primary-container);
  color: var(--on-primary-container);
  font-weight: 600;
}

.design-screen-row__mark {
  flex: none;
  font-family: var(--font-mono);
  opacity: 0.7;
}

.design-screen-row__name {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.design-screen-row__count {
  flex: none;
  color: inherit;
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  opacity: 0.65;
}

.design-editor__tab {
  flex: 1 1 0;
  min-width: 0;
  min-height: 32px;
  padding: 0 8px;
  border-radius: var(--shape-full);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard);
}

.design-editor__tab:hover {
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface);
}

.design-editor__tab[aria-selected='true'] {
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.design-panel {
  display: grid;
  gap: var(--space-xs);
  padding: var(--space-sm);
  min-width: 0;
}

.design-panel__title {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.design-panel__hint,
.design-inspector__empty,
.design-assets__empty {
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: 1.45;
}

.design-panel__empty {
  padding: var(--space-sm);
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container);
  text-align: center;
}

.design-add-group {
  display: grid;
  gap: 6px;
}

.design-add-group__title {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.design-add-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.design-add-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  min-height: 36px;
  padding: 6px 9px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-lowest);
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard);
}

.design-add-btn__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--on-surface-variant);
}

.design-add-btn__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.design-add-btn:hover {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary-container) 42%, transparent);
  color: var(--on-surface);
}

.design-add-btn:hover .design-add-btn__icon {
  color: var(--primary);
}

.design-add-btn:active {
  transform: translateY(1px);
}

.design-layers {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.design-layer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px;
  min-width: 0;
  min-height: 34px;
  padding: 2px 4px;
  border-radius: var(--shape-s);
  transition: background-color var(--dur-short) var(--ease-standard);
}

.design-layer--nested {
  border-left: 2px solid color-mix(in srgb, var(--outline-variant) 80%, transparent);
  border-radius: 0 var(--shape-s) var(--shape-s) 0;
}

.design-layer:hover {
  background: color-mix(in srgb, var(--on-surface) 6%, transparent);
}

.design-layer[data-active='true'] {
  background: var(--secondary-container);
}

.design-layer__select {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 5px;
  border-radius: var(--shape-s);
  color: var(--on-surface);
  text-align: left;
  cursor: pointer;
}

.design-layer[data-active='true'] .design-layer__select {
  color: var(--on-secondary-container);
}

.design-layer__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--on-surface-variant);
}

.design-layer[data-active='true'] .design-layer__icon {
  color: var(--on-secondary-container);
}

.design-layer__type {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
}

.design-layer[data-active='true'] .design-layer__type {
  color: color-mix(in srgb, var(--on-secondary-container) 75%, transparent);
}

.design-layer__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-label-medium);
}

.design-layer__actions {
  display: inline-flex;
  align-items: center;
  gap: 1px;
}

.design-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--shape-xs);
  color: var(--on-surface-variant);
  font-size: 12px;
  cursor: pointer;
}

.design-icon-btn:hover:not(:disabled) {
  background: var(--surface-container-highest);
  color: var(--on-surface);
}

.design-icon-btn--danger:hover:not(:disabled) {
  color: var(--error);
}

.design-icon-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.design-assets__dropzone {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: var(--space-sm);
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container);
  color: var(--on-surface-variant);
  text-align: center;
  cursor: pointer;
  transition:
    border-color var(--dur-short) var(--ease-standard),
    background-color var(--dur-short) var(--ease-standard),
    color var(--dur-short) var(--ease-standard);
}

.design-assets__dropzone:hover,
.design-assets__dropzone:focus-within {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary-container) 30%, var(--surface-container));
  color: var(--on-surface);
}

.design-assets__dropzone-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
}

.design-assets__dropzone-title {
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-label-large);
  font-weight: 500;
}

.design-assets__dropzone-hint {
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
}

.design-assets__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
}

.design-assets__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: var(--space-2xs);
}

.design-asset {
  display: grid;
  gap: 5px;
  min-width: 0;
  padding: 6px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-lowest);
}

.design-asset__thumb {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  border-radius: var(--shape-xs);
  background: var(--surface-container-high);
}

.design-asset__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--on-surface-variant);
}

.design-asset__actions {
  display: flex;
  gap: 3px;
  flex-wrap: wrap;
}

.design-asset__actions .btn {
  min-height: 24px;
  padding: 0 6px;
  font-size: 10px;
}

.design-assets__empty {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: var(--space-md) var(--space-sm);
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container);
  text-align: center;
}

.design-assets__empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: var(--shape-m);
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
}

.design-assets__empty-text {
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: 1.45;
}

.design-editor__canvas-area {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  padding: var(--space-lg);
  background: var(--surface-container-high);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.design-editor__canvas-area::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

.design-editor__canvas-area::-webkit-scrollbar-track {
  background: transparent;
}

.design-editor__canvas-area::-webkit-scrollbar-button {
  display: none;
}

.design-editor__canvas-area::-webkit-scrollbar-thumb {
  border: 3px solid transparent;
  border-radius: var(--shape-full);
  background: var(--outline-variant);
  background-clip: padding-box;
}

.design-editor__canvas-area::-webkit-scrollbar-thumb:hover {
  background: var(--outline);
  background-clip: padding-box;
}

.design-canvas__frame {
  flex: 0 0 auto;
  width: 100%;
  height: 100%;
  min-height: 560px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-lowest);
  box-shadow: var(--elev-3);
  overflow: hidden;
  transition:
    width var(--dur-medium) var(--ease-emphasized),
    border-radius var(--dur-medium) var(--ease-emphasized),
    box-shadow var(--dur-medium) var(--ease-emphasized);
}

.design-canvas__iframe {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 560px;
  border: 0;
  background: var(--surface-container-lowest);
}

.design-canvas__frame[data-viewport='desktop'] {
  width: 100%;
  border-radius: var(--shape-l);
  box-shadow: var(--elev-2);
}

.design-canvas__frame[data-viewport='tablet'] {
  width: 768px;
  max-width: 100%;
  border-radius: var(--shape-xl);
  box-shadow: var(--elev-3);
}

.design-canvas__frame[data-viewport='mobile'] {
  width: 390px;
  max-width: 100%;
  border-radius: var(--shape-xl);
  box-shadow: var(--elev-4);
}

.design-canvas__empty {
  display: grid;
  justify-items: center;
  gap: var(--space-2xs);
  margin: var(--space-lg);
  padding: var(--space-2xl) var(--space-md);
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
  color: var(--on-surface-variant);
  text-align: center;
}

.design-canvas__empty-icon {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: var(--shape-l);
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.design-canvas__empty-title {
  color: var(--on-surface);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  font-weight: 600;
}

.design-canvas__empty-hint {
  max-width: 44ch;
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: 1.45;
}

.design-canvas__empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-top: 4px;
}

.design-canvas__empty-actions .btn {
  min-height: 32px;
  padding: 0 12px;
  border-radius: var(--shape-s);
  font-size: var(--text-label-medium);
}

.design-canvas__frame .fw-canvas-scope {
  min-height: 320px;
}

.design-canvas__frame .fw-block {
  position: relative;
  cursor: pointer;
}

.design-canvas__frame .fw-block:hover {
  outline: 1px dashed var(--outline);
  outline-offset: 2px;
}

.design-canvas__frame .fw-block[data-selected='true'] {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}

.design-inspector {
  display: grid;
  align-content: start;
  gap: var(--space-xs);
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--space-sm);
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
}

.design-inspector--empty {
  align-content: center;
  justify-items: center;
  gap: var(--space-2xs);
  color: var(--on-surface-variant);
  text-align: center;
}

.design-inspector__empty-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: var(--shape-l);
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
}

.design-inspector__empty-title {
  color: var(--on-surface);
  font-size: var(--text-title-small);
  line-height: var(--leading-title-small);
  font-weight: 600;
}

.design-inspector__block {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2xs);
  padding-bottom: var(--space-2xs);
  border-bottom: var(--hairline);
}

.design-inspector__block-title {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.design-inspector__block-type {
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-title-small);
  line-height: var(--leading-title-small);
  font-weight: 600;
}

.design-inspector__block-badge {
  font-size: 10px;
}

.design-inspector__block-id {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.design-inspector__group {
  display: grid;
  gap: 8px;
  padding: var(--space-xs);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-lowest);
}

.design-inspector__group-title {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.design-inspector .design-input {
  min-height: 32px;
  padding: 4px 8px;
  font-size: var(--text-label-medium);
}

.design-inspector .design-field__label {
  font-size: 10px;
}

.design-color-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 6px;
  align-items: center;
}

.design-swatch {
  width: 22px;
  height: 22px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-xs);
  background: transparent;
}

@media (prefers-reduced-motion: reduce) {
  .design-drawer {
    animation: none;
  }
}

@media (max-width: 1100px) {
  .design-editor__body {
    grid-template-columns: minmax(190px, 220px) minmax(0, 1fr);
  }

  .design-new-form {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .design-new-form__actions {
    grid-column: 1 / -1;
  }

  .design-editor__toolbar {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .design-editor__toolbar-group--center {
    grid-column: 1 / -1;
    grid-row: 2;
    justify-self: stretch;
    justify-content: space-between;
    padding-inline: 0;
    padding-top: 6px;
    border-left: 0;
    border-right: 0;
    border-top: var(--hairline);
  }
}

@media (max-width: 820px) {
  body[data-editor='true'][data-drawer='open'] .drawer-scrim {
    bottom: 0;
  }

  .design-editor__body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }

  .design-editor[data-left-collapsed='true'] .design-editor__body {
    grid-template-columns: minmax(0, 1fr);
  }

  .design-editor__panel {
    overflow-y: auto;
  }

  .design-editor__tabs {
    position: static;
  }

  .design-editor__left {
    position: fixed;
    top: var(--header-height);
    bottom: 0;
    left: 0;
    z-index: 45;
    display: flex;
    flex-direction: column;
    width: min(86vw, 340px);
    border-right: 0;
    border-bottom: 0;
    box-shadow: var(--elev-3);
    transform: translateX(-100%);
    transition: transform var(--dur-medium) var(--ease-emphasized);
  }

  .design-editor[data-left-collapsed='true'] .design-editor__left {
    display: flex;
    justify-content: flex-start;
    padding: 0;
  }

  body[data-drawer='open'] .design-editor__left {
    transform: translateX(0);
  }

  .design-editor__toolbar-group--left {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
  }

  .design-editor__back {
    flex: none;
  }

  .design-editor__name-field {
    display: block;
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .design-editor__title {
    font-size: var(--text-title-small);
    font-weight: 600;
  }

  .design-editor__system-chip {
    display: none;
  }

  .design-editor__save {
    flex: none;
    justify-content: center;
    width: 26px;
    min-width: 26px;
    padding: 0;
  }

  .design-editor__save-label {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
    border: 0;
  }

  .design-mine {
    padding: var(--space-sm);
  }

  .design-card__actions--mine {
    grid-template-columns: minmax(0, 1fr) auto;
  }
}
`;
