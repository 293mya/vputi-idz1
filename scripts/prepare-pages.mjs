import { copyFile } from 'node:fs/promises'

// GitHub Pages has no rewrite rule for a client-side router. Its 404 page is
// therefore the same React entry point, so a direct /add or /edit/:id URL can
// still be handled by React Router after the browser receives the page.
await copyFile('dist/index.html', 'dist/404.html')
