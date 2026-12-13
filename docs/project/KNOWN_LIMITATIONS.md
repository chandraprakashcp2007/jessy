# Known limitations

Each item says plainly what is not true yet.

1. **Production has no backend.** Until an API is deployed and `API_URL` is set on Vercel,
   the live site cannot sign in, show products, take orders or save designs.
2. **API data is not persistent.** Users, carts, orders, designs and teams live in memory
   and reset on restart. Do not take real orders until Prisma and Postgres are wired.
3. **Payments are untested with a real gateway.** The Razorpay flow follows Razorpay's
   documented Checkout and signature scheme and is unit-tested, but no live or test keys
   were available. Cashfree checkout is not wired.
4. **The intro is real-time 3D, not filmed footage.** The tunnel shot is clearly CG. Produced
   video (Higgsfield or a studio shoot) can drop into the video slot (`lib/intro.ts`,
   `docs/cinematic-assets.md`). No video asset exists yet.
5. **One real garment model.** Football, cricket and "sports" jerseys share one licensed
   short-sleeve GLB. Basketball, polo, T-shirt and shorts use procedural geometry. A
   cricket-specific collar and cut does not exist.
6. **There is no cloth simulation.** Nothing on the site claims there is.
7. **Camera try-on is not built yet.** When it is, level 1 will be a 2D overlay from body
   landmarks; it will not measure fit.
8. **AI designer:** concepts are drawn by a local rules-based kit renderer. Free-text
   understanding needs a provider key (Admin → AI Providers). `/ai/status` reports `live`
   even without a provider; this should be corrected.
9. **Fake or placeholder UI still present:**
   - `/track-order` uses example data.
   - Contact, careers and newsletter forms report success without sending.
   - Most of `/admin` is hard-coded.
   - `/for-teams` is not persisted.
   - The product page's inch size chart is invented.
10. **Studio autosave is per browser.** Uploaded artwork may be too large for browser
    storage; the UI says so and the account save keeps it.
