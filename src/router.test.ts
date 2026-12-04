import { describe, expect, it } from "vitest";
import { toHref, toRoute } from "./router";

const ROOT = "";
const PAGES = "/SokeriID";

describe("links", () => {
  it("keeps routes as they are when the app is served from the root", () => {
    expect(toHref("/", ROOT)).toBe("/");
    expect(toHref("/studio", ROOT)).toBe("/studio");
    expect(toHref("/legal", ROOT)).toBe("/legal");
  });

  it("prefixes every route with the sub-path GitHub Pages serves at", () => {
    expect(toHref("/", PAGES)).toBe("/SokeriID/");
    expect(toHref("/studio", PAGES)).toBe("/SokeriID/studio");
    expect(toHref("/legal", PAGES)).toBe("/SokeriID/legal");
  });
});

describe("routes", () => {
  it("strips the sub-path from an incoming pathname", () => {
    expect(toRoute("/SokeriID/", PAGES)).toBe("/");
    expect(toRoute("/SokeriID/studio", PAGES)).toBe("/studio");
    expect(toRoute("/SokeriID/legal", PAGES)).toBe("/legal");
  });

  it("treats the bare sub-path as the landing page", () => {
    expect(toRoute("/SokeriID", PAGES)).toBe("/");
  });

  it("leaves a path alone when it does not sit under the sub-path", () => {
    expect(toRoute("/SokeriID-old/legal", PAGES)).toBe("/SokeriID-old/legal");
    expect(toRoute("/SokeriIDX", PAGES)).toBe("/SokeriIDX");
    expect(toRoute("/legal", ROOT)).toBe("/legal");
    expect(toRoute("/SokeriID/legal", ROOT)).toBe("/SokeriID/legal");
  });

  it("round-trips a route through a link and back", () => {
    for (const base of [ROOT, PAGES]) {
      for (const route of ["/", "/studio", "/legal"]) {
        expect(toRoute(toHref(route, base), base)).toBe(route);
      }
    }
  });
});
