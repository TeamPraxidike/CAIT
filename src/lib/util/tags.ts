/**
 * How many tags fit on one line of a card, given each tag's width and the space available (both in px).
 * There is an 8px gap after each tag, and unless a tag is the last one, 24px stay free for the "+N" button.
 * Used by PublicationCard and CourseCard, which measure the tags and their tag row with ResizeObservers.
 */
export function countTagsThatFit(tagWidths: number[], available: number): number {
	let count = 0;
	let used = 0;

	for (let i = 0; i < tagWidths.length; i++) {
		const needed = i === tagWidths.length - 1 ? tagWidths[i] : tagWidths[i] + 24;
		if (used + needed > available) break;

		used += tagWidths[i] + 8;
		count++;
	}
	return count;
}
