/* THIS LINE SETS UP EXPECT MATCHERS FOR THE SVELTE TESTING LIBRARY */ /* DO NOT REMOVE THIS LINE */
import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
	writable: true,
	value: vi.fn().mockImplementation((query) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: vi.fn(), // deprecated
		removeListener: vi.fn(), // deprecated
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		dispatchEvent: vi.fn(),
	})),
});

// jsdom has no layout engine and no ResizeObserver; components that watch their size (e.g. Comment's watchClamp) need a stand-in
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub;
