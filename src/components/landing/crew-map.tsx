import Link from "next/link";
import { CodeXml, PenTool, Megaphone, Plus } from "lucide-react";
import s from "./home.module.css";

function Face({ type }: { type: number }) {
  return (
    <svg
      viewBox="0 0 128 128"
      aria-hidden="true"
      fill="#17181a"
      stroke="#17181a"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === 0 ? (
        <g>
          <path d="M12 128Q15 100 48 94L77 92Q109 97 117 128" fill="#fdfcf8" />
          <path
            d="M44 69L42 97Q61 113 76 95L75 84Q98 82 96 53L91 29L46 24Z"
            fill="#ffddbc"
          />
          <path d="M45 80Q33 78 31 63Q18 53 26 39Q19 27 34 22Q39 9 54 14Q67 1 77 13Q90 5 95 19Q112 20 103 34Q98 44 82 38Q75 46 64 40Q58 54 52 51L50 64L43 65Z" />
          <path
            d="M49 61C34 44 31 72 46 72M79 52L84 65L78 66M68 72Q73 79 82 74M30 117L29 128M99 117V128"
            fill="none"
          />
          <g fill="none">
            <circle cx="65" cy="55" r="11" />
            <circle cx="93" cy="54" r="10" />
            <path d="M76 53L83 52M54 53L43 54" />
          </g>
          <path d="M66 54v3M92 53v3M75 84L60 82L75 90Z" />
        </g>
      ) : type === 1 ? (
        <g>
          <path d="M39 37C44 5 90 2 100 41Q105 57 113 69Q128 113 84 111L48 109Q14 111 19 89Q12 78 24 65Z" />
          <circle cx="95" cy="23" r="17" />
          <path d="M9 132Q13 105 53 94L75 93Q114 96 122 131" fill="#17181a" />
          <path
            d="M77 79L81 98Q56 123 49 98L50 86Q30 81 33 46L55 26L84 40L89 75Z"
            fill="#c17d54"
          />
          <path d="M32 46Q38 22 58 22L89 31L93 59L77 56Q61 49 61 34Q50 46 32 46" />
          <path
            d="M81 61C95 44 98 72 84 72M49 56L44 66L51 67M41 49L47 48M61 48Q67 46 71 50M43 57v2M64 57v2"
            fill="none"
          />
          <path d="M52 73Q62 75 68 67Q66 83 52 73Z" fill="white" />
          <path d="M50 86L64 85L50 91Z" />
          <circle cx="86" cy="75" r="5" fill="#eeff9b" />
          <path d="M40 99Q55 132 89 98" fill="none" stroke="#fff" />
        </g>
      ) : (
        <g>
          <path d="M16 130Q23 95 55 95H78Q112 98 119 130" fill="#f9faf7" />
          <path
            d="M47 98L48 73Q27 64 35 40L87 29L98 59L97 73Q94 90 76 90L78 99Q61 118 47 98"
            fill="#ffcb9e"
          />
          <path d="M31 38Q21 61 39 73L48 80L55 49L82 39L95 55L96 36Z" />
          <path d="M28 42Q22 10 58 9Q89 6 96 35L32 51Z" />
          <path
            d="M22 45Q22 40 27 40L96 26Q103 26 104 42L26 58Q22 59 22 45Z"
            fill="#faf6ee"
          />
          <path
            d="M34 42L36 51M43 40L45 49M52 39L54 47M62 36L64 45M73 33L75 42M84 32L86 39M94 30L96 38M52 66C36 49 33 77 47 76M68 60V63M90 56V59M81 58L86 69L80 70M66 75Q74 81 82 76M35 105L56 122L63 108L75 120L90 101"
            fill="none"
          />
          <path d="M76 90L65 88L77 95Z" />
        </g>
      )}
    </svg>
  );
}

/** The logo built out of people. Three seats are taken, the fourth is yours. */
export function CrewMap({ en, href = "/signup" }: { en: boolean; href?: string }) {
  return (
    <div className={s.crew}>
      {[CodeXml, PenTool, Megaphone].map((Icon, i) => (
        <div className={s.seat} key={i} aria-hidden="true">
          <Face type={i} />
          <span>
            <Icon size={18} />
            {["Frontend", "Design", "Marketing"][i]}
          </span>
        </div>
      ))}
      <Link href={href} className={s.free}>
        <Plus aria-hidden="true" />
        <strong>{en ? "Your seat" : "Twoje miejsce"}</strong>
      </Link>
    </div>
  );
}

/** Three frames of the same mark: one person, a team forming, a complete crew. */
export function StepBlocks({ filled }: { filled: number }) {
  return (
    <div className={s.stepBlocks} aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <i key={n} className={n <= filled ? `bc-b${n} bc-c${n}` : `bc-b${n} bc-free`} />
      ))}
    </div>
  );
}
