// Builds the /stores recommendations from Tokopedia search.
// Writes src/data/stores.json and downloads each product image to src/assets/stores/,
// because Tokopedia's image URLs are signed and expire about an hour after the search.
// Shopee is not used: its search API rejects scripted requests (error 90309999).
//
//   node scripts/scrape-stores.mjs
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";

const GROUPS = [
	{
		key: "film-35mm",
		title: "35mm film",
		blurb: "Colour and black-and-white rolls for any 35mm camera.",
		queries: ["roll film 35mm", "film kodak 35mm", "film ilford 35mm"],
		minPrice: 50_000,
		require: /film/i,
		exclude: /sleeve|printfile|iklan|poster|brosur|manual book|buku|sikat|cleaning|pembersih|kamera bekas|second|scan|cuci|develop|jasa|tank|reel|holder|loader|case|strap|tali|sticker|stiker|lensa/i,
	},
	{
		key: "film-120",
		title: "120 film",
		blurb: "Medium format rolls for TLRs, folders and 6x6 or 6x7 cameras.",
		queries: ["film 120 medium format", "roll film 120"],
		minPrice: 80_000,
		require: /120/,
		exclude: /sleeve|printfile|iklan|poster|brosur|manual book|buku|sikat|cleaning|pembersih|scan|cuci|develop|jasa|tank|reel|holder|case|strap|tali|sticker|stiker|lensa|kamera/i,
	},
	{
		key: "slr",
		title: "35mm SLR cameras",
		blurb: "Manual and early autofocus SLRs, the usual way into shooting film.",
		queries: ["kamera analog slr", "kamera film slr 35mm", "kamera analog canon nikon pentax slr"],
		minPrice: 300_000,
		require: /kamera|camera/i,
		exclude: /sleeve|printfile|iklan|poster|brosur|manual book|buku|sikat|cleaning|pembersih|\b(film roll|roll film)\b|lens cap|tutup|case|tas|strap|tali|baterai|battery|sticker|stiker|mainan|gantungan|keychain|replika|miniatur|dummy|sparepart|spare part|rusak|kaca/i,
	},
	{
		key: "point-and-shoot",
		title: "Point-and-shoot cameras",
		blurb: "Compact film cameras you can carry every day.",
		queries: ["kamera analog point and shoot", "kamera pocket analog 35mm"],
		minPrice: 100_000,
		require: /kamera|camera/i,
		exclude: /sleeve|printfile|iklan|poster|brosur|manual book|buku|sikat|cleaning|pembersih|\b(film roll|roll film)\b|case|tas|strap|tali|baterai|battery|sticker|stiker|mainan|gantungan|keychain|replika|miniatur|dummy|sparepart|spare part|rusak|digital/i,
	},
];

const PER_GROUP = 8;
const MIN_RATING = 4.7;
const ROWS = 60;
const OUT_JSON = new URL("../src/data/stores.json", import.meta.url);
const OUT_IMAGES = new URL("../src/assets/stores/", import.meta.url);

const HEADERS = {
	"content-type": "application/json",
	origin: "https://www.tokopedia.com",
	referer: "https://www.tokopedia.com/search",
	"user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
	"x-source": "tokopedia-lite",
	"x-tkpd-lite-service": "zeus",
	"x-device": "desktop-0.0",
	"tkpd-userid": "0",
};

const QUERY = `query SearchProductV5Query($params: String!) {
  searchProductV5(params: $params) {
    data { products { id name url mediaURL { image300 } price { number } shop { name city } rating labelGroups { position title } } }
  }
}`;

async function search(q) {
	const params = new URLSearchParams({
		device: "desktop",
		ob: "23",
		page: "1",
		q,
		rows: String(ROWS),
		source: "search",
		st: "product",
		start: "0",
		user_id: "0",
	});
	const res = await fetch("https://gql.tokopedia.com/graphql/SearchProductV5Query", {
		method: "POST",
		headers: HEADERS,
		body: JSON.stringify([{ operationName: "SearchProductV5Query", variables: { params: params.toString() }, query: QUERY }]),
	});
	if (!res.ok) throw new Error(`tokopedia search "${q}": HTTP ${res.status}`);
	const [body] = await res.json();
	const products = body?.data?.searchProductV5?.data?.products;
	if (!Array.isArray(products)) throw new Error(`tokopedia search "${q}": unexpected response ${JSON.stringify(body).slice(0, 300)}`);
	return products;
}

// "1rb+ terjual" → 1000, "250+ terjual" → 250, "3,5rb+ terjual" → 3500.
function parseSold(labelGroups) {
	const label = labelGroups.find((l) => l.position === "ri_product_credibility")?.title ?? "";
	const m = label.match(/([\d.,]+)\s*(rb|jt)?\+?\s*terjual/i);
	if (!m) return 0;
	const n = Number(m[1].replace(/\./g, "").replace(",", "."));
	return Math.round(n * (m[2]?.toLowerCase() === "jt" ? 1e6 : m[2] ? 1e3 : 1));
}

function toItem(p) {
	const url = new URL(p.url);
	url.search = "";
	return {
		id: String(p.id),
		name: p.name.trim(),
		url: url.toString(),
		imageUrl: p.mediaURL.image300,
		price: p.price.number,
		shop: p.shop.name,
		city: p.shop.city,
		rating: Number(p.rating) || 0,
		sold: parseSold(p.labelGroups ?? []),
	};
}

function pick(group, products) {
	const seen = new Set();
	const ids = new Set();
	return products
		.map(toItem)
		.filter((it) => group.require.test(it.name) && !group.exclude.test(it.name))
		.filter((it) => it.rating >= MIN_RATING && it.price >= group.minPrice)
		.sort((a, b) => b.sold - a.sold || b.rating - a.rating)
		.filter((it) => {
			// One listing per shop keeps a single seller from filling a group.
			if (seen.has(it.shop) || ids.has(it.id)) return false;
			seen.add(it.shop);
			ids.add(it.id);
			return true;
		})
		.slice(0, PER_GROUP);
}

async function download(item) {
	const res = await fetch(item.imageUrl, { headers: { "user-agent": HEADERS["user-agent"] } });
	if (!res.ok) throw new Error(`image ${item.id}: HTTP ${res.status}`);
	const file = `${item.id}.jpg`;
	await writeFile(new URL(file, OUT_IMAGES), Buffer.from(await res.arrayBuffer()));
	return file;
}

const groups = [];
for (const group of GROUPS) {
	const products = [];
	for (const q of group.queries) products.push(...(await search(q)));
	const picked = pick(group, products);
	if (picked.length === 0) throw new Error(`no products left for "${group.key}" after filtering`);
	groups.push({ group, picked });
}

// Replace the image folder only once every search succeeded, so a failed run keeps the last good set.
await rm(OUT_IMAGES, { recursive: true, force: true });
await mkdir(OUT_IMAGES, { recursive: true });

const out = { scrapedAt: new Date().toISOString(), source: "tokopedia", groups: [] };
for (const { group, picked } of groups) {
	const items = [];
	for (const { imageUrl, ...item } of picked) items.push({ ...item, image: await download({ imageUrl, ...item }) });
	out.groups.push({ key: group.key, title: group.title, blurb: group.blurb, items });
	console.log(`${group.key}: ${items.length}`);
}

await writeFile(OUT_JSON, `${JSON.stringify(out, null, "\t")}\n`);
console.log(`wrote ${OUT_JSON.pathname} and ${(await readdir(OUT_IMAGES)).length} images`);
