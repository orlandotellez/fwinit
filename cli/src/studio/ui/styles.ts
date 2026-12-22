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

.rail__group[hidden] {
  display: none;
}

.rail__section-title {
  margin: 0;
  padding: 6px var(--space-xs) 2px;
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  letter-spacing: 0.04em;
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

.row--design .row__name {
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-body-medium);
  font-weight: 500;
}

.row--design .row__meta {
  max-width: 10rem;
}

.row--design-project .row__meta {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  max-width: 12rem;
}

.row--design[aria-current='true'] .row__name,
.row--design[aria-current='true'] .row__meta {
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
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--surface-container-lowest);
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
  }

  .topbar__inner,
  .statusbar {
    padding-inline: var(--space-sm);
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
}

.rail__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2xs);
  padding-right: var(--space-xs);
}

.design-mine {
  display: grid;
  gap: var(--space-sm);
  max-width: 1200px;
  margin: 0 auto var(--space-lg);
  padding-bottom: var(--space-md);
  border-bottom: var(--hairline-strong);
}

.design-mine__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.design-mine__title {
  color: var(--on-surface);
  font-size: var(--text-title-large);
  line-height: var(--leading-title-large);
  font-weight: 500;
}

.design-mine__hint {
  margin-top: 2px;
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
}

.design-mine__empty {
  padding: 12px 16px;
  border: 1px dashed var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-low);
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
}

.design-mine__error,
.design-new-form__error,
.design-assets__error,
.design-chat__error {
  padding: 8px 12px;
  border-radius: var(--shape-s);
  background: var(--error-container);
  color: var(--on-error-container);
  font-size: var(--text-body-small);
  line-height: 1.4;
}

.design-mine__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: var(--space-sm);
  align-items: start;
}

.design-card--mine {
  gap: var(--space-2xs);
}

.design-card--mine .design-card__head {
  align-items: flex-start;
}

.design-card--mine .design-card__name {
  font-size: var(--text-title-medium);
  line-height: var(--leading-title-medium);
}

.design-card--mine .design-card__actions {
  flex-wrap: wrap;
  justify-content: flex-start;
}

.design-new-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  gap: var(--space-2xs);
  align-items: end;
  padding: var(--space-sm);
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-low);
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
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  letter-spacing: 0.02em;
}

.design-field__hint {
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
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
  min-height: 72px;
}

.design-input:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}

.view--design[data-design-mode='editor'] {
  grid-template-columns: minmax(0, 1fr);
}

.view--design[data-design-mode='editor'] > .rail,
.view--design[data-design-mode='editor'] > .pane {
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
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  flex-wrap: wrap;
  min-width: 0;
  padding: var(--space-2xs) var(--space-sm);
  border-bottom: var(--hairline-strong);
  background: var(--surface-container-low);
}

.design-editor__toolbar-group {
  display: flex;
  align-items: center;
  gap: var(--space-3xs);
  min-width: 0;
}

.design-editor__name {
  width: min(220px, 24vw);
}

.design-editor__select {
  width: min(200px, 22vw);
}

.design-editor__toolbar .btn,
.design-mine .btn,
.design-new-form .btn {
  min-height: 32px;
  padding: 0 12px;
  font-size: var(--text-label-medium);
}

.design-editor__viewport {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background: var(--surface-container-high);
}

.design-editor__viewport button {
  min-height: 28px;
  padding: 0 10px;
  border-radius: var(--shape-full);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-small);
  cursor: pointer;
}

.design-editor__viewport button[aria-pressed='true'] {
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.design-editor__save {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  white-space: nowrap;
}

.design-editor__save[data-state='saving'] {
  color: var(--tertiary);
}

.design-editor__save[data-state='error'] {
  color: var(--error);
}

.design-editor__save-error {
  color: var(--error);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.design-editor__body {
  display: grid;
  grid-template-columns: minmax(220px, 250px) minmax(0, 1fr) minmax(280px, 340px);
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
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

.design-editor__right {
  border-left: var(--hairline-strong);
}

.design-editor__tabs {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  gap: 2px;
  padding: var(--space-2xs);
  border-bottom: var(--hairline);
  background: var(--surface-container-low);
}

.design-editor__tab {
  flex: 1 1 0;
  min-width: 0;
  min-height: 32px;
  padding: 0 8px;
  border-radius: var(--shape-s);
  color: var(--on-surface-variant);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  font-weight: 500;
  cursor: pointer;
}

.design-editor__tab[aria-selected='true'] {
  background: var(--secondary-container);
  color: var(--on-secondary-container);
}

.design-panel {
  display: grid;
  gap: var(--space-sm);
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

.design-add-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3xs);
}

.design-add-btn {
  min-height: 34px;
  padding: 6px 8px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container-lowest);
  color: var(--on-surface);
  font-family: var(--font-sans);
  font-size: var(--text-label-medium);
  text-align: left;
  cursor: pointer;
}

.design-add-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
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
  padding: 2px 4px;
  border-radius: var(--shape-s);
}

.design-layer[data-active='true'] {
  background: var(--secondary-container);
}

.design-layer__select {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 6px;
  border-radius: var(--shape-s);
  color: var(--on-surface);
  text-align: left;
  cursor: pointer;
}

.design-layer[data-active='true'] .design-layer__select {
  color: var(--on-secondary-container);
}

.design-layer__type {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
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

.design-icon-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.design-assets__upload {
  display: grid;
  gap: 6px;
}

.design-assets__input {
  width: 100%;
  color: var(--on-surface-variant);
  font-size: var(--text-label-medium);
}

.design-assets__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
  gap: var(--space-2xs);
}

.design-asset {
  display: grid;
  gap: 4px;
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
  gap: 2px;
  flex-wrap: wrap;
}

.design-asset__actions .btn {
  min-height: 24px;
  padding: 0 6px;
  font-size: 10px;
}

.design-editor__canvas-area {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  padding: var(--space-md);
  background: var(--surface-container-high);
}

.design-canvas__frame {
  flex: 0 0 auto;
  width: 100%;
  min-height: 480px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-m);
  background: var(--surface-container-lowest);
  box-shadow: var(--elev-2);
  overflow: hidden;
  transition: width var(--dur-medium) var(--ease-emphasized);
}

.design-canvas__frame[data-viewport='desktop'] {
  width: 100%;
}

.design-canvas__frame[data-viewport='tablet'] {
  width: 768px;
  max-width: 100%;
}

.design-canvas__frame[data-viewport='mobile'] {
  width: 380px;
  max-width: 100%;
}

.design-canvas__hint {
  padding: var(--space-lg);
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
  text-align: center;
}

.design-canvas__frame .fw-canvas-scope {
  min-height: 320px;
  padding: 24px;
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
  outline-offset: 2px;
}

.design-inspector {
  display: grid;
  gap: var(--space-2xs);
  padding: var(--space-sm);
  min-width: 0;
}

.design-inspector__block {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2xs);
  padding-bottom: var(--space-3xs);
  border-bottom: var(--hairline);
}

.design-inspector__block-type {
  color: var(--on-surface);
  font-family: var(--font-mono);
  font-size: var(--text-label-medium);
  font-weight: 600;
}

.design-color-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 6px;
  align-items: center;
}

.design-swatch {
  width: 24px;
  height: 24px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-xs);
  background: transparent;
}

.design-chat {
  display: grid;
  gap: var(--space-2xs);
  padding: var(--space-sm);
  min-width: 0;
}

.design-chat__context {
  padding: 6px 8px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-s);
  background: var(--surface-container);
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  overflow-wrap: anywhere;
}

.design-chat__messages {
  display: grid;
  gap: var(--space-2xs);
  min-width: 0;
  max-height: 280px;
  overflow-y: auto;
  padding-right: 2px;
}

.design-chat__msg {
  display: grid;
  gap: 2px;
  padding: 8px 10px;
  border-radius: var(--shape-s);
  font-size: var(--text-body-small);
  line-height: 1.45;
}

.design-chat__msg--user {
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.design-chat__msg--assistant {
  background: var(--surface-container-high);
  color: var(--on-surface);
}

.design-chat__role {
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
  opacity: 0.75;
}

.design-chat__text {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.design-chat__empty {
  color: var(--on-surface-variant);
  font-size: var(--text-body-small);
}

.design-chat__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.design-chat__chip {
  padding: 4px 8px;
  border: 1px solid var(--outline-variant);
  border-radius: var(--shape-full);
  background: transparent;
  color: var(--on-surface-variant);
  font-size: var(--text-label-small);
  cursor: pointer;
}

.design-chat__chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.design-chat__form {
  display: grid;
  gap: 6px;
}

.design-chat__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2xs);
}

.design-chat__loading {
  color: var(--on-surface-variant);
  font-family: var(--font-mono);
  font-size: var(--text-label-small);
  animation: pulse 1.6s ease-in-out infinite;
}

@media (max-width: 1100px) {
  .design-editor__body {
    grid-template-columns: minmax(190px, 220px) minmax(0, 1fr) minmax(240px, 300px);
  }

  .design-new-form {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 820px) {
  .design-editor__body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(320px, 1fr) auto;
    overflow-y: auto;
  }

  .design-editor__panel {
    overflow: visible;
  }

  .design-editor__left {
    border-right: 0;
    border-bottom: var(--hairline-strong);
  }

  .design-editor__right {
    border-left: 0;
    border-top: var(--hairline-strong);
  }
}
`;
