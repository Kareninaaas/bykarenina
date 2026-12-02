const EXPERIENCES = [
  { role: "Sr. UX & Motion Designer", org: "BusyPeople LLC · WA, Seattle", date: "2024 – Now" },
  { role: "Technical Writer", org: "Perum Peruri · Jakarta", date: "2025 – 2026" },
  { role: "UI/UX Designer", org: "Telkom Indonesia · Jakarta", date: "2022 – 2023" },
  { role: "UI/UX Designer", org: "Narasi TV · Jakarta", date: "2021" },
  { role: "UI/UX Designer", org: "Weekend Inc · Jakarta", date: "2021" },
];

export default function ExperienceContent() {
  return (
    <div className="inner">
      <span className="eyebrow">Experience</span>
      <ol className="exp-list">
        {EXPERIENCES.map((exp) => (
          <li key={`${exp.role}-${exp.org}`} className="exp-item">
            <div className="exp-role">
              <b>{exp.role}</b>
              <small>{exp.org}</small>
            </div>
            <em className="exp-date">{exp.date}</em>
          </li>
        ))}
      </ol>

      <div className="exp-interest">
        <span className="exp-interest-label">Interest:</span>
        <span className="exp-interest-text">
          Books (Design &amp; Islamic Philosophy), Gastronomy (Asian Cuisine), Technology
        </span>
      </div>
    </div>
  );
}
