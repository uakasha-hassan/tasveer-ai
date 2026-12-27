# TasveerAI ✨

Roman Urdu AI image generator — dusty purple + charcoal + gold premium design, mobile bottom navigation.

**Live:** https://tasveer-ai.imagesurl.workers.dev

## Features
- Prompt se realistic image (Cloudflare Workers AI `@cf/black-forest-labs/flux-1-schnell`), size + style choices
- Edit Photo: gallery photo + prompt (`@cf/black-forest-labs/flux-2-klein-4b`)
- Reference Image: apni photo dein, AI face/identity wohi rakh kar nayi tasveer banata hai
- Har user ki roz ki limit: 10 images (Cloudflare KV `TASVEER_KV`, Asia/Karachi din), bachi hui limit screen par, khatam honay par countdown ke saath message
- History (browser localStorage) + har tasveer ka Download button

## Deploy
Cloudflare Worker `tasveer-ai` (Workers Builds / `npx wrangler deploy`). Bindings `wrangler.toml` mein hain: Workers AI (`AI`) aur KV (`TASVEER_KV`). Koi paid API key nahi — Workers AI free tier (roz 10,000 neurons).
