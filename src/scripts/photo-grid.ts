import justifiedLayout from 'justified-layout';
import GLightbox from 'glightbox';

interface JustifiedLayoutResult {
	/**
	 * Height of the container containing the justified layout.
	 */
	containerHeight: number;
	/**
	 * Number of items that are in rows that aren't fully-packed.
	 */
	widowCount: number;
	/**
	 * Computed positional and sizing properties of a box in the justified layout.
	 */
	boxes: LayoutBox[];
}

/**
 * Computed positional and sizing properties of a box in the layout.
 */
interface LayoutBox {
	/**
	 * Aspect ratio of the box.
	 */
	aspectRatio: number;
	/**
	 * Distance between the top side of the box and the top boundary of the justified layout.
	 */
	top: number;
	/**
	 * Width of the box in a justified layout.
	 */
	width: number;
	/**
	 * Height of the box in a justified layout.
	 */
	height: number;
	/**
	 * Distance between the left side of the box and the left boundary of the justified layout.
	 */
	left: number;
	/**
	 * Whether or not the aspect ratio was forced.
	 */
	forcedAspectRatio?: boolean;
}

let lightbox: ReturnType<typeof GLightbox> | undefined;

function layoutGrid() {
	const container = document.getElementById('photo-grid');
	if (!container) return;

	const imageLinks = Array.from(container.querySelectorAll('.photo-item')) as HTMLElement[];
	if (imageLinks.length === 0) return;

	// Aspect ratios come from build-time data-nat-width/height, so layout never waits on downloads.
	const layout = createLayoutFor(imageLinks, container);
	applyImagesStyleBasedOnLayout(imageLinks, layout);
	applyContainerStyleBasedOnLayout(container, layout);
}

function setupGallery() {
	lightbox?.destroy();
	lightbox = undefined;
	if (!document.getElementById('photo-grid')) return;

	layoutGrid();
	lightbox = GLightbox({
		selector: '.glightbox',
		openEffect: 'zoom',
		closeEffect: 'fade',
		width: 'auto',
		height: 'auto',
	});
}

function createLayoutFor(
	imageLinks: HTMLElement[],
	container: HTMLElement,
): JustifiedLayoutResult {
	const imageSizes = imageLinks.map((el) => ({
		width: Number(el.dataset.natWidth) || 300,
		height: Number(el.dataset.natHeight) || 200,
	}));

	const layout = justifiedLayout(imageSizes, {
		containerWidth: container.clientWidth || window.innerWidth,
		targetRowHeight: 300,
		boxSpacing: 10,
		containerPadding: 0,
	});
	return layout;
}

function applyImagesStyleBasedOnLayout(imageLinks: HTMLElement[], layout: JustifiedLayoutResult) {
	imageLinks.forEach((el, i) => {
		if (!layout.boxes[i]) return;
		const { left, top, width, height } = layout.boxes[i];

		el.style.position = 'absolute';
		el.style.left = `${left}px`;
		el.style.top = `${top}px`;
		el.style.width = `${width}px`;
		el.style.height = `${height}px`;
		el.style.display = 'block';
	});
}

function applyContainerStyleBasedOnLayout(container: HTMLElement, layout: JustifiedLayoutResult) {
	// Ensure the parent container has relative positioning
	container.style.position = 'relative';
	// Set container height
	container.style.height = `${layout.containerHeight}px`;
}
// astro:page-load fires on the first load and after every client-side navigation.
document.addEventListener('astro:page-load', setupGallery);
window.addEventListener('resize', debounce(layoutGrid, 250));

function debounce(func: () => void, wait: number) {
	let timeout: ReturnType<typeof setTimeout>;
	return () => {
		clearTimeout(timeout);
		timeout = setTimeout(func, wait);
	};
}
