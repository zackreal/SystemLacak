import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="grid-lines-dark overflow-hidden bg-[#1d1b19] px-5 pt-16 text-[#f4f3f0] sm:px-8">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4f3f0]">
                <Image src="/images/logo-mark.png" alt="" width={20} height={27} className="h-[27px] w-auto" />
              </span>
              <span className="leading-tight">
                <span className="block font-semibold">Bumi Charcoal</span>
                <span className="block text-[13px] text-[#f4f3f0]/60">PT Bumi Perkasa Nanjaya</span>
              </span>
            </div>
            <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-[#f4f3f0]/70">
              Indonesian maker and exporter of coconut shell charcoal briquettes, made to each customer&apos;s spec, under their own brand if they like.
            </p>
          </div>

          <div>
            <p className="text-[14px] font-medium">On this site</p>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#f4f3f0]/70">
              <li><Link href="/#products" className="transition hover:text-white">Products</Link></li>
              <li><Link href="/#quality" className="transition hover:text-white">How we make it</Link></li>
              <li><Link href="/#ordering" className="transition hover:text-white">How ordering works</Link></li>
              <li><Link href="/gallery" className="transition hover:text-white">Gallery</Link></li>
              <li><Link href="/insights" className="transition hover:text-white">Articles</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-[14px] font-medium">For customers</p>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#f4f3f0]/70">
              <li><Link href="/#rfq" className="transition hover:text-white">Request a quote</Link></li>
              <li><Link href="/login" className="transition hover:text-white">Track your order</Link></li>
              <li><Link href="/#company" className="transition hover:text-white">Company documents</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-[14px] font-medium">Talk to us</p>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#f4f3f0]/70">
              <li>
                <a
                  href="https://wa.me/620000000000?text=Hello%20Bumi%20Charcoal%2C%20I%27d%20like%20to%20ask%20about%20your%20coconut%20charcoal."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white"
                >
                  WhatsApp +62 800 0000 0000
                </a>
              </li>
              <li>
                <a href="mailto:export@example.com" className="transition hover:text-white">
                  export@example.com
                </a>
              </li>
              <li className="leading-relaxed">Alamat disamarkan, Penggilingan, Cakung, Jakarta Timur 13940</li>
              <li>Ships from Tanjung Emas, Semarang</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-[13px] text-[#f4f3f0]/50 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} PT Bumi Perkasa Nanjaya. NIB 0000000000000, NPWP 0000000000000000.</p>
          <p>Personal data is handled under Indonesia&apos;s Personal Data Protection Law (UU No. 27/2022).</p>
        </div>

        <p
          aria-hidden="true"
          className="mt-10 -mb-[0.22em] select-none whitespace-nowrap text-center text-[clamp(3rem,12.5vw,11.5rem)] leading-none font-semibold tracking-[-0.045em] text-[#f4f3f0]/[0.06]"
        >
          Bumi Charcoal
        </p>
      </div>
    </footer>
  );
}
