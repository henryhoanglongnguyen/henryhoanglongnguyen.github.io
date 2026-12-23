import { labels, urlKeys, type Block, type Lang, type Site } from "./model.js";
import { CaseStudy, isCaseField } from "./CaseStudy.js";
const titles: Record<string, string[]> = {
  news: ["Tin mới", "News"],
  project: ["Dự án tiêu biểu", "Selected Projects"],
  research: ["Nghiên cứu", "Research"],
  awards: ["Giải thưởng", "Honors and Awards"],
  certification: ["Chứng chỉ", "Certifications"],
  education: ["Học vấn", "Education"],
  experience: ["Kinh nghiệm", "Experience"],
};
const icons = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-5.5 5.5-5.5 14.5 0 20 5.5-5.5 5.5-14.5 0-20Z",
  down: "m6 9 6 6 6-6",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  link: "M10 14l4-4 M8 10l-3 3a4 4 0 0 0 6 6l3-3 M16 14l3-3a4 4 0 0 0-6-6l-3 3",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  document: "M6 2h8l5 5v15H6z M14 2v6h5M9 12h7m-7 4h5",
  code: "M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
const menu: Record<string, string[]> = {
  ...titles,
  skills: ["Kỹ năng", "Skills"],
  project: ["Dự án", "Projects"],
  awards: ["Giải thưởng", "Awards"],
};
export function Page({
  site,
  lang,
  cv,
  logo,
}: {
  site: Site;
  lang: Lang;
  cv?: string;
  logo: string;
}) {
  const en = lang === "en",
    n = Number(en);
  const hero = site.sections.find((b) => b.kind === "hero")!;
  const contacts = site.sections.filter((b) => b.kind === "contact");
  const content = site.sections.filter(
    (b) => b.kind !== "hero" && b.kind !== "contact",
  );
  const groups = new Map<string, Block[]>();
  for (const b of content) {
    const key = Object.hasOwn(titles, b.kind) ? b.kind : "#" + b.id;
    groups.set(key, [...(groups.get(key) || []), b]);
  }
  const records = [...groups.values()];
  for (const row of records)
    if (row[0].kind === "news")
      row.sort(
        (x, y) =>
          Number(!!y.event?.pin) - Number(!!x.event?.pin) ||
          (y.event?.date || y[lang].subtitle || "").localeCompare(
            x.event?.date || x[lang].subtitle || "",
          ),
      );
  const nav = records
    .map((g) => g[0])
    .filter((b) => b.kind === "about" || Object.hasOwn(menu, b.kind));
  const navLabel = (b: Block) =>
    b.kind === "about" ? b[lang].title : menu[b.kind][n];
  const avatarFallback =
    site.brand.toUpperCase() === "NHL" ? (
      <img src={logo} alt="NHL" width="66" height="30" />
    ) : (
      site.brand || "Portfolio"
    );
  function reference(text: string) {
    const project = content.find(
      (p) => p.kind === "project" && text.includes(p[lang].title),
    );
    if (!project) return text;
    const name = project[lang].title,
      pos = text.indexOf(name);
    return (
      <>
        {text.slice(0, pos)}
        <a href={"#" + project.id}>{name}</a>
        {text.slice(pos + name.length)}
      </>
    );
  }
  function body(b: Block) {
    const { title, subtitle: sub, text = "", url, fields: data = {} } = b[lang];
    const related = content.find(
      (p) => p.id === b.event?.related && p.kind === "project",
    );
    const news = b.kind === "news" || b.kind === "awards";
    return (
      <div key={b.id} className={"entry " + b.kind}>
        {news && <time>{b.event?.date || sub}</time>}
        <div>
          {titles[b.kind] && (
            <h3>
              {b.event?.pin ? "★ " : ""}
              {b[lang].title}
            </h3>
          )}
          {!news && sub && <div className="meta">{b[lang].subtitle}</div>}
          {b.kind === "interests" || b.kind === "skills" ? (
            <ul>
              {text
                .split("\n")
                .filter(Boolean)
                .map((x, i) => {
                  const at = b.kind === "skills" ? x.indexOf(" · ") : -1;
                  return (
                    <li key={i}>
                      {at < 0 ? (
                        x
                      ) : (
                        <>
                          <strong>{x.slice(0, at)}</strong> ·{" "}
                          {reference(x.slice(at + 3))}
                        </>
                      )}
                    </li>
                  );
                })}
            </ul>
          ) : (
            text
              .split("\n\n")
              .filter(Boolean)
              .map((x, i) => (
                <p key={i}>{b.kind === "about" ? reference(x) : x}</p>
              ))
          )}
          {Object.entries(data)
            .filter(([k, x]) => x && !(b.kind === "project" && isCaseField(k)))
            .map(([k, x]) =>
              urlKeys.includes(k) ? (
                <a className="resource" href={x} key={k}>
                  {en ? k : labels[k] || k} ↗
                </a>
              ) : (
                <div key={k}>
                  <b>{en ? k : labels[k] || k}</b>
                  {b.kind === "education" ? ": " : " · "}
                  {x}
                </div>
              ),
            )}
          {url && (
            <a className="resource" href={url}>
              {title} ↗
            </a>
          )}
          {related && (
            <a href={"#" + related.id}>
              {en ? "Project details" : "Xem dự án"} →
            </a>
          )}
          {b.kind === "project" && (
            <CaseStudy title={title} en={en} data={data} />
          )}
        </div>
      </div>
    );
  }
  return (
    <div
      id="top"
      lang={lang}
      className="site"
      data-title={[hero[lang].title, hero[lang].subtitle]
        .filter(Boolean)
        .join(" — ")}
      data-description={hero[lang].text ?? ""}
    >
      <header>
        <div className="bar">
          <a
            className="home-link"
            href="#top"
            aria-label={en ? "Home" : "Trang chủ"}
          >
            <Icon name="home" />
          </a>
          {nav.length > 0 && (
            <button
              className="menu"
              aria-controls="navigation"
              aria-expanded="false"
            >
              <span>{navLabel(nav[0])}</span>
              <Icon name="down" />
            </button>
          )}
          <nav
            id="navigation"
            aria-label={en ? "Main navigation" : "Điều hướng chính"}
          >
            {nav.map((b) => (
              <a key={b.id} href={"#" + b.id} aria-current={nav[0] === b}>
                {navLabel(b)}
              </a>
            ))}
          </nav>
          <div className="preferences">
            <button
              className="language"
              aria-label={en ? "Tiếng Việt" : "English"}
            >
              <Icon name="globe" />
              {en ? "VI" : "EN"}
            </button>
            <button
              aria-label={en ? "Change theme" : "Đổi giao diện"}
              className="theme-switch"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <g className="sun">
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3" />
                </g>
                <path className="moon" d="M21 14A9 9 0 0110 3a8 8 0 0011 11Z" />
              </svg>
            </button>
          </div>
        </div>
      </header>
      <div className="columns">
        <div className="profile" id={hero.id}>
          {hero.avatar?.shape !== "hidden" && (
            <div className={"avatar " + (hero.avatar?.shape ?? "circle")}>
              {hero.avatar?.src ? (
                <img alt="" src={hero.avatar.src} />
              ) : (
                avatarFallback
              )}
            </div>
          )}
          <div className="bio">
            <h1>{hero[lang].title}</h1>
            <strong>{hero[lang].subtitle}</strong>
            <div>{hero[lang].fields?.Location}</div>
            <div>{hero[lang].fields?.Institution}</div>
          </div>
          <p>{hero[lang].text}</p>
          <div className="social">
            {cv && (
              <div className="cvActions">
                <a
                  className="cv"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={cv}
                >
                  <Icon name="document" />
                  {en ? "View CV" : "Xem CV"}
                </a>
                <a href={cv} download="CV.pdf">
                  <Icon name="download" />
                  {en ? "Download CV" : "Tải CV"}
                </a>
              </div>
            )}
            {contacts.map((b) => (
              <a id={b.id} key={b.id} href={b[lang].url!}>
                <Icon
                  name={
                    b[lang].url!.startsWith("mailto:")
                      ? "mail"
                      : b[lang].url!.includes("github.com/")
                        ? "code"
                        : "link"
                  }
                />
                {b[lang].title}
              </a>
            ))}
          </div>
        </div>
        <main>
          {records.map(([b, ...others]) => (
            <section key={b.id} id={b.id}>
              <h2>{titles[b.kind]?.[n] || b[lang].title}</h2>
              {body(b)}
              {others.map((x) => (
                <div id={x.id} key={x.id}>
                  {body(x)}
                </div>
              ))}
            </section>
          ))}
          {(contacts.length > 0 || cv) && (
            <div className="closing">
              <h2>{en ? "Contact" : "Liên hệ"}</h2>
              <p>
                {en
                  ? "Interested in discussing a project, a research question or a job opportunity?"
                  : "Bạn muốn trao đổi về một dự án, đề tài nghiên cứu hoặc cơ hội làm việc?"}
              </p>
              <div>
                {contacts.map((b) => (
                  <a key={b.id} href={b[lang].url!}>
                    {b[lang].title}
                  </a>
                ))}
                {cv && (
                  <a href={cv} target="_blank" rel="noopener noreferrer">
                    {en ? "View CV" : "Xem CV"} ↗
                  </a>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
      <footer>
        <span>
          © <time className="year">{new Date().getFullYear()}</time>{" "}
          {hero[lang].title}.{" "}
          <span className="rights">
            {en ? "All rights reserved." : "Bảo lưu mọi quyền."}
          </span>
        </span>
        <a href="#top">{en ? "Back to top" : "Về đầu trang"} ↑</a>
      </footer>
    </div>
  );
}
