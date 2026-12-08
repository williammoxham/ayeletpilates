# Ayelet Pilates website

Three pages built with Vite, Three.js and GSAP:

- `index.html`: home
- `anatomy.html`: Ayelet's map of the body (interactive 3D figure)
- `aptos.html`: Visit my city, Aptos

## Run it locally

You need Node 18 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the built site
```

## Deploy to GitHub and Vercel

1. Create a new, empty repository on GitHub (no README or .gitignore, since this project has its own).
2. In this folder:
   ```bash
   git init
   git add .
   git commit -m "Ayelet Pilates website"
   git branch -M main
   git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPO.git
   git push -u origin main
   ```
3. On vercel.com choose **Add New > Project**, import the repository and keep the detected settings (Framework: Vite, Build: `npm run build`, Output: `dist`). `vercel.json` already sets these.
4. Click **Deploy**. Every push to `main` redeploys automatically.
5. To use ayeletpilates.com, open the project in Vercel, go to **Settings > Domains**, add the domain and follow the DNS records it shows. Point the domain away from Squarespace only when you're ready to switch.

## Where things live

- `src/`: scripts and styles. `src/data.js` holds the body-map text; `src/aptos-places.js` holds the Aptos places list and map.
- `public/media/`: photos and the class video. Swap a file with the same name to update a photo.
- `public/logo/`: logo pieces used by the intro badge.
- `tools/`: scripts used to bake the 3D figure and take screenshots during design. Not needed to build or deploy.

On the live site, the place pop-ups on the Aptos page also show an embedded Google Map. The design preview hides it because outside embeds are blocked there.
