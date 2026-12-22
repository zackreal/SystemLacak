import { Anchor, Certificate, Cube, FileText, Package, Boat, Flask, Tag } from "@phosphor-icons/react/dist/ssr";

const items = [
  { Icon: Boat, text: "Loading at Tanjung Emas, Semarang (IDSRG)" },
  { Icon: Anchor, text: "FOB, CFR or CIF to the port you name" },
  { Icon: Cube, text: "20ft and 40ft high cube containers" },
  { Icon: Flask, text: "Independent lab report for every batch" },
  { Icon: FileText, text: "UN 1361 dangerous goods paperwork included" },
  { Icon: Certificate, text: "Certificate of origin, MSDS and PEB" },
  { Icon: Package, text: "Bulk cartons or retail boxes" },
  { Icon: Tag, text: "Private label on request" },
];

/** A slow, endless strip of export facts. Pauses on hover; stops for reduced motion. */
export function ExportTicker() {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map(({ Icon, text }) => (
        <li key={text} className="flex items-center gap-2.5 px-7 text-[14px] whitespace-nowrap text-[#f5f4f0]/85">
          <Icon size={18} weight="duotone" className="text-[#e2a066]" />
          {text}
          <span className="ml-7 h-1 w-1 rounded-full bg-[#f5f4f0]/25" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker overflow-hidden border-y border-black bg-[#1d1b19] py-4">
      <div className="ticker-track flex w-max motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
