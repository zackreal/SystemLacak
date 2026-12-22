"use client";

import { normalizeIncoterm, normalizeProductLine } from "@/lib/domain/constants";
import { mutate, newId, nextNumber, notify, userIdsByRole } from "@/lib/demo/store";

export interface InquiryFormData {
  productCategory: string; specificationDetail?: string; packagingPreference?: string; volume: string; destinationCountry: string;
  destinationPort?: string; incotermPreference?: string; companyName: string; contactName: string; businessEmail: string; phone: string; notes?: string;
}
export interface InquiryResponse { success: boolean; referenceCode?: string; error?: string }

const clip = (v: string | undefined, max: number) => (v ?? "").trim().slice(0, max);

/** Demo: permintaan hanya disimpan di browser ini dan tidak dikirim ke siapa pun. */
export async function submitInquiry(data: InquiryFormData): Promise<InquiryResponse> {
  if (!data.companyName.trim()) return { success: false, error: "Company name is required." };
  if (!data.contactName.trim()) return { success: false, error: "Contact person name is required." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.businessEmail.trim())) return { success: false, error: "A valid business email address is required." };
  if (!data.phone.trim()) return { success: false, error: "Phone / WhatsApp number is required." };
  if (!data.volume.trim()) return { success: false, error: "Estimated order volume is required." };
  if (!data.destinationCountry.trim()) return { success: false, error: "Destination country is required." };
  return mutate((s) => {
    const referenceCode = nextNumber(s, "RFQ");
    const row = {
      id: newId("rfq"), referenceCode, productCategory: normalizeProductLine(data.productCategory), specificationDetail: clip(data.specificationDetail, 160),
      packagingPreference: clip(data.packagingPreference, 160), volume: clip(data.volume, 80), destinationCountry: clip(data.destinationCountry, 80),
      destinationPort: clip(data.destinationPort, 160), incotermPreference: normalizeIncoterm(data.incotermPreference), companyName: clip(data.companyName, 160),
      contactName: clip(data.contactName, 120), businessEmail: clip(data.businessEmail, 160).toLowerCase(), phone: clip(data.phone, 40), notes: clip(data.notes, 1500),
      status: "new", lostReason: null, createdAt: new Date().toISOString(),
    };
    s.inquiries.unshift(row);
    notify(s, userIdsByRole(s, "admin"), { type: "alert", title: `New RFQ Lead: ${referenceCode}`, message: `${row.companyName} (${row.destinationCountry}) requested ${row.volume} of ${row.productCategory}.` });
    return { success: true, referenceCode };
  });
}
