export type Lang = "vi" | "en";

export type Entry = {
  title: string;
  subtitle?: string;
  text?: string;
  url?: string;
  fields?: Record<string, string>;
};
export type Block = {
  id: string;
  kind: string;
  avatar?: { src: string; shape: string };
  event?: { date: string; pin?: boolean; related?: string };
  vi: Entry;
  en: Entry;
};
export type Site = {
  brand: string;
  sections: Block[];
};

export function safe(url: string) {
  return (
    /^(https:\/\/[^\s/@]+(?:\/\S*)?|mailto:[^\s?]+@[^\s?]+)$/i.test(url) &&
    !url.includes("\\") &&
    URL.canParse(url)
  );
}
export const urlKeys = [
  "GitHub",
  "Demo",
  "Report",
  "Presentation",
  "Thumbnail",
  "Diagram",
  "Paper",
  "Code",
  "Slides",
  "Poster",
  "Evidence",
  "Credential",
];

export const labels: Record<string, string> = {
  Location: "Địa điểm",
  Institution: "Đơn vị",
  Category: "Phân loại",
  Duration: "Thời gian",
  Problem: "Bài toán",
  Objective: "Mục tiêu",
  Dataset: "Dữ liệu",
  Contribution: "Đóng góp",
  Methodology: "Phương pháp",
  Workflow: "Quy trình",
  Stack: "Công nghệ",
  Evaluation: "Đánh giá",
  Results: "Kết quả",
  Limitations: "Giới hạn",
  Report: "Báo cáo",
  Presentation: "Thuyết trình",
  Thumbnail: "Ảnh dự án",
  Diagram: "Sơ đồ",
  Authors: "Tác giả",
  Advisor: "Hướng dẫn",
  Abstract: "Tóm tắt",
  Venue: "Nơi công bố",
  Year: "Năm",
  Status: "Trạng thái",
  Paper: "Bài báo",
  Code: "Mã nguồn",
  Degree: "Bậc học",
  Major: "Chuyên ngành",
  Start: "Bắt đầu",
  End: "Kết thúc",
  Coursework: "Học phần",
  Thesis: "Luận văn",
  Honors: "Thành tích",
  Organizer: "Tổ chức",
  Evidence: "Minh chứng",
  Issuer: "Đơn vị cấp",
  Issued: "Ngày cấp",
  Expires: "Hết hạn",
  Credential: "Xác minh",
};

export function validate(site: Site) {
  if (
    !site ||
    typeof site.brand !== "string" ||
    !Array.isArray(site.sections) ||
    site.sections.filter((b) => b.kind === "hero").length !== 1
  )
    throw Error("Expected a brand and exactly one hero");
  const ids = new Set(["top", "navigation", "translation"]);
  for (const b of site.sections) {
    if (
      !/^[\w-]+$/.test(b.id) ||
      !b.id ||
      ids.has(b.id) ||
      !/^[a-z]+$/.test(b.kind) ||
      !b.kind ||
      "state" in b
    )
      throw Error("Invalid section or duplicate id: " + b.id);
    ids.add(b.id);
    if (
      b.avatar &&
      (!["circle", "square", "hidden"].includes(b.avatar.shape) ||
        (b.avatar.src &&
          !/^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]+$/.test(b.avatar.src)))
    )
      throw Error("Invalid avatar");
    if (b.event && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(b.event.date))
      throw Error("Invalid event date");
    for (const lang of ["en", "vi"] as const) {
      const entry = b[lang];
      if (
        !entry?.title?.trim() ||
        [entry.text, entry.subtitle, entry.url].some(
          (x) => x !== undefined && typeof x !== "string",
        ) ||
        (entry.url && !safe(entry.url)) ||
        (b.kind === "contact" && !entry.url)
      )
        throw Error("Invalid content or link: " + b.id + " / " + lang);
      for (const [key, value] of Object.entries(entry.fields ?? {})) {
        if (
          typeof value !== "string" ||
          (urlKeys.includes(key) && !safe(value))
        )
          throw Error("Invalid field: " + b.id + " / " + key);
      }
    }
  }
}
