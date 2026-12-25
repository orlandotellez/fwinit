import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const rootCss = `
:root {
  --fw-bg: #FFF7F6;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --fw-bg: #191110;
    color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --fw-bg: #191110;
  color-scheme: dark;
}
:root[data-theme="light"] {
  --fw-bg: #FFF7F6;
  color-scheme: light;
}
html, body, #root {
  background-color: var(--fw-bg);
}
html, body {
  height: 100%;
  margin: 0;
}
`;

export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } =
    useServerDocumentContext();

  return (
    <html lang="es" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: rootCss }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
