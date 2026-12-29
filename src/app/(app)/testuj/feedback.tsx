import { TestForm } from "./forms";
export function Feedback({
  en,
  id,
  questions,
  swap = false,
}: {
  en: boolean;
  id: string;
  questions: string[];
  swap?: boolean;
}) {
  const t = (pl: string, eng: string) => (en ? eng : pl);
  return (
    <div className="grid gap-3 mt-4">
      {" "}
      <small>
        {t(
          "Link prowadzi poza Buildcreww. Użyj danych testowych i ukryj prywatne informacje na zrzucie.",
          "External link. Use test data and hide private details in screenshots.",
        )}
      </small>
      <TestForm
        en={en}
        op={swap ? "submit" : "review"}
        id={id}
        label={t("Wyślij opinię", "Send review")}
      >
        <label>
          {t("Ocena", "Rating")}
          <select name="rating" required defaultValue="">
            <option disabled value="">
              {t("Wybierz ocenę", "Choose a rating")}
            </option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n}/5
              </option>
            ))}
          </select>
        </label>
        {questions.map((x, i) => (
          <label key={i}>
            {x}
            <textarea required maxLength={500} name="answer" />
          </label>
        ))}
        <label>
          {t(
            "Co działa dobrze, a co warto poprawić? (min. 30 znaków)",
            "What worked and what could improve? (min. 30 characters)",
          )}
          <textarea
            name="feedback"
            required
            minLength={30}
            maxLength={2500}
            rows={4}
          />
        </label>
        <label>
          {t(
            "Błędy i kroki do odtworzenia (opcjonalnie)",
            "Bugs and steps to reproduce (optional)",
          )}
          <textarea name="bugs" maxLength={1500} />
        </label>
        <label>
          {t(
            "Zrzut ekranu (opcjonalnie, do 3 MB)",
            "Screenshot (optional, up to 3 MB)",
          )}
          <input
            type="file"
            name="image"
            accept="image/png,image/jpeg,image/webp"
          />
        </label>
        <label>
          {t(
            "Link HTTPS do nagrania ekranu (opcjonalnie)",
            "HTTPS link to a screen recording (optional)",
          )}
          <input
            type="url"
            name="video"
            maxLength={1000}
            placeholder="https://"
          />
        </label>
      </TestForm>
    </div>
  );
}
