export interface SiteDataProps {
	name: String;
	title: string;
	description: string;
	useViewTransitions?: boolean; // defaults to false. Set to true to enable some Astro 3.0 view transitions
	author: {
		name: string;
		email: string;
		twitter: string; // X handle, without @. Used for twitter cards and links.
		instagram: string; // Instagram handle, without @
	};
}

// Update this file with your site specific information
const siteData: SiteDataProps = {
	name: "Darkroom.id",
	// Your website's title and description (meta fields)
	title: "Darkroom.id",
	// Homepage meta description. Keep it descriptive; the tagline lives in Hero.astro.
	description:
		"Original analog and digital photography, gear reviews, and editing tutorials from darkroom.id.",
	useViewTransitions: true,
	// Your information!
	author: {
		name: "Andrea Ross",
		email: "hi@darkroom.id",
		twitter: "darkroomid__",
		instagram: "darkroomid__",
	},
};

export default siteData;
