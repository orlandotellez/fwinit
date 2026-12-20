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
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--space-md);
  height: 100%;
  padding-inline: var(--space-lg);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2xs);
  min-width: 0;
  color: var(--on-surface);
  text-decoration: none;
  flex: none;
}

.brand:hover {
  color: var(--on-surface);
  text-decoration: none;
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
  align-items: center;
  justify-self: center;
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

.topbar__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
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
  grid-template-columns: var(--rail-width) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}

.view--specs {
  grid-template-columns: var(--rail-width) minmax(0, 1fr) var(--toc-width);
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

.rail__body {
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--space-3xs) var(--space-3xs) var(--space-md);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.rail__body::-webkit-scrollbar,
.rail__runs::-webkit-scrollbar,
.pane::-webkit-scrollbar,
.run-stream__body::-webkit-scrollbar,
.run-stream__raw::-webkit-scrollbar,
.run-rail::-webkit-scrollbar,
.reader__body::-webkit-scrollbar,
.toc::-webkit-scrollbar {
  width: 10px;
}

.rail__body::-webkit-scrollbar-thumb,
.rail__runs::-webkit-scrollbar-thumb,
.pane::-webkit-scrollbar-thumb,
.run-stream__body::-webkit-scrollbar-thumb,
.run-stream__raw::-webkit-scrollbar-thumb,
.run-rail::-webkit-scrollbar-thumb,
.reader__body::-webkit-scrollbar-thumb,
.toc::-webkit-scrollbar-thumb {
  border: 3px solid transparent;
  border-radius: var(--shape-full);
  background: var(--outline-variant);
  background-clip: padding-box;
}

.rail__runs {
  max-height: 38%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--space-2xs);
  border-top: var(--hairline-strong);
  background: var(--surface-container-low);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.rail__title {
  margin: 0;
  padding: var(--space-2xs) var(--space-xs);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.rail__runs .row--empty {
  padding: var(--space-3xs) var(--space-xs);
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

.group__head {
  display: flex;
  align-items: baseline;
  gap: var(--space-2xs);
  width: 100%;
  padding: var(--space-2xs) var(--space-xs);
  border-radius: var(--shape-m);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-align: left;
  transition: background-color var(--dur-short) var(--ease-standard);
}

.group__head:hover {
  background: color-mix(in srgb, var(--on-surface) 8%, transparent);
  color: var(--on-surface);
}

.group__count {
  margin-left: auto;
  padding: 1px 8px;
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  letter-spacing: 0;
}

.group__path {
  padding: 0 var(--space-xs) var(--space-3xs);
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

.detail__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2xs);
  margin-top: var(--space-sm);
}

.meta {
  display: grid;
  margin-top: var(--space-lg);
  padding: 4px var(--space-md);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container-low);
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

.install {
  margin-top: var(--space-lg);
  padding: var(--space-lg);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-l);
  background: var(--surface-container);
  box-shadow: var(--elev-1);
}

.install__title {
  margin: 0;
  color: var(--on-surface);
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
  font-weight: 500;
  letter-spacing: var(--tracking-title-medium);
}

.install__status {
  margin-top: var(--space-2xs);
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-medium);
}

.install__note {
  margin-top: var(--space-3xs);
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: var(--leading-body-small);
}

.install__error {
  margin-top: var(--space-2xs);
  color: var(--error);
  font-size: var(--text-body-medium);
}

.install .meta {
  margin-top: var(--space-sm);
  border-color: transparent;
  background: var(--surface-container-highest);
}

.run__input {
  width: 100%;
  min-height: 4.5rem;
  padding: var(--space-xs) var(--space-sm);
  resize: vertical;
  color: var(--on-surface);
  background: var(--surface-container-highest);
  border: 1px solid transparent;
  border-bottom: 2px solid var(--outline);
  border-radius: var(--shape-m) var(--shape-m) var(--shape-xs) var(--shape-xs);
  font-family: var(--font-sans);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
  transition:
    background-color var(--dur-short) var(--ease-standard),
    border-color var(--dur-short) var(--ease-standard);
}

.run__input:hover {
  background: color-mix(in srgb, var(--surface-container-highest) 88%, var(--on-surface));
}

.run__input:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 1px;
  border-bottom-color: var(--primary);
}

.run__input:disabled {
  color: color-mix(in srgb, var(--on-surface) 38%, transparent);
  background: color-mix(in srgb, var(--on-surface) 6%, transparent);
  cursor: not-allowed;
}

.run__input--model {
  min-height: 44px;
  padding: 0 var(--space-sm);
  border: 1px solid var(--outline);
  border-radius: var(--shape-m);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  resize: none;
}

.run__history-list {
  display: grid;
  gap: var(--space-3xs);
  margin-top: var(--space-2xs);
}

.run__history-list .row {
  padding: 8px 10px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container);
}

.run__history-list .row[aria-current='true'] {
  border-color: transparent;
  background: var(--secondary-container);
}

.run-block__actions:empty {
  display: none;
}

.row__run {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3xs);
}

.row__run .btn {
  margin-right: var(--space-3xs);
  min-height: 32px;
  padding: 0 12px;
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
}

.run__output {
  max-height: 280px;
  margin-top: var(--space-2xs);
  padding: var(--space-2xs);
  overflow-y: auto;
  background: var(--surface-container-lowest);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.run__placeholder {
  margin: 0;
  color: var(--on-surface-variant);
}

.run__line {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  gap: var(--space-2xs);
  padding: 2px 0;
}

.run__line + .run__line {
  border-top: var(--hairline);
}

.run__n {
  color: var(--on-surface-variant);
  text-align: right;
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.run__text {
  color: var(--on-surface-variant);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.run__line[data-kind='text'] .run__text {
  color: var(--on-surface);
}

.run__line[data-kind='tool'] .run__text {
  color: var(--syn-function);
}

.run__line[data-kind='status'] .run__text {
  color: var(--on-surface-variant);
}

.run__line[data-kind='raw'] .run__text {
  color: var(--syn-comment);
}

.pane[data-detail='skills'] {
  container-type: inline-size;
  container-name: studio-pane;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  padding: 0;
}

.pane[data-detail='skills'] > * {
  flex: none;
  max-width: 880px;
  margin-inline: auto;
  padding-inline: var(--space-lg);
}

.pane[data-detail='skills'] > .run-panel,
.pane[data-detail='skills'] > .run-orphan {
  max-width: none;
  margin-inline: 0;
  padding-inline: 0;
}

.pane[data-detail='skills'] > .run-panel {
  flex: 1 1 auto;
}

.pane[data-detail='skills'] > .install {
  max-height: 45vh;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.pane[data-detail='skills'] > .run-panel + * {
  margin-top: var(--space-lg);
}

.run-panel {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100%;
  min-height: 0;
  border-bottom: var(--hairline-strong);
  background: var(--surface);
}

.run-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2xs) var(--space-md);
  padding: var(--space-sm) var(--space-lg);
  background: var(--surface-container-low);
  border-bottom: var(--hairline-strong);
}

.run-head__id {
  display: flex;
  align-items: baseline;
  gap: var(--space-2xs);
  min-width: 0;
}

.run-head__skill {
  margin: 0;
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-title-large);
  font-weight: 500;
  line-height: var(--leading-title-large);
  letter-spacing: var(--tracking-title-large);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.run-head__sep {
  color: var(--outline);
}

.run-head__agent {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
}

.run-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border: 1px solid transparent;
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  line-height: var(--leading-label-medium);
  white-space: nowrap;
}

.run-badge[data-tone='run'] {
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.run-badge[data-tone='ok'] {
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.run-badge[data-tone='warn'] {
  background: var(--tertiary-container);
  color: var(--on-tertiary-container);
}

.run-badge[data-tone='bad'] {
  background: var(--error-container);
  color: var(--on-error-container);
}

.run-head__facts {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  margin-left: auto;
}

.run-fact {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.run-fact__k {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.run-fact__v {
  max-width: 20ch;
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.run-head__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
}

.run-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  grid-template-areas: 'stream rail';
  min-height: 0;
}

.run-stream {
  grid-area: stream;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-width: 0;
  min-height: 0;
}

.run-stream__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-2xs) var(--space-lg);
  border-bottom: var(--hairline);
}

.run-stream__kicker {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.run-stream__body {
  display: grid;
  align-content: start;
  gap: var(--space-sm);
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-lg);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.run-stream__body:focus-visible,
.run-stream__raw:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: -3px;
}

.run-prompt {
  padding: var(--space-xs) var(--space-sm);
  border-left: 4px solid var(--primary);
  border-radius: var(--shape-m);
  background: var(--surface-container-low);
}

.run-prompt__k {
  color: var(--primary);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.run-prompt__v {
  color: var(--on-surface);
  font-size: var(--text-body-large);
  line-height: var(--leading-body-large);
  letter-spacing: var(--tracking-body-large);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.run-flow {
  display: grid;
  align-content: start;
  gap: var(--space-2xs);
}

.run-prose {
  max-width: 74ch;
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.run-step {
  display: grid;
  grid-template-columns: minmax(5rem, max-content) minmax(0, 1fr) auto;
  gap: var(--space-2xs);
  align-items: baseline;
  padding-top: var(--space-2xs);
  border-top: var(--hairline);
  font-family: var(--font-mono);
  font-size: var(--text-code);
  line-height: 1.5;
}

.run-step__verb {
  color: var(--primary);
  font-weight: 600;
}

.run-step[data-kind='status'] .run-step__verb,
.run-step[data-kind='raw'] .run-step__verb {
  color: var(--on-surface-variant);
}

.run-step__text {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2xs);
  min-width: 0;
}

.run-step__target {
  color: var(--on-surface);
  overflow-wrap: anywhere;
}

.run-step__result {
  color: var(--on-surface-variant);
  overflow-wrap: anywhere;
}

.run-step[data-kind='raw'] .run-step__result {
  color: var(--syn-comment);
}

.run-step__tail {
  color: var(--on-surface-variant);
  font-size: var(--text-label-medium);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.run-placeholder {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
}

.run-stream__raw {
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-sm) var(--space-lg);
  background: var(--surface-container-lowest);
  border-top: var(--hairline);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.run-composer {
  display: grid;
  gap: var(--space-2xs);
  padding: var(--space-sm) var(--space-lg) var(--space-md);
  background: var(--surface-container-low);
  border-top: 1px solid var(--outline-variant);
}

.run-composer__row {
  display: flex;
  align-items: stretch;
  gap: var(--space-2xs);
}

.run-composer__label {
  display: grid;
  flex: 1;
  gap: var(--space-3xs);
  min-width: 0;
}

.run-composer__k {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.run-composer__input {
  min-height: 3.25rem;
}

.run-composer__go {
  min-width: 9rem;
  min-height: 48px;
}

.run-composer__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-sm);
}

.run-composer__field {
  display: grid;
  gap: var(--space-3xs);
}

.run-composer__note {
  max-width: 74ch;
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: var(--leading-body-small);
}

.run-rail {
  grid-area: rail;
  min-height: 0;
  overflow-y: auto;
  background: var(--surface-container-low);
  border-left: var(--hairline-strong);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.run-block {
  padding: var(--space-md);
  border-bottom: var(--hairline-strong);
}

.run-block:last-child {
  border-bottom: 0;
}

.run-block__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2xs);
  margin-bottom: var(--space-2xs);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.run-block__meta {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  letter-spacing: 0;
  text-transform: none;
}

.run-block__text {
  color: var(--on-surface-variant);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
}

.run-block__note {
  margin-top: var(--space-3xs);
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  line-height: 1.5;
}

.run-block__note--warn {
  color: var(--tertiary);
}

.run-block__error {
  margin-top: var(--space-3xs);
  color: var(--error);
  font-size: var(--text-body-small);
  overflow-wrap: anywhere;
}

.run-block__error:empty,
.run-block__command:empty {
  display: none;
}

.run-block__command {
  margin-top: var(--space-3xs);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  overflow-wrap: anywhere;
}

.run-block__now {
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-code);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.run-block__details {
  margin-top: var(--space-2xs);
}

.run-block__summary {
  color: var(--primary);
  font-family: var(--font-sans);
  font-size: var(--text-label-large);
  cursor: pointer;
}

.run-block__summary:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}

.run-block__details:has(.run-block__command:empty) {
  display: none;
}

.run-block__history {
  display: grid;
  justify-items: start;
  gap: var(--space-2xs);
  margin-top: var(--space-2xs);
}

.run-block__list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.run-block__item {
  display: grid;
  grid-template-columns: 1.25rem minmax(0, 1fr);
  gap: var(--space-3xs);
  align-items: baseline;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
}

.run-block__mark {
  color: var(--on-surface-variant);
}

.run-block__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.run-block__item[data-state='active'] {
  color: var(--on-surface);
}

.run-block__item[data-state='active'] .run-block__mark {
  color: var(--primary);
}

.run-block__badges,
.run-block__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3xs);
  margin-top: var(--space-xs);
}

.run-block .btn {
  min-height: 34px;
  padding: 0 14px;
  font-size: var(--text-label-medium);
  line-height: var(--leading-label-medium);
}

.run-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2xs);
}

.run-metric {
  display: grid;
  gap: 2px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: var(--shape-m);
  background: var(--surface-container-high);
}

.run-metric__k {
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.run-metric__v {
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  font-variant-numeric: tabular-nums;
}

.run-orphan {
  margin: var(--space-md) var(--space-lg);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--shape-l);
  background: var(--tertiary-container);
  color: var(--on-tertiary-container);
  font-size: var(--text-body-medium);
  line-height: var(--leading-body-large);
}

@container studio-pane (max-width: 1099px) {
  .run-body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'rail' 'stream';
    grid-template-rows: auto minmax(0, 1fr);
  }

  .run-rail {
    max-height: 34vh;
    border-bottom: var(--hairline-strong);
    border-left: 0;
  }

  .run-head__facts {
    gap: var(--space-sm);
  }

  .run-head__actions {
    margin-left: auto;
  }
}

.view--reader {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}

.reader {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--surface);
}

.reader__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2xs) var(--space-md);
  padding: var(--space-sm) var(--space-lg);
  background: var(--surface-container-low);
  border-bottom: var(--hairline-strong);
}

.reader__back {
  flex: none;
}

.reader__id {
  display: grid;
  gap: var(--space-3xs);
  min-width: 0;
}

.reader__title {
  color: var(--on-surface);
  font-size: var(--text-headline-small);
  font-weight: 500;
  line-height: var(--leading-headline-small);
  letter-spacing: var(--tracking-headline-small);
  overflow-wrap: anywhere;
}

.reader__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2xs);
  min-width: 0;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-large);
  overflow-wrap: anywhere;
}

.reader__body {
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--space-lg) clamp(var(--space-sm), 2.5vw, var(--space-xl)) var(--space-2xl);
  background: var(--surface);
  scrollbar-width: thin;
  scrollbar-color: var(--outline-variant) transparent;
}

.reader__inner {
  min-width: 0;
  max-width: 76ch;
  margin-inline: auto;
}

.reader__doc {
  border-bottom: var(--hairline-strong);
  padding-bottom: var(--space-lg);
}

@media (max-width: 820px) {
  .reader__body {
    padding: var(--space-md) var(--space-sm) var(--space-xl);
  }
}

.filelist {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2xs);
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
  color: var(--syn-variable);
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

.statusbar__hint {
  flex: none;
}

.statusbar kbd {
  padding: 1px 6px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-xs);
  background: var(--surface-container-highest);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
}

@media (max-width: 1280px) {
  .view--specs {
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
  }

  .topbar__inner,
  .statusbar {
    padding-inline: var(--space-sm);
  }

  .brand__div,
  .brand__page {
    display: none;
  }

  .nav-toggle {
    display: inline-flex;
  }

  .view--skills,
  .view--specs {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }

  .rail {
    position: fixed;
    top: var(--header-height);
    bottom: var(--statusbar-height);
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
    inset: var(--header-height) 0 var(--statusbar-height) 0;
    z-index: 44;
    background: color-mix(in srgb, var(--scrim) 45%, transparent);
  }

  .pane {
    padding: var(--space-md) var(--space-sm) var(--space-xl);
  }

  .statusbar__hint {
    display: none;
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
`;
