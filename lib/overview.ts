import type { Overview } from "./data";

type Samples = {
  posts: { creator: number; day: number; published: boolean }[];
  votes: { day: number; positive: boolean }[];
};

export function combineOverview(live: Overview, sample: Samples | null) {
  if (!sample || !Array.isArray(sample.posts) || !Array.isArray(sample.votes)
      || !sample.posts.length || live.activity.length !== 14) return null;

  // The RPC uses relative day numbers, oldest first, matching the UTC series.
  const activity = live.activity.map(day => ({ ...day }));
  const creators = new Set<number>();
  let published = 0, upvotes = 0;
  for (const post of sample.posts) {
    const day = activity[post?.day - 1];
    if (!day || !Number.isInteger(post.creator) || typeof post.published !== "boolean") return null;
    creators.add(post.creator);
    day.media++;
    if (post.published) published++;
  }
  for (const vote of sample.votes) {
    const day = activity[vote?.day - 1];
    if (!day || typeof vote.positive !== "boolean") return null;
    day.votes++;
    if (vote.positive) upvotes++;
  }
  return {
    ...live, activity,
    profiles: live.profiles + creators.size,
    media: live.media + sample.posts.length,
    published: live.published + published,
    drafts: live.drafts + (sample.posts.length - published),
    votes: live.votes + sample.votes.length,
    upvotes: live.upvotes + upvotes,
    downvotes: live.downvotes + (sample.votes.length - upvotes),
  };
}
