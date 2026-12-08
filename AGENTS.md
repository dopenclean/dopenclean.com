# Portfolio instructions

- Read [DESIGN.md](DESIGN.md) before changing the portfolio's visuals or interactions. After each design addition, revision, or fix, update the current scene description and append a dated entry recording the request, the visible change, what was checked, and what remains for review. Record owner approval only when the owner gives it.

- Design future character movement frame by frame with anime-style timing: anticipation, a readable held pose, acceleration, impact, and follow-through. Keep silhouettes and the wand grip consistent between poses. Helper uses the viewer-left grip. Ghost changes to the viewer-right grip in the airborne wand catch on arrival at Projects.

- Avoid em dashes throughout project-authored content, including website copy, documentation, and code comments. Rephrase with ordinary punctuation.
- Show each page or reveal only once the assets it needs are ready, including decoded images and loaded fonts.
- Make every page and interaction responsive on mobile, tablet, and desktop. Verify narrow mobile widths and prevent horizontal page overflow.
- Target smooth 60 fps on phones (about 16.7 ms per frame). Profile new or revised animations in the production build from the tap through the settled pose, in both directions. Check first use and repeat visits on a phone or a high-density touch viewport with CPU throttling. Record the worst frame interval and investigate recurring gaps over 33 ms, including route setup and cleanup. Identify emulated measurements in the handoff.
- Keep the expressive poses, spell timing and follow-through on phones. Prepare artwork and path geometry before playback, batch layout reads, and animate transforms or opacity where possible. Reduce repeated painting and decorative rendering cost first.
- Use `public/pf.webp` for the profile photo.
- Keep visited links the same color as unvisited links.
- On `/helper` and subsequent portfolio routes, use The Last Shuriken for headings and main navigation labels and Bubble Sans for smaller text. Load both local fonts before revealing the route.
- Projects uses a violet ink cast and a paper stamp album. Keep the masthead plain and draw the sheet into the wand on Back. Keep each project detail on `/projects`. Both All projects and browser Back return a reader to the selected stamp in the album.
- The final What I Do scene is the manga spread, with Pocket Ghost in the narrow illustration panel and the copy in the wide panel. Stack the panels on phones. The green spell strikes the What I Do lettering. Carry the lettering and Ghost into their positions in the spread, with smoke on impact and landing. On Back, Ghost fires pink lightning into the lens. The cracks spread from the strike, then open around Ghost's landing on Helper as the menu spell replays.
- The dopenclean section is the opening group containing the profile photo, name, subtitle, and social links.
- Clicking Helper pulls the label, arrow, and hint into a black dot. The dot spreads to the width of Pocket Ghost. Once the full-size character has risen, the opaque ink squeezes inward to a bead and pinches shut. Pocket Ghost floats in place and blinks every three seconds.
- When 35% of Pocket Ghost's body has emerged, start drawing a thin, rounded outline around the dopenclean section. Let the hem lift clear of the ink. Ghost opens the viewer-right palm, charges a fireball and throws it upward. Flames consume the profile from the point of impact, trailing smoke. After the profile burns away, wait 0.3 seconds, then fly quickly toward the landing spot and slow down on approach.
- Pause page interactions and scrolling during the Helper sequence. Restore them when Pocket Ghost reaches the landing spot.
- Switch to `/helper` at landing. Start the wand cast and slide Back in together. The spinning spell bursts into smoke and reveals the links, then Pocket Ghost resumes floating. Direct visits and reloads show the settled scene.
- Keep the opening wand's straight tapered shaft and banded handle throughout the cast. After release, lower the wand toward the viewer's lower left and hold it there until the next action. On Back, immediately switch to the original flight pose. The ink reopens beneath the original resting pose before the ghost sinks.
- Center the links horizontally in the viewport on `/helper` and keep the ghost to their left. Reveal each finished link beneath opaque smoke that shrinks away.
- On Back, fly Pocket Ghost toward its starting point while the dopenclean section returns. Sink the full-size ghost into the ink, gather it into a dot, unfold the Helper prompt, then return to `/`.
- For a future hand-drawn character, use frame-by-frame black line poses. Hover plays forward, leaving reverses from the current frame, and re-entering changes direction from that same frame. A tap plays the sequence and returns it to rest.
