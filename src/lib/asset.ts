/**
 * Public files are served from the deployment base: "/" in development and
 * "/SokeriID/" on GitHub Pages. A literal "/wallpapers/dawn.jpg" resolves
 * against the domain root on Pages, where it does not exist, so every runtime
 * reference to `public/` goes through here.
 */
export const publicAsset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;
