"use server";

import { prisma } from "@/lib/prisma";
import { nextNumber } from "@/lib/domain/sequence";
import { normalizeIncoterm, normalizeProductLine } from "@/lib/domain/constants";

// Batas panjang isian agar formulir publik tidak bisa dipakai untuk membanjiri database
const LIMITS = { short: 80, medium: 160, long: 300, notes: 1500 } as const;
const clip = (v: string | undefined | null, max: number) => (v ?? "").trim().slice(0, max);

export interface InquiryFormData {
  productCategory: string;
  specificationDetail?: string;
  packagingPreference?: string;
  volume: string;
  destinationCountry: string;
  destinationPort?: string;
  incotermPreference?: string;
  companyName: string;
  contactName: string;
  businessEmail: string;
  phone: string;
  notes?: string;
}

export interface InquiryResponse {
  success: boolean;
  referenceCode?: string;
  error?: string;
}

export async function submitInquiry(data: InquiryFormData): Promise<InquiryResponse> {
  try {
    // Basic server-side validation
    if (!data.companyName?.trim()) {
      return { success: false, error: "Company name is required." };
    }
    if (!data.contactName?.trim()) {
      return { success: false, error: "Contact person name is required." };
    }
    if (!data.businessEmail?.trim() || !data.businessEmail.includes("@")) {
      return { success: false, error: "A valid business email address is required." };
    }
    if (!data.phone?.trim()) {
      return { success: false, error: "Phone / WhatsApp number is required." };
    }
    if (!data.productCategory?.trim()) {
      return { success: false, error: "Product selection is required." };
    }
    if (!data.volume?.trim()) {
      return { success: false, error: "Estimated order volume is required." };
    }
    if (!data.destinationCountry?.trim()) {
      return { success: false, error: "Destination country is required." };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.businessEmail.trim())) {
      return { success: false, error: "A valid business email address is required." };
    }

    const inquiry = await prisma.$transaction(async (tx) => {
      // Nomor RFQ dari Counter atomik: aman dari bentrok dan dari urutan string (RFQ-2026-1000)
      const referenceCode = await nextNumber(tx, "RFQ");
      return tx.inquiry.create({
        data: {
          referenceCode,
          productCategory: normalizeProductLine(data.productCategory),
          specificationDetail: clip(data.specificationDetail, LIMITS.medium),
          packagingPreference: clip(data.packagingPreference, LIMITS.medium),
          volume: clip(data.volume, LIMITS.short),
          destinationCountry: clip(data.destinationCountry, LIMITS.short),
          destinationPort: clip(data.destinationPort, LIMITS.medium),
          incotermPreference: normalizeIncoterm(data.incotermPreference),
          companyName: clip(data.companyName, LIMITS.medium),
          contactName: clip(data.contactName, LIMITS.short * 1.5),
          businessEmail: clip(data.businessEmail, LIMITS.medium).toLowerCase(),
          phone: clip(data.phone, 40),
          notes: clip(data.notes, LIMITS.notes),
          status: "new",
          sourcePage: "/",
        },
      });
    });

    const admins = await prisma.user.findMany({
      where: { role: "admin", status: "active" },
      select: { id: true },
    });

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((adm) => ({
          userId: adm.id,
          type: "alert",
          title: `New RFQ Lead: ${inquiry.referenceCode}`,
          message: `${inquiry.companyName} (${inquiry.destinationCountry}) requested ${inquiry.volume} of ${inquiry.productCategory}.`,
        })),
      });
    }

    return {
      success: true,
      referenceCode: inquiry.referenceCode,
    };
  } catch (err) {
    console.error("Failed to submit RFQ inquiry:", err);
    return {
      success: false,
      error: "We were unable to process your request at this moment. Please try again or contact us directly via WhatsApp.",
    };
  }
}
