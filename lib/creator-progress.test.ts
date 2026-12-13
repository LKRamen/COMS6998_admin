import { expect, it } from "vitest";
import { creatorProgress } from "./creator-progress";

it("awards only current publications and received upvotes", () => {
  expect(creatorProgress(0, 0)).toMatchObject({ xp: 0, level: 1 });
  expect(creatorProgress(1, 0).xp).toBe(70);
  expect(creatorProgress(2, 2)).toMatchObject({ xp: 100, level: 2, progress: 0 });
  expect(creatorProgress(5, 10).badges.filter(b => b.unlocked).map(b => b.name))
    .toEqual(["Icebreaker", "On a Roll", "Class Clown"]);
  expect(creatorProgress(24, 49).badges.filter(b => b.unlocked)).toHaveLength(3);
  expect(creatorProgress(25, 50).badges.every(b => b.unlocked)).toBe(true);
});
