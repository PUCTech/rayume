# Extension

The browser extension's popup: on a LinkedIn job, save it or tailor a resume to it. Only the look and flow are built, on demo data.

Everything about it (flow, design, contracts, release, what's left) is in [`docs/extension/README.md`](../docs/extension/README.md).

```
npm install
npm run dev     # http://localhost:5173/popup.html?state=job (or none, signed-out, working, saved, result)
npm run build   # then load dist/ unpacked: chrome://extensions → Developer mode → Load unpacked
```

Release: bump `version` in `public/manifest.json`, merge, then `git tag extension-v<version> && git push origin extension-v<version>`.
