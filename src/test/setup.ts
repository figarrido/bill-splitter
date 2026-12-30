import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library only does this by itself with Vitest's globals on
afterEach(cleanup);
