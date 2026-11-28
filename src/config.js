export const FEATURES = {
  sandbox: import.meta.env.VITE_ENABLE_SANDBOX === 'true',
  backgroundStitch: import.meta.env.VITE_ENABLE_BACKGROUND_STITCH === 'true',
}

// Keep this condition inline so Vite can omit the dynamic import from disabled builds.
export const loadSandbox = import.meta.env.VITE_ENABLE_SANDBOX === 'true'
  ? () => import('./pages/Sandbox')
  : null
