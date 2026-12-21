# Still in Bloom — 3D Botanical Study

A browser-rendered 3D bouquet built with Three.js. The flowers are individual meshes with custom curved petal geometry, centre florets, curved stems, leaves and a broad satin-style ribbon.

## Run locally
1. Extract the ZIP.
2. Open this folder in VS Code.
3. Start **Live Server** from `index.html`.

Alternatively, from this directory run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

This project uses Three.js and its post-processing modules from jsDelivr, so an internet connection is required. No npm install, Java or Python backend is required; Python's server is only one way to serve the static files.

## GitHub Pages
Upload the contents of this folder to the repository root. In **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.

## Animation timeline
- 0–3 seconds: stems and foliage emerge.
- 2–5 seconds: individual flower heads expand and petals unfurl.
- 5–8 seconds: the white bouquet holds in full bloom.
- 8–10 seconds: petals and flower centres shift toward warm amber.
- 10–14 seconds: golden bouquet holds.
- 14.5–16.7 seconds: bouquet gently disperses.
- 17.8 seconds: loop restarts.

## Notes
This is a procedural real-time 3D interpretation, not a pre-rendered video or a scan of real flowers. The petal geometry, lighting and material response are designed to read as botanical rather than illustrated. For still more photorealism, the next quality jump would come from high-resolution scanned daisy assets and authored Blender animation exported as glTF.
