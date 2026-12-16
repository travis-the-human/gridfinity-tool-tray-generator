// Set when the site is served from a subfolder (e.g. GitHub Pages project
// sites); Next adds it to its own links, plain URLs need it added by hand.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const withBasePath = (path: string) => `${BASE_PATH}${path}`;
