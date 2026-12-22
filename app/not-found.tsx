import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <main className="site flex min-h-[100dvh] items-center justify-center px-6 py-16">
      <div className="w-full max-w-md text-center">
        <Image src="/images/logo-mark.png" alt="Bumi Charcoal" width={30} height={40} className="mx-auto h-10 w-auto" />
        <h1 className="mt-8 text-[32px] font-semibold tracking-[-0.02em]">We can&apos;t find that page</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[var(--color-tx-soft)]">
          The link may be old, or the address may have a typo. The home page is a good place to start again.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <Link href="/" className="p-btn p-btn-primary">
            Go to the home page
          </Link>
          <Link href="/login" className="p-btn p-btn-quiet">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
