const ARCHIVE_ITEMS = [
  { date: "2026", name: "Temu Karsa", cat: "Legal Consultant", href: "https://www.temukarsa.com/" },
  { date: "2025", name: "Jarit", cat: "Fashion" },
  { date: "2025", name: "Karacitra Indonesia", cat: "Cultural Publishing", href: "https://www.karacitra.id/" },
  { date: "2024", name: "Ros Pesona Alam", cat: "Landscaping Service", href: "https://www.rospesonaalam.co.id/" },
  { date: "2024", name: "Sericomplongan", cat: "Culture Documentary" },
  { date: "2024", name: "Emteka", cat: "Educational Technology", href: "https://www.emteka.id/" },
  { date: "2022", name: "Narasi Academy", cat: "News & Media", href: "https://narasi.tv/academy" },
];

export default function ArchiveContent() {
  return (
    <div className="inner works-archive-inner">
      <span className="eyebrow">Archive</span>
      <div className="works-archive-container">
        <div className="works-archive-header">
          <div className="col-date">YEAR</div>
          <div className="col-name">NAME</div>
          <div className="col-cat">CATEGORY</div>
        </div>

        <div className="works-archive-list">
          {ARCHIVE_ITEMS.map((item) =>
            item.href ? (
              <a
                key={`${item.date}-${item.name}`}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="works-archive-row"
              >
                <span className="col-date">{item.date}</span>
                <span className="col-name">{item.name}</span>
                <span className="col-cat">{item.cat}</span>
              </a>
            ) : (
              <div key={`${item.date}-${item.name}`} className="works-archive-row">
                <span className="col-date">{item.date}</span>
                <span className="col-name">{item.name}</span>
                <span className="col-cat">{item.cat}</span>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
