/**
 * Identitas dan kontak perusahaan. Nilai bawaan sengaja disamarkan karena repo ini publik.
 * Isi nilai asli di .env (lihat .env.example); jangan menulisnya di berkas yang di-commit.
 */
export const company = {
  nib: process.env.NEXT_PUBLIC_COMPANY_NIB || "•••• •••• •••••",
  npwp: process.env.NEXT_PUBLIC_COMPANY_NPWP || "•••• •••• •••• ••••",
  whatsapp: process.env.NEXT_PUBLIC_COMPANY_WHATSAPP || "",
  whatsappLabel: process.env.NEXT_PUBLIC_COMPANY_WHATSAPP_LABEL || "+62 ••• •••• ••••",
  email: process.env.NEXT_PUBLIC_COMPANY_EMAIL || "export@example.com",
  address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS || "Jakarta Timur, Indonesia",
  legalDocs: [
    process.env.NEXT_PUBLIC_COMPANY_LEGAL_DOC_1 || "/images/legalitas-samar-1.webp",
    process.env.NEXT_PUBLIC_COMPANY_LEGAL_DOC_2 || "/images/legalitas-samar-2.webp",
  ],
};

export function whatsappUrl(text?: string): string {
  return `https://wa.me/${company.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
