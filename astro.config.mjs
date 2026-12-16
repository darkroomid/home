import { defineConfig } from "astro/config";

import tailwindcss from "@tailwindcss/vite";
import icon from "astro-icon"; // https://www.astroicon.dev/guides/upgrade/v1/
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import compress from "@playform/compress";
import AutoImport from "astro-auto-import";
import { existsSync, readdirSync, readFileSync } from "node:fs";

// /id/journal is noindex until an Indonesian article is published, so keep it out
// of the sitemap until then. Articles default to draft, so published means an
// explicit `draft: false`.
const indonesianDir = "src/articles/id";
const hasIndonesianArticles =
	existsSync(indonesianDir) &&
	readdirSync(indonesianDir).some(
		(f) => /\.mdx?$/.test(f) && /^draft:\s*false\s*$/m.test(readFileSync(`${indonesianDir}/${f}`, "utf8")),
	);

// https://astro.build/config
export default defineConfig({
	site: "https://darkroom.id",
	integrations: [
		// example auto import component into blog post mdx files
		AutoImport({
			imports: [
				// https://github.com/delucis/astro-auto-import
				"@components/Admonition.astro",
			],
		}),
		mdx(),
		icon({
			// I include only the icons I use. This is because if you use SSR, ALL icons will be included (no bueno)
			// https://www.astroicon.dev/reference/configuration#include
			include: {
				tabler: [
					"bulb",
					"alert-triangle",
					"flame",
					"info-circle",
					"arrow-narrow-left",
					"arrow-narrow-right",
					"menu-2",
					"x",
					"chevron-down",
					"category",
					"calendar-event",
				],
			},
		}),
		// Excludes pages that set noindex (currently just /stores, which lists other
		// sellers' Tokopedia listings) — without this, they'd be listed in the sitemap while
		// simultaneously telling crawlers not to index them, an inconsistent
		// signal search engines don't love.
		sitemap({
			filter: (page) => !page.includes("/stores") && (hasIndonesianArticles || !page.includes("/id/journal")),
		}),
		compress({
			HTML: true,
			JavaScript: true,
			CSS: true,
			Image: false, // astro:assets handles this. Enabling this can dramatically increase build times
			SVG: false, // astro-icon handles this
		}),
	],
	vite: {
		plugins: [tailwindcss()],
		// stop inlining short scripts to fix issues with ClientRouter: https://github.com/withastro/astro/issues/12804
		build: {
			assetsInlineLimit: 0,
		},
	},
});
