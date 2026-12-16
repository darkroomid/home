import { getCollection, type CollectionEntry } from "astro:content";

export const locales = ["en", "id"] as const;
export type Locale = (typeof locales)[number];

type Article = CollectionEntry<"articles">;
type Cluster = Article["data"]["contentCluster"];

/** Indonesian articles live in src/articles/id/, so their entry id starts with "id/". */
export const localeOf = (article: Article): Locale => (article.id.startsWith("id/") ? "id" : "en");
export const slugOf = (article: Article): string => article.id.replace(/^id\//, "");

export const journalPath = (locale: Locale) => (locale === "en" ? "/journal" : "/id/journal");
export const articlePath = (article: Article) => `${journalPath(localeOf(article))}/${slugOf(article)}`;

/** Published articles in one locale, newest first, then by id. Every article list goes through this. */
export async function getArticles(locale: Locale): Promise<Article[]> {
	const articles = await getCollection(
		"articles",
		(article) => !article.data.draft && localeOf(article) === locale,
	);
	return articles.sort(
		(a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id),
	);
}

/**
 * Static paths for one locale's article route, each with its translation if one exists.
 * An Indonesian article pairs with its English original through `translationOf`.
 */
export async function articleStaticPaths(locale: Locale) {
	const [en, id] = await Promise.all([getArticles("en"), getArticles("id")]);
	const enBySlug = new Map(en.map((a) => [slugOf(a), a]));

	for (const article of en) {
		if (article.data.translationOf) {
			throw new Error(`${article.id}: translationOf is only for Indonesian articles in src/articles/id/.`);
		}
	}
	for (const article of id) {
		const target = article.data.translationOf;
		if (target && !enBySlug.has(target)) {
			throw new Error(
				`${article.id}: translationOf "${target}" matches no published English article.`,
			);
		}
	}
	const translationOf = (article: Article): Article | undefined =>
		localeOf(article) === "id"
			? enBySlug.get(article.data.translationOf ?? "")
			: id.find((a) => a.data.translationOf === slugOf(article));

	return (locale === "en" ? en : id).map((article) => ({
		params: { slug: slugOf(article) },
		props: { article, translation: translationOf(article) },
	}));
}

const en = {
	home: "Home",
	journal: "Journal",
	journalDescription: "Gear reviews, tutorials, and editing guides from darkroom.id.",
	journalIntro: "Gear reviews, technique tutorials, and editing guides, written from my own shooting.",
	noArticles: "No articles published yet.",
	published: "Published",
	updated: "Updated",
	by: "By",
	authorNote: "Reviews and writes about gear, technique, and editing for darkroom.id.",
	otherLanguage: "Baca dalam Bahasa Indonesia",
};

type UiStrings = Record<keyof typeof en, string>;

export const ui: Record<Locale, UiStrings> = {
	en,
	id: {
		home: "Beranda",
		journal: "Jurnal",
		journalDescription: "Ulasan gear, tutorial, dan panduan editing dari darkroom.id.",
		journalIntro: "Ulasan gear, tutorial teknik, dan panduan editing, ditulis dari pengalaman memotret sendiri.",
		noArticles: "Belum ada artikel.",
		published: "Terbit",
		updated: "Diperbarui",
		by: "Oleh",
		authorNote: "Mengulas dan menulis tentang gear, teknik, dan editing untuk darkroom.id.",
		otherLanguage: "Read in English",
	},
};

export const dateLocale: Record<Locale, string> = { en: "en-US", id: "id-ID" };
export const ogLocale: Record<Locale, string> = { en: "en_US", id: "id_ID" };

export const clusterName: Record<Locale, Record<Cluster, string>> = {
	en: {
		"Gear Reviews & Buying Guides": "Gear Reviews & Buying Guides",
		"Tutorials & Techniques": "Tutorials & Techniques",
		"Editing & Post-Processing": "Editing & Post-Processing",
	},
	id: {
		"Gear Reviews & Buying Guides": "Ulasan & Panduan Membeli Gear",
		"Tutorials & Techniques": "Tutorial & Teknik",
		"Editing & Post-Processing": "Editing & Pascaproduksi",
	},
};

export const formatDate = (date: Date, locale: Locale) =>
	date.toLocaleDateString(dateLocale[locale], { year: "numeric", month: "long", day: "numeric" });
