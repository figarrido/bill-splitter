import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom has none
vi.stubGlobal("ResizeObserver", class { observe() { /* never resizes */ } disconnect() { /* nothing to stop */ } });

// Testing Library only does this by itself with Vitest's globals on
afterEach(cleanup);
