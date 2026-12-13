import { requireAdmin } from "../../../lib/auth";
import { creatorProgress } from "../../../lib/creator-progress";
import {
  read,
  date,
  pageNumber,
  type Collection,
  type Person,
} from "../../../lib/data";
import {
  PageHeading,
  Search,
  Pagination,
  Empty,
  Avatar,
  Badge,
} from "../../components/ui";
export const metadata = { title: "Community" };
export default async function Users({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const s = await searchParams,
    q = s.q ?? "",
    d = await read<Collection<Person>>("users", q, pageNumber(s.page));
  const { client } = await requireAdmin();
  // Only look up the displayed page. Media and votes cast include unrelated activity.
  const progress = new Map(await Promise.all(d.rows.map(async person => {
    if (!person.username) return [person.id, null] as const;
    try {
      const { data, error } = await client.rpc("brainrot_profile", { p_username: person.username });
      if (error || data?.id !== person.id) return [person.id, null] as const;
      return [person.id, creatorProgress(Number(data.memes), Number(data.upvotes))] as const;
    } catch {
      return [person.id, null] as const;
    }
  })));
  return (
    <>
      <PageHeading
        eyebrow="THE HUMANS BEHIND THE HUMOR"
        title="Meet the community."
        description="Profiles, participation, and the people making Quip their own."
      >
        <Badge>{d.total} profiles</Badge>
      </PageHeading>
      <Search query={q} placeholder="Search name, handle, email, or user ID" />
      <section className="panel table-panel">
        {!d.rows.length ? (
          <Empty title="No profiles found" />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Email</th>
                  <th>Media</th>
                  <th>Votes cast</th>
                  <th>Creator progress</th>
                  <th>Access</th>
                  <th>Joined / Last sign-in</th>
                </tr>
              </thead>
              <tbody>
                {d.rows.map((p) => {
                  const stats = progress.get(p.id);
                  return (
                  <tr key={p.id}>
                    <td>
                      <div className="member">
                        <Avatar name={p.display_name || p.username || "?"} />
                        <div>
                          <b>{p.display_name || "Unnamed profile"}</b>
                          <small>@{p.username ?? "unclaimed"}</small>
                        </div>
                      </div>
                      {p.bio && <p className="table-bio">{p.bio}</p>}
                      <code className="record-id" title={p.id}>
                        {p.id.slice(0, 8)}
                      </code>
                    </td>
                    <td>{p.email || "—"}</td>
                    <td>{p.media_count}</td>
                    <td>{p.vote_count}</td>
                    <td>
                      {stats ? <details>
                        <summary style={{cursor:"pointer", minWidth:145}}>
                          Level {stats.level} · {stats.xp} XP
                        </summary>
                        <small className="block">{stats.posts} published · {stats.likes} likes received</small>
                        <small className="block">{stats.badges.filter(b => b.unlocked).map(b => b.name).join(" · ") || "No badges yet"}</small>
                        <small className="block">{100 - stats.progress} XP to level {stats.level + 1}</small>
                      </details> : "Unavailable"}
                    </td>
                    <td>
                      <Badge tone={p.is_superadmin ? "purple" : "neutral"}>
                        {p.is_superadmin ? "Superadmin" : "Member"}
                      </Badge>
                    </td>
                    <td>
                      {date(p.created_at)}
                      <small className="block">
                        Last: {date(p.last_sign_in_at)}
                      </small>
                    </td>
                  </tr>
                );})}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={d.page} total={d.total} query={q} />
      </section>
      <p className="collection-note">
        Profiles are read-only. Admin privileges are managed through trusted
        database access.
      </p>
    </>
  );
}
