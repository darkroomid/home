import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import siteData from "@config/siteData";

export async function GET(context: APIContext) {
	const articles = (await getCollection("articles", ({ data }) => !data.draft)).sort(
		(a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
	);
	return rss({
		title: `${siteData.title} Journal`,
		description: "Gear reviews, technique tutorials, and editing guides from darkroom.id.",
		site: context.site!,
		items: articles.map((article) => ({
			title: article.data.title,
			description: article.data.description,
			pubDate: article.data.pubDate,
			link: `/journal/${article.id}/`,
			categories: [article.data.contentCluster],
			author: `${siteData.author.email} (${article.data.author})`,
		})),
		customData: "<language>en</language>",
	});
}
