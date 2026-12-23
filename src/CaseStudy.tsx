import { labels } from "./model.js";
const fields = [
  "Problem",
  "Objective",
  "Dataset",
  "Contribution",
  "Methodology",
  "Workflow",
  "Stack",
  "Evaluation",
  "Results",
  "Limitations",
];
export function isCaseField(key: string) {
  return fields.includes(key);
}

function Workflow({ value }: { value: string }) {
  return (
    <div className="workflow">
      {value.split("\n").map((line, i) => {
        const steps = line
          .split(/→|->/)
          .map((x) => x.trim())
          .filter(Boolean);
        return steps.length ? (
          <ol key={i}>
            {steps.map((step, j) => (
              <li key={j}>{step}</li>
            ))}
          </ol>
        ) : null;
      })}
    </div>
  );
}

export function CaseStudy({
  data,
  en,
  title,
}: {
  data: Record<string, string>;
  en: boolean;
  title: string;
}) {
  const keys = fields.filter((k) => data[k]?.trim());
  if (!keys.length) return null;
  return (
    <details className="case">
      <summary>
        {en ? "Case study" : "Phân tích dự án"}
        <span className="sr"> · {title}</span>
      </summary>
      <dl>
        {keys.map((k) => (
          <div key={k}>
            <dt>{en ? k : labels[k] || k}</dt>
            <dd>{k === "Workflow" ? <Workflow value={data[k]} /> : data[k]}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
