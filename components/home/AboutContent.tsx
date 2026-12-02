import Image from "next/image";

const BRAND_LOGOS = [
  { file: "01.png", name: "INAKI (Ikatan Nasional Analis Kebijakan)" },
  { file: "02.png", name: "Jarit" },
  { file: "03.png", name: "Royalines" },
  { file: "04.png", name: "Quranic" },
  { file: "05.png", name: "Yayasan Pendidikan Tinggi Tarakanita" },
  { file: "07.png", name: "Yayasan Batik Indonesia" },
  { file: "08.png", name: "Laut Timur" },
  { file: "09.png", name: "Rakamin Academy" },
  { file: "11.png", name: "Tut Wuri Handayani" },
  { file: "12.png", name: "KemenkopUKM" },
  { file: "13.png", name: "Narasi" },
  { file: "14.png", name: "XL Axiata" },
  { file: "15.png", name: "INA Digital" },
  { file: "16.png", name: "Peruri" },
  { file: "17.png", name: "Telkom Indonesia" },
];

const MARQUEE_ITEMS = [
  ...BRAND_LOGOS.map((brand) => ({ ...brand, isDuplicate: false })),
  ...BRAND_LOGOS.map((brand) => ({ ...brand, isDuplicate: true })),
];

export default function AboutContent() {
  return (
    <>
      <div className="about-hero">
        <h2>“What if we tried something different?”</h2>
        <p className="lede">
          It’s the question I’ve kept asking myself throughout five years of designing.
        </p>
      </div>

      <div className="about-bottom-stack">
        <div className="brands-marquee-wrap">
          <span className="brands-marquee-label">Clients & Brands</span>
          <div className="brands-marquee" aria-label="Brand partners carousel">
            <div className="brands-track">
              {MARQUEE_ITEMS.map((brand, i) => (
                <div
                  key={`${brand.file}-${i}`}
                  className="brand-logo-item"
                  aria-hidden={brand.isDuplicate || undefined}
                >
                  <Image
                    src={`/brands/${brand.file}`}
                    alt={brand.isDuplicate ? "" : brand.name}
                    width={130}
                    height={48}
                    sizes="130px"
                    loading="lazy"
                    className="brand-logo-img"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
