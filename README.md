# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Local CMS

Run `npm run dev` and `npm run cms` in separate terminals, then open http://localhost:5173/admin/.

## Sandbox feature

The Sandbox is enabled for local development in `.env` and disabled for production builds in `.env.production`. To enable it in production, set `VITE_ENABLE_SANDBOX=true` in the production build environment (or in `.env.production`) and rebuild and redeploy the site. Vite embeds this setting at build time; changing it requires a new build.

## Background stitch effect

The mouse-following stitch effect is enabled in both `.env` and `.env.production`. Set `VITE_ENABLE_BACKGROUND_STITCH=false` to disable it site-wide. Restart the development server after changing the setting, or rebuild and redeploy for production. An environment variable set in the terminal takes precedence over the `.env` files.

## About page imagery

The About page uses existing illustrative images. Replace the workshop and workwear placeholders with approved photographs when available; image mappings are in `src/pages/AboutPage.jsx`. The customer logo strip contains clearly marked placeholders until approved logos are provided.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
