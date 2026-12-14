# project://cult — Website

A Zyberlane **concept project**: an independent recreation of the cult site (project://cult), the Miami / Moscow creative production studio page, rebuilt with its full motion system.

Live: https://project-cult-website-zyberlane.vercel.app

![project://cult home](screenshot-home.jpg)

## What this is

This is a concept project built for portfolio and demonstration purposes. It is not affiliated with, sponsored by or endorsed by cult. The project films, stills and audio belong to their respective owners and appear only as part of the recreation. No commercial use is made of it.

## What was recreated

- **Home** — the CRT-treated hero ("CRUSH THE FUCKUP ALL BOUNDRIES"), live-type text, the cult ASCII treatment, members, work grid, awards, manifesto, contact form and footer, with the original scroll choreography.
- **/work** — the draggable project rail with per-project film playback, the "check out full case" state and the site's own no-link popup.
- **/playground** — the process page with its marquee, popups and the DJ pad of audio loops.
- **/policy** — the "new slaves" statement page.
- **404** — the site's own error page.
- **Mode switch** — `[saint]` / `[crazy]` recolours the whole site (red on black to green on black) by swapping the video palette, exactly as the original does.
- **Sound** — the header sound toggle and the DJ pad loops.

## Stack

Plain HTML, CSS and JavaScript. GSAP 3 with ScrollTrigger for the scroll and reveal work, Lenis for smooth scroll, custom halftone, glitch, threshold, texture-blur and cursor effects. Fonts are Trade Gothic Next LT Pro Condensed and Geist Mono, self-hosted.

```
index.html  work.html  playground.html  policy.html  404.html
css/        reset, style, fonts, refinements, cursor, fixes-v9, experiment-02, credits
js/         site scripts + vendor (gsap, ScrollTrigger, lenis, axios)
fonts/      self-hosted woff2
img/        svg, webp and cursor assets
media/      the project films and mask videos
music/      the DJ pad loops
```

## Credits

- Inspired by cult — project://cult, Miami / Moscow
- Concept, adaptation and build: Zyberlane
- Presented by [Zyberlane](https://zyberlane.com)

The credits card in the site footer carries the same information, plus the terms, copyright and privacy notes.

## Notes

- The contact form is a visual demonstration: it is not connected to any inbox, and nothing you type is stored or sent.
- No analytics, trackers, cookies or accounts.
