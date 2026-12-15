// "Editing & Post-Processing" -> "editing-post-processing".
// Route params use this instead of encodeURIComponent(): percent-encoded
// spaces and "&" in a dynamic segment 404 in Astro.
export function slugify(value: string): string {
	return value
		.toLowerCase()
		.replace(/&/g, " ")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}
