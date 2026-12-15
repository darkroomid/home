import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// other pages
const otherPages = defineCollection({
	// type: "content",
	loader: glob({
		pattern: "**/[^_]*.{md,mdx}",
		base: "./src/otherPages",
	}),
	schema: () =>
		z.object({
			title: z.string(),
			description: z.string(),
			draft: z.boolean().optional(),
		}),
});

// Article Content Model — PRD/TRD (gap assessment, GAP-ASSESSMENT-home.md).
// Build-time enforcement of the AdSense content requirements:
//   - word_count / thin-content bar   -> checked by scripts/check-content.mjs
//   - media rights gate               -> enforced below via superRefine
//   - schema_type                     -> feeds the Article JSON-LD in ArticleLayout.astro
//
const contentClusters = [
	"Gear Reviews & Buying Guides",
	"Tutorials & Techniques",
	"Editing & Post-Processing",
] as const;

const articles = defineCollection({
	loader: glob({
		pattern: "**/[^_]*.{md,mdx}",
		base: "./src/articles",
	}),
	schema: ({ image }) =>
		z
			.object({
				title: z.string().min(1).max(110),
				description: z.string().min(1).max(160),
				pubDate: z.coerce.date(),
				updatedDate: z.coerce.date().optional(),
				targetKeyword: z.string().min(1),
				contentCluster: z.enum(contentClusters),
				schemaType: z.enum(["Article", "FAQPage"]).default("Article"),
				author: z.string().default("Andrea Ross"),
				// Cosmetic hero/card image (site chrome, not "content"). A real local
				// asset (astro:assets image()) — prefer one of the existing gallery
				// photos in src/gallery/ or src/assets/images/ over any external
				// placeholder, since this site already has real original photography.
				heroImage: image().optional(),
				heroImageAlt: z.string().optional(),
				// Any image/video referenced IN THE ARTICLE BODY as review/tutorial
				// subject matter (gear photos, product shots, editing screenshots).
				// Prefer the author's own photography; manufacturer product photos and
				// tutorial screenshots are the two fair-use exceptions (see
				// google-adsense.md §8). Leave empty for text-only content.
				media: z
					.array(
						z.object({
							src: z.string(),
							rightsNote: z
								.string()
								.describe(
									"Why this asset is safe to use: license, permission, or the specific fair-use commentary it illustrates.",
								),
						}),
					)
					.default([]),
				// Must be explicitly flipped to true, with a rights note recorded
				// above, before an article referencing media can be published.
				mediaRightsVerified: z.boolean().default(false),
				// Keeps placeholder/template content out of the production build.
				draft: z.boolean().default(true),
				// Indonesian articles only (src/articles/id/): the English original's
				// file name, without extension. Pairs the two pages for hreflang and
				// the language switch link.
				translationOf: z.string().optional(),
			})
			.superRefine((data, ctx) => {
				if (data.media.length > 0 && !data.mediaRightsVerified) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message:
							"This article references media but mediaRightsVerified is not true. " +
							"Omit the media or record its rights and set mediaRightsVerified: true before publishing.",
						path: ["mediaRightsVerified"],
					});
				}
			}),
});

export const collections = {
	otherPages,
	articles,
};
