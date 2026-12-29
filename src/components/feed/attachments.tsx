import { pool } from "@/db";
import { Poll } from "./poll";
export async function Attachments({
  item,
  viewerId,
  en,
}: {
  item: { id: string; mediaType?: string | null; pollOptions?: string[] };
  viewerId?: string;
  en: boolean;
}) {
  const url = "/api/posts/" + item.id + "/media",
    opts = item.pollOptions || [];
  const { rows } = opts.length
    ? await pool.query(
        "select choice,count(*)::int as n,bool_or(user_id=$2) as mine from social_votes where post_id=$1 group by choice",
        [item.id, viewerId ?? null],
      )
    : { rows: [] };
  return (
    <>
      {item.mediaType &&
        (item.mediaType === "image/webp" ? (
          <a href={url} target="_blank" rel="noopener">
            <img
              src={url}
              alt={en ? "Post attachment" : "Zdjęcie do wpisu"}
              loading="lazy"
              className="mt-4 max-h-[480px] w-full rounded-lg object-contain"
            />
          </a>
        ) : (
          <video
            className="mt-4 max-h-[480px] w-full rounded-lg"
            controls
            playsInline
            preload="none"
            src={url}
          />
        ))}
      {opts.length > 0 && (
        <Poll
          key={item.id + JSON.stringify(rows)}
          logged={!!viewerId}
          id={item.id}
          en={en}
          options={opts}
          counts={opts.map((_, i) => rows.find((r) => r.choice === i)?.n ?? 0)}
          mine={rows.find((r) => r.mine)?.choice ?? -1}
        />
      )}
    </>
  );
}
