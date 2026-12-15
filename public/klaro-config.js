// Klaro consent configuration.
// Docs: https://github.com/klaro-org/klaro-js
//
// Each service's onAccept/onDecline hook pushes the corresponding Google Consent
// Mode v2 signal. Defaults are all "denied" (set in ConsentScripts.astro) until the
// visitor makes an explicit choice.

var klaroConfig = {
	version: 1,
	elementID: "klaro",
	// Keys besides theme become CSS variables. Klaro paints panels with dark1 and
	// their text with light1, so those hold the site's paper and ink. Allow and
	// Decline share one colour so neither choice is pushed.
	styling: {
		theme: ["bottom", "right"],
		"font-family": '"Work Sans Variable", system-ui, sans-serif',
		"border-radius": "0",
		"dark1": "#f5f5f5",
		"light1": "#363636",
		"light2": "#d9d9d9",
		"light3": "#6b6b6b",
		"dark2": "#363636",
		"green1": "#363636",
		"green2": "#363636",
		"blue1": "#363636",
		"blue2": "#363636",
		"button-text-color": "#f5f5f5",
		"box-shadow-color": "rgba(0, 0, 0, 0.12)",
	},
	mustConsent: false,
	acceptAll: true,
	hideDeclineAll: false,
	default: false,
	cookieExpiresIn: 365,

	services: [
		{
			name: "google-analytics",
			title: "Analytics (Google Analytics 4)",
			purposes: ["analytics"],
			cookies: [/^_ga/, /^_gid/],
			onAccept: function () {
				window.dataLayer = window.dataLayer || [];
				function gtag() {
					dataLayer.push(arguments);
				}
				gtag("consent", "update", { analytics_storage: "granted" });
			},
			onDecline: function () {
				window.dataLayer = window.dataLayer || [];
				function gtag() {
					dataLayer.push(arguments);
				}
				gtag("consent", "update", { analytics_storage: "denied" });
			},
		},
		{
			name: "google-adsense",
			title: "Personalized advertising (Google AdSense)",
			purposes: ["advertising"],
			cookies: [/^__gads/, /^__gpi/],
			onAccept: function () {
				window.dataLayer = window.dataLayer || [];
				function gtag() {
					dataLayer.push(arguments);
				}
				gtag("consent", "update", {
					ad_storage: "granted",
					ad_user_data: "granted",
					ad_personalization: "granted",
				});
			},
			onDecline: function () {
				window.dataLayer = window.dataLayer || [];
				function gtag() {
					dataLayer.push(arguments);
				}
				gtag("consent", "update", {
					ad_storage: "denied",
					ad_user_data: "denied",
					ad_personalization: "denied",
				});
			},
		},
	],

	translations: {
		en: {
			consentNotice: {
				description: "Allow analytics and ad cookies? You can change your choice any time.",
				learnMore: "Choose",
			},
			ok: "Allow",
			decline: "Decline",
			consentModal: {
				title: "Your privacy choices",
				description:
					"We use cookies for analytics and, once you consent, personalized ads. You can change your choice anytime.",
			},
			purposes: {
				analytics: "Analytics",
				advertising: "Advertising",
			},
		},
	},
};
