import { renderToStaticMarkup } from "react-dom/server";
import OverviewPage from "../app/(admin)/page";
import { expect, it, vi } from "vitest";
import type { Overview } from "../lib/data";
import { combineOverview } from "../lib/overview";

const live: Overview = {
  profiles: 23, media: 128, published: 100, drafts: 28, generations: 132,
  votes: 353, upvotes: 255, downvotes: 98, unrated: 0,
  activity: Array.from({ length: 14 }, (_, i) => ({
    day: new Date(Date.UTC(2026, 11, i+1)).toISOString().slice(0,10),
    media: i === 13 ? 2 : 0, votes: 1,
  })),
  styles: [], top: [], audit: [],
};
const sample = {
  posts: Array.from({ length: 86 }, (_, i) => ({
    creator: 1 + i % 32, day: 1 + i % 14, published: i < 64,
  })),
  votes: Array.from({ length: 347 }, (_, i) => ({ day: 1 + i % 14, positive: i < 271 })),
};

it("counts each sample creator once and weights approval by all votes", () => {
  const d = combineOverview(live, sample)!;
  expect(d).toMatchObject({ profiles: 55, media: 214, published: 164,
    drafts: 50, votes: 700, upvotes: 526, downvotes: 174, generations: 132 });
  expect(Math.round(100 * d.upvotes / d.votes)).toBe(75);
  expect(d.activity[0]).toEqual({ day: "2026-12-01", media: 7, votes: 26 });
  expect(d.activity[13]).toEqual({ day: "2026-12-14", media: 8, votes: 25 });
  expect(combineOverview(live, sample)).toEqual(d);
  expect(live.activity[0].media).toBe(0);
  expect(d.top).toBe(live.top);
  expect(d.audit).toBe(live.audit);
});
it("falls back to live data if sample data is absent or malformed", () => {
  expect(combineOverview(live, null)).toBeNull();
  expect(combineOverview(live, { ...sample, votes: [{ day: 15, positive: true }] })).toBeNull();
  expect(combineOverview(live, { ...sample, posts: [] })).toBeNull();
});

const guard = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("../lib/auth", () => ({ requireAdmin: guard }));

it("renders one overview with labeled sample activity and live links", async () => {
  const rpc = vi.fn(async (name: string) => ({
    data: name === "admin_read" ? live : sample, error: null,
  }));
  guard.mockResolvedValueOnce({ client: { rpc } });
  const html = renderToStaticMarkup(await OverviewPage());
  expect(rpc).toHaveBeenCalledWith("quip_admin_demo");
  expect(html).toContain("Live + sample data");
  expect(html).toContain("75%");
  expect(html).toContain("164 published");
  expect(html).toContain('href="/media"');
  expect(html).not.toContain('href="/demo"');
});
it("keeps the live overview available if the sample RPC fails", async () => {
  const rpc = vi.fn(async (name: string) => {
    if (name !== "admin_read") throw new Error("offline");
    return { data: live, error: null };
  });
  guard.mockResolvedValueOnce({ client: { rpc } });
  const html = renderToStaticMarkup(await OverviewPage());
  expect(html).toContain("Live data only");
  expect(html).toContain("72%");
});
it("stops before requesting any data when the admin check fails", async () => {
  guard.mockRejectedValueOnce(new Error("Access denied"));
  await expect(OverviewPage()).rejects.toThrow("Access denied");
});
