// Vitest shim for the `server-only` package.
//
// `server-only` throws at build time if it ever lands in a client bundle.
// In a Node-only test runner there is no bundle to police, so we provide
// an empty module — importing it is a no-op here.
export {};