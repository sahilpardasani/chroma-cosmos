# CHROMA

A collaborative cosmic playground. Shape spirals, nebulae, neutron stars, pulsars, and black holes. Merge their colors and silhouettes into a composite universe that retains each contributor's signature.

## Run locally

Requires Node 22. `npm ci`, then `npm run dev`. Open http://localhost:5173. `npm run build` checks TypeScript and builds `dist/`. `npm test` runs validation tests.

The solo playground works without Supabase. Copy `.env.example` to `.env.local` and supply the Supabase Project URL and **publishable** key for multiplayer. Never put a service-role key or secret key in VITE variables: Vite embeds these in the browser bundle.

## Supabase setup

1. Enable Anonymous Sign-Ins under Authentication → Sign In / Providers.
2. Run `supabase/setup.sql` in the project's SQL Editor. It creates the three app tables, room RPCs, row-level policies, and realtime authorization. It can be rerun.
3. Restart the dev server after changing `.env.local`.
4. Click Create together, start a room, and share the invite link. Test with another browser profile/device so it gets a separate anonymous identity.

Room codes grant membership. Each creator can own up to eight objects. The shared canvas shows up to 100 objects, reserving one place per creator before filling remaining places with extra objects. Private per-user Realtime streams prevent writing as another creator. Persisted state lives in `chroma_members`; the host controls merge/reset, and a guest collision asks the connected host to start a shared merge. Room polling reconciles membership; stale members are pruned when someone joins. A new join can recover hosting after the previous host's heartbeat expires. Explicit leaving transfers host ownership.

Saved cloud artworks are intentionally readable by authenticated visitors, including anonymous users, to support shared links. Do not put private information in names. Local artworks remain in this browser's storage. Export currently produces a PNG; video export is not implemented. The top QR code opens the current room link. Use the deployed public URL for phone access: localhost is not reachable from a different device.

## Render deployment

Follow [DEPLOY.md](DEPLOY.md) to create a public GitHub repository, push this folder, and deploy it. Create a Render Blueprint from that repository. `render.yaml` defines a static site; no additional server or Render database is required.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` during Blueprint setup. If changed later, use **Save, rebuild, and deploy** because Vite configuration is embedded at build time. Build command: `npm ci && npm run build`. Publish directory: `dist`.

Validate with `render blueprints validate render.yaml` if Render CLI is installed. The CLI is not installed in the development session; the Blueprint has been authored against Render's current documentation but not platform-validated yet.

## Controls

- Pull an object back to aim, then release to fire in the opposite direction. A longer pull gives more speed, and the object spins during flight. A hit starts a shared color collision.
- Mouse wheel: resize. Use the Spin control to change spin direction.
- Select your objects to edit them; add up to eight per person in a room with +. You can inspect other contributors but cannot edit their objects.
- Choose object type, shape, one of 40 color stories, scale, and spin in the control panel.
- Bring it all together: 14-second merge and a persistent composite afterglow. Collision results stay merged until the host chooses Separate & explore.
- After merging, select contributors to emphasize their signature; separate to edit again.
- Cinema mode hides UI. Pause and reduced-motion controls are available.

## Capacity and limitations

Rooms enforce a **100-creator ceiling**, but this is an experimental target, not a verified 100-device capacity claim. GPU particles use a fixed overall draw budget. Realtime bandwidth, channel limits, mobile thermal performance, and Supabase quotas must be load-tested before a 100-person event. Movement broadcasts are sampled; Postgres stores a slower snapshot. For large public events, an authoritative room relay/batched stream is the next step.

Visuals are artistic interpretations, not scientific simulations or NASA data. Neutron stars and pulsars use stylized cores/beams. Merging preserves each source's palette and object morphology in a new arrangement, not a physically accurate merger. GPU output is not guaranteed pixel-identical across devices. Replay is a saved procedural composition, not a recorded interaction timeline.

All project work lives in this directory. `.env.local`, caches, build outputs, and node_modules are excluded from git.
