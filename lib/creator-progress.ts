// Recompute from live publication totals. There is no award ledger to double-credit.
export function creatorProgress(posts: number, likes: number) {
  const xp = posts * 20 + (posts > 0 ? 50 : 0) + likes * 5;
  const badges = [
    { name: "Icebreaker", count: posts, goal: 1, unit: "post" },
    { name: "On a Roll", count: posts, goal: 5, unit: "posts" },
    { name: "Class Clown", count: likes, goal: 10, unit: "likes" },
    { name: "Crowd Favorite", count: likes, goal: 50, unit: "likes" },
    { name: "Campus Legend", count: posts, goal: 25, unit: "posts" },
  ].map(b => ({ ...b, unlocked: b.count >= b.goal }));
  return { posts, likes, xp, level: 1 + Math.floor(xp / 100), progress: xp % 100, badges };
}
export type Progress = ReturnType<typeof creatorProgress>;
