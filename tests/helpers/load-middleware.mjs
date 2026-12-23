import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const root = new URL("../../", import.meta.url);

/** Imports the real src/middleware.ts; removes its resolve hook afterwards. */
export async function loadMiddleware() {
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "astro:middleware") {
        return nextResolve("astro/middleware", context);
      }
      if (specifier.startsWith("@/")) {
        const url = new URL(`src/${specifier.slice(2)}.ts`, root);
        return { url: url.href, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
  try {
    return await import(
      new URL("src/middleware.ts", pathToFileURL(root.pathname)).href
    );
  } finally {
    hooks.deregister();
  }
}
