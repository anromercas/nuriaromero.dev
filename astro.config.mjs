import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import tailwind from "@astrojs/tailwind"
import sitemap from "@astrojs/sitemap"

import robotsTxt from "astro-robots-txt"

import { CRAWLER_POLICY } from "./src/data/crawler-policy.ts"
import rehypeTableScroll from "./src/lib/rehype-table-scroll.mjs"
import { assetsInlineLimit } from "./src/lib/asset-inline-limit.mjs"
import { draftSlugsFromSources } from "./src/lib/draft-preview.ts"

// Lee `pubDate`/`updatedDate` del frontmatter de los posts del blog para poder
// asignar un `lastmod` real por URL en el sitemap (no la fecha de build).
// No se usa `astro:content` porque no está disponible en el contexto de este
// archivo de configuración: se ejecuta antes de que Astro inicialice el
// content layer, así que se parsea el frontmatter directamente.
const blogContentDir = fileURLToPath(new URL('./src/content/blog/', import.meta.url))

function getBlogLastmodBySlug() {
  const lastmodBySlug = new Map()

  for (const file of readdirSync(blogContentDir)) {
    if (!file.endsWith('.md')) continue

    const slug = file.replace(/\.md$/, '')
    const raw = readFileSync(new URL(file, `file://${blogContentDir}`), 'utf-8')
    const frontmatterMatch = raw.match(/^---\n([\s\S]*?)\n---/)
    if (!frontmatterMatch) continue

    const frontmatter = frontmatterMatch[1]
    const pubDateMatch = frontmatter.match(/^pubDate:\s*(.+)$/m)
    const updatedDateMatch = frontmatter.match(/^updatedDate:\s*(.+)$/m)
    const rawDate = (updatedDateMatch?.[1] ?? pubDateMatch?.[1])?.trim().replace(/^["']|["']$/g, '')
    if (!rawDate) continue

    const date = new Date(rawDate)
    if (Number.isNaN(date.getTime())) continue

    lastmodBySlug.set(slug, date.toISOString())
  }

  return lastmodBySlug
}

const blogLastmodBySlug = getBlogLastmodBySlug()

// Los borradores nunca se listan en el sitemap, ni siquiera en una build de
// vista previa local (BLOG_DRAFT_PREVIEW=1): se excluyen por su frontmatter.
const blogDraftPaths = new Set(
  [
    ...draftSlugsFromSources(
      readdirSync(blogContentDir)
        .filter((file) => /\.mdx?$/.test(file))
        .map((file) => ({
          name: file,
          text: readFileSync(new URL(file, `file://${blogContentDir}`), 'utf-8'),
        })),
    ),
  ].map((slug) => `/blog/${slug}/`),
)

// https://astro.build/config
export default defineConfig({
  integrations: [
    tailwind(),
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page)
        return (
          !page.includes('/components') &&
          !page.endsWith('/rss.xml') &&
          !pathname.startsWith('/ai/') &&
          !pathname.startsWith('/.well-known/') &&
          !blogDraftPaths.has(pathname)
        )
      },
      serialize(item) {
        const match = item.url.match(/\/blog\/([^/]+)\/?$/)
        const lastmod = match ? blogLastmodBySlug.get(match[1]) : undefined

        // Solo se añade `lastmod` cuando hay una fecha real del contenido
        // (posts del blog). El resto de páginas estáticas se dejan sin
        // `lastmod` en vez de rellenarlas con la fecha de build.
        return lastmod ? { ...item, lastmod } : item
      },
    }),
    robotsTxt({ policy: CRAWLER_POLICY }),
  ],
  site: 'https://nuriaromero.dev/',
  vite: {
    build: {
      // Las fuentes nunca se incrustan como data URI (CSP font-src 'self').
      assetsInlineLimit,
    },
  },
  markdown: {
    shikiConfig: { theme: "github-dark-dimmed" },
    rehypePlugins: [rehypeTableScroll],
  },
})
