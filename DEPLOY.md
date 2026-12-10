# Put CHROMA online

## 1. Create the GitHub repository

Open https://github.com/new in your browser. Choose owner `sahilpardasani`, name `chroma-cosmos`, and **Public**. Leave README, gitignore, and license initialization off because the project already contains its own files. Click **Create repository**.

From your own Terminal, run:

```sh
cd /Users/sahilpardasani/Desktop/Supabase
git init -b main
git add .
git status --short
```

Before committing, confirm the list contains project source but **does not contain** `.env.local`, `node_modules`, `.npm-cache`, or `dist`. The provided `.gitignore` excludes them. Then:

```sh
git commit -m "Build CHROMA collaborative cosmic playground"
git remote add origin https://github.com/sahilpardasani/chroma-cosmos.git
git push -u origin main
```

GitHub may ask you to authenticate. If Terminal reports that `origin` already exists, inspect it with `git remote -v` before changing anything. If the repo name was already taken, use your actual new repository URL in the command.

Alternative: use GitHub Desktop → **Add local repository** / **Create a repository here**, then **Publish repository** and make it public. Check the changes list for excluded files before publishing.

## 2. Deploy on Render

Open https://dashboard.render.com/ → **New** → **Static Site**, connect GitHub, and select `chroma-cosmos`.

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` |
| `NODE_VERSION` | `22.22.3` |
| `VITE_SUPABASE_URL` | Your Supabase project URL from `.env.local` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Your public publishable key from `.env.local` |

Click **Deploy Static Site**. Use the resulting `https://…onrender.com` URL. Vite embeds these public values at build time; changing them requires rebuilding and deploying.

Alternatively, choose **New → Blueprint**, select the repo, and let the included `render.yaml` configure the static site. Supply the two Supabase variables when prompted.

Never put a Supabase secret or service-role key into a `VITE_` variable.

## 3. Test with phones

1. Open the Render URL on your laptop.
2. Click **Create together** and start a room.
3. Scan the room QR code on a phone, or share the room link.
4. Join with a name, choose colors/shapes, and add your objects.
5. Pull an object back and release toward another object.

Keep the host's room open while testing shared collisions. QR codes generated on `localhost` will not connect another device to your laptop; use the deployed URL.

Supabase must have Anonymous Sign-Ins enabled and `supabase/setup.sql` applied. Both were tested for room creation/joining during development. Large rooms remain experimental; test a few devices before scaling to a crowd.

## Updates

Commit and push changes to `main`; Render can automatically redeploy that branch. GitHub's included CI workflow runs the tests and production build on pushes and pull requests.

Official deployment references: https://render.com/docs/static-sites and https://vite.dev/guide/static-deploy.html#render
