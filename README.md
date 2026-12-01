# NovaOS

A small, offline-capable desktop-style workspace for the browser. This repository is an **early foundation**, not a complete operating system. It currently provides local notes, a task list, a basic calculator, light and dark themes, Arabic and English, and an isolated HTML preview with local autosave, HTML import/export, three starter templates, a small visual builder, and local installation of HTML apps. No account or server is required.

The workspace has an application dock, app search, status clock, and one app window at a time. On desktop the window can be dragged, resized and maximized; on phones it fills the screen. This is not a multi-window manager.

## Getting started

Requires Node.js 22 and npm.

```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
```

The PWA build is in `dist/`. `dist-single/nova.html` is a standalone HTML build; browser storage may be unavailable when opened directly from a file, in which case data is only held in memory. The single-file build is not a PWA.

## Storage and privacy

NovaOS requests persistent browser storage, then attempts OPFS, IndexedDB, and finally memory. Persistent storage is not guaranteed: browsers and users can delete site data. The UI reports the active storage backend. Notes, tasks, and the Studio document are unencrypted; do not use them for sensitive information. The Studio preview uses an iframe with `sandbox="allow-scripts"` and no `allow-same-origin`. Installed apps use the same sandbox. It is not a complete permission system or a secure application distribution platform: previewed code may still make network requests, so only run trusted code. Template preview state is temporary and resets when the preview is reloaded.

The service worker precaches a version-matched application shell and uses stale-while-revalidate for other same-origin requests. The browser checks for service worker updates separately. A waiting update can be activated by the user. Offline support requires a successful first visit over HTTPS or localhost and a browser that supports service workers. The first load cannot work offline.

## Deployment

The Pages workflow builds and tests on pushes to `main` and can be run manually. In GitHub repository settings, choose **Pages → Source → GitHub Actions**. The site is served at `https://<owner>.github.io/<repository>/`. For a custom domain, configure it in Pages and DNS and include a `CNAME` file in `public/`. Push changes to `main` to deploy an update. A `v*` tag triggers a release with the standalone HTML and site ZIP.

The project uses relative asset paths for project Pages. GitHub Pages is static hosting: it cannot supply a server-side web proxy or arbitrary response headers. No cross-origin isolation workaround, proxy, or chess engine is included.

## Compatibility and scope

The layout is responsive and uses safe-area insets. Current Chrome, Edge, Firefox, and Safari should support the core UI; OPFS, persistent storage, installation, and offline support vary by browser and context. These browsers and device sizes have not yet been exhaustively tested. There is no native OS kernel, POSIX shell, chess engine, game center, advanced window manager, encrypted multiuser storage, full NovaStudio, or personal proxy. `Nova Studio` now includes a small one-way visual builder for headings, text and counters; it is not the requested full visual builder or IDE. Installed apps have a limited `Nova.storage` API, but not the full NovaAPI. See `CHANGELOG.md` for the current scope.

## License

MIT; see `LICENSE`. Build-time tools are installed locally through npm under their respective licenses. There are no runtime package dependencies or CDN assets.

### Temporary branch preview

The current GitHub Pages configuration serves the root of the working branch, not a GitHub Actions artifact. The checked-in `preview/` directory is a built snapshot; the root page redirects to it on `3av4.github.io`. After changing the application, run `npm run build`, copy the contents of `dist/` into `preview/`, retaining older hashed files in `preview/assets/`, and push this branch to refresh the preview. Retaining older assets allows an already-open version to load during updates. This snapshot is a workaround for the current Pages configuration, not an automatic production deployment. An administrator can switch Pages to GitHub Actions to use the workflow described above instead.

## App storage API

Installed apps run in an iframe without `allow-same-origin`. The host injects a small promise-based API: `await Nova.storage.get(key)`, `await Nova.storage.set(key, value)` and `await Nova.storage.remove(key)`. Values are strings; keys allow letters, digits, underscores, dots and hyphens. Each app has its own storage namespace. Limits are 64 keys, 4096 characters per value, 65536 characters total and 120 requests per minute per running frame. The host checks the source of every message and validates requests. The generated visual counter uses this API when installed; its Studio preview and exported standalone HTML use temporary in-memory state. Uninstall attempts to remove the namespace and reports a deletion failure. Storage is not encrypted and can be evicted by the browser. The sandbox is not a CPU or memory quota, and installed code can still access the network; do not install untrusted HTML.

## Recovery

If an older cached version shows a blank screen, open `recover.html` at the repository root, use the repair button, then reopen the app while online. This unregisters the NovaOS service worker and removes its caches; it does not delete OPFS or IndexedDB data. For the current branch preview the direct link is `https://3av4.github.io/NoorOS/recover.html`.
