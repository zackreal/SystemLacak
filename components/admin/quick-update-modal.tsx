"use client";

import { useState } from "react";
import { quickUpdateOrderAction } from "@/app/actions/orders";
import { fromWibInputValue, toWibInputValue } from "@/lib/format";
import { SpinnerGap, ArrowSquareOut, UploadSimple, FilePdf } from "@phosphor-icons/react";
import { ModalShell, FormError } from "@/components/portal/modal-shell";
import { Journey } from "@/components/portal/journey";

interface Milestone {
  id: string;
  code: string;
  name: string;
  sequence: number;
}

interface OrderItem {
  id: string;
  orderNo: string;
  blNumber: string | null;
  carrierName: string | null;
  currentMilestoneId: string;
  currentMilestone: Milestone;
  internalReferenceUrl: string | null;
  etaCurrent: string;
  etd: string | null;
  status: string;
  isDelayFlagged: boolean;
}

interface QuickUpdateModalProps {
  order: OrderItem;
  allMilestones: Milestone[];
  onClose: () => void;
  onSuccess: () => void;
}

export function QuickUpdateModal({
  order,
  allMilestones,
  onClose,
  onSuccess,
}: QuickUpdateModalProps) {
  const [toMilestoneId, setToMilestoneId] = useState<string>(order.currentMilestoneId);
  const [locationNote, setLocationNote] = useState<string>("");
  const [delayNote, setDelayNote] = useState<string>("");
  const [newEta, setNewEta] = useState<string>("");
  const [blNumber, setBlNumber] = useState<string>(order.blNumber || "");
  const [carrierName, setCarrierName] = useState<string>(order.carrierName || "");
  const [reason, setReason] = useState<string>("");
  const [visibleToClient, setVisibleToClient] = useState<boolean>(true);
  // Waktu kejadian sebenarnya (WIB). Default sekarang; bisa diisi mundur bila update telat dicatat.
  const [eventAtLocal, setEventAtLocal] = useState<string>(toWibInputValue());
  const [newEtd, setNewEtd] = useState<string>("");
  const [isDelayFlagged, setIsDelayFlagged] = useState<boolean>(order.isDelayFlagged);

  // Document attachment & real PDF upload fields
  const [docTitle, setDocTitle] = useState<string>("");
  const [docType, setDocType] = useState<string>("BL");
  const [docVisibility, setDocVisibility] = useState<"client" | "internal">("client");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  // true bila update order sudah tersimpan tetapi PDF-nya belum terunggah
  const [updateSaved, setUpdateSaved] = useState<boolean>(false);

  const selectedMilestone = allMilestones.find((m) => m.id === toMilestoneId);
  const currentSeq = order.currentMilestone.sequence;
  const targetSeq = selectedMilestone ? selectedMilestone.sequence : currentSeq;

  // Lompat atau mundur tahap wajib alasan. Mengubah tahap order yang sudah tiba = koreksi, juga wajib alasan.
  const isSkipOrBacktrack = targetSeq - currentSeq !== 1 && targetSeq !== currentSeq;
  const isCorrection = order.status === "arrived" && targetSeq !== currentSeq;
  const requiresReason = isSkipOrBacktrack || isCorrection;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (requiresReason && !reason.trim()) {
      setErrorMsg("Add a short reason for this change of step.");
      return;
    }
    if (!eventAtLocal) {
      setErrorMsg("Add when this happened.");
      return;
    }

    setIsLoading(true);

    // Percobaan ulang setelah PDF gagal: update sudah tercatat, jadi hanya unggahan yang diulang.
    let saved = updateSaved;

    try {
      if (!saved) {
        const res = await quickUpdateOrderAction({
          orderId: order.id,
          toMilestoneId,
          locationNote,
          delayNote,
          eventAt: fromWibInputValue(eventAtLocal).toISOString(),
          newEta: newEta || undefined,
          newEtd: newEtd || undefined,
          blNumber,
          carrierName,
          isDelayFlagged,
          reason: reason || undefined,
          visibleToClient,
        });

        if (!res.success) {
          setErrorMsg(res.error || "The update wasn't saved. Try again.");
          setIsLoading(false);
          return;
        }
        saved = true;
        setUpdateSaved(true);
      }

      if (pdfFile) {
        const uploadBody = new FormData();
        uploadBody.append("file", pdfFile);
        uploadBody.append("title", docTitle.trim() || pdfFile.name);
        uploadBody.append("type", docType);
        uploadBody.append("visibility", docVisibility);

        const uploadRes = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/documents`, {
          method: "POST",
          body: uploadBody,
        });
        const uploadJson = await uploadRes.json().catch(() => ({}));
        if (!uploadRes.ok) {
          setErrorMsg(
            `The update was saved, but the PDF didn't upload. ${uploadJson.error || ""} Try the PDF again, or close this and add it later from the order details.`.replace(/\s+/g, " ")
          );
          setIsLoading(false);
          return;
        }
      }

      onSuccess();
      onClose();
    } catch {
      setErrorMsg(
        saved
          ? "The update was saved, but the PDF didn't upload because the server couldn't be reached. Try the PDF again."
          : "Couldn't reach the server. Check your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Menutup setelah update tersimpan tetap harus menyegarkan daftar order
  const handleClose = () => {
    if (isLoading) return;
    if (updateSaved) onSuccess();
    onClose();
  };

  const footer = (
    <>
      <button type="button" onClick={handleClose} className="p-btn p-btn-ghost">
        {updateSaved ? "Close" : "Cancel"}
      </button>
      <button type="submit" disabled={isLoading} className="p-btn p-btn-primary">
        {isLoading && <SpinnerGap size={16} className="animate-spin" />}
        {updateSaved ? (isLoading ? "Uploading…" : pdfFile ? "Upload PDF again" : "Done") : isLoading ? "Saving…" : "Save update"}
      </button>
    </>
  );

  return (
    <ModalShell
      title={`Update ${order.orderNo}`}
      subtitle={<>Now at step {currentSeq}: {order.currentMilestone.name}</>}
      onClose={handleClose}
      onSubmit={handleSubmit}
      footer={footer}
    >
      {errorMsg && <FormError>{errorMsg}</FormError>}

      {/* Terkunci setelah tersimpan: perubahan di sini tidak akan dikirim lagi */}
      <fieldset disabled={updateSaved} className={`min-w-0 ${updateSaved ? "opacity-60" : ""}`}>
      {/* What happened */}
      <div className="space-y-4">
        <div>
          <label htmlFor="qu-step" className="p-label">Move to</label>
          <select id="qu-step" value={toMilestoneId} onChange={(e) => setToMilestoneId(e.target.value)} className="p-input">
            {allMilestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.sequence}. {m.name}
                {m.sequence === currentSeq ? " (current)" : m.sequence === currentSeq + 1 ? " (next)" : ""}
              </option>
            ))}
          </select>
          <Journey step={targetSeq} total={allMilestones.length} className="mt-3" />
        </div>

        {requiresReason && (
          <div className="rounded-xl bg-[var(--color-sun-tint)] p-4">
            <label htmlFor="qu-reason" className="text-sm font-medium text-[var(--color-sun)]">
              {isCorrection
                ? "This order has already arrived, so this counts as a correction. Why are you changing it?"
                : targetSeq < currentSeq
                ? `You're moving back from step ${currentSeq} to ${targetSeq}. What happened?`
                : `You're skipping from step ${currentSeq} to ${targetSeq}. Why?`}
            </label>
            <textarea
              id="qu-reason"
              required
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="For example: customs cleared early, carrier changed the schedule"
              className="p-input mt-2"
            />
            <p className="mt-1.5 text-xs text-[var(--color-tx-soft)]">The owner gets notified about corrections and steps back.</p>
          </div>
        )}

        <div>
          <label htmlFor="qu-note" className="p-label">Note for this update</label>
          <input
            id="qu-note"
            type="text"
            value={locationNote}
            onChange={(e) => setLocationNote(e.target.value)}
            placeholder="For example: vessel passed the Singapore Strait"
            className="p-input"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="qu-event-at" className="p-label">When it happened (WIB)</label>
            <input
              id="qu-event-at"
              type="datetime-local"
              required
              value={eventAtLocal}
              max={toWibInputValue(new Date(Date.now() + 3_600_000))}
              onChange={(e) => setEventAtLocal(e.target.value)}
              className="p-input"
            />
            <p className="p-hint">Change it if you&apos;re logging this late.</p>
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[var(--color-canvas)] p-4 sm:mt-6">
            <input
              id="qu-delay-flag"
              type="checkbox"
              checked={isDelayFlagged}
              onChange={(e) => setIsDelayFlagged(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--color-sun)]"
            />
            <span className="text-sm">
              <span className="font-medium">Running late</span>
              <span className="block text-xs text-[var(--color-tx-soft)]">The order shows as “watch closely” until you untick this.</span>
            </span>
          </label>
        </div>

        {isDelayFlagged && (
          <div>
            <label htmlFor="qu-delay" className="p-label">What&apos;s causing the delay?</label>
            <input
              id="qu-delay"
              type="text"
              value={delayNote}
              onChange={(e) => setDelayNote(e.target.value)}
              placeholder="For example: feeder vessel held 12 hours by port congestion"
              className="p-input"
            />
          </div>
        )}
      </div>

      {/* Dates and shipping details */}
      <h3 className="mt-7 text-[15px] font-semibold">Dates and shipping details</h3>
      <p className="mt-0.5 text-sm text-[var(--color-tx-soft)]">Leave blank to keep what&apos;s there.</p>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="qu-eta" className="p-label">New arrival date</label>
          <input id="qu-eta" type="date" value={newEta} onChange={(e) => setNewEta(e.target.value)} className="p-input" />
        </div>
        <div>
          <label htmlFor="qu-etd" className="p-label">New departure date</label>
          <input id="qu-etd" type="date" value={newEtd} onChange={(e) => setNewEtd(e.target.value)} className="p-input" />
          <p className="p-hint">Currently {order.etd ? order.etd.slice(0, 10) : "not set"}</p>
        </div>
        <div>
          <label htmlFor="qu-bl" className="p-label">Bill of lading number</label>
          <input
            id="qu-bl"
            type="text"
            value={blNumber}
            onChange={(e) => setBlNumber(e.target.value)}
            placeholder="For example: MAEU948271034"
            className="p-input"
          />
        </div>
        <div>
          <label htmlFor="qu-carrier" className="p-label">Shipping line</label>
          <input
            id="qu-carrier"
            type="text"
            value={carrierName}
            onChange={(e) => setCarrierName(e.target.value)}
            placeholder="For example: Hapag-Lloyd"
            className="p-input"
          />
          {order.internalReferenceUrl && (
            <a
              href={order.internalReferenceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-dye)] hover:underline"
            >
              Check the carrier&apos;s tracking
              <ArrowSquareOut size={12} />
            </a>
          )}
        </div>
      </div>

      </fieldset>

      {/* Optional document */}
      <details className="group mt-7 rounded-xl bg-[var(--color-canvas)] p-4" open={Boolean(pdfFile)}>
        <summary className="cursor-pointer list-none text-[15px] font-semibold">
          Attach a PDF <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
        </summary>
        <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#cfcac1] bg-[var(--color-card)] px-4 py-3 text-sm transition hover:border-[var(--color-dye)]">
          {pdfFile ? (
            <FilePdf size={18} weight="fill" className="shrink-0 text-[var(--color-clay)]" />
          ) : (
            <UploadSimple size={18} className="shrink-0 text-[var(--color-tx-soft)]" />
          )}
          <span className={`min-w-0 flex-1 truncate ${pdfFile ? "" : "text-[var(--color-tx-soft)]"}`}>
            {pdfFile ? `${pdfFile.name} (${Math.max(1, Math.round(pdfFile.size / 1024))} KB)` : "Choose a PDF, up to 10 MB"}
          </span>
          {pdfFile && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                if (docTitle === pdfFile.name) setDocTitle("");
                setPdfFile(null);
              }}
              className="text-xs font-medium text-[var(--color-clay)] hover:underline"
            >
              Remove
            </button>
          )}
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const selected = e.target.files?.[0] || null;
              setPdfFile(selected);
              // Judul otomatis ikut berganti; judul yang diketik Admin dibiarkan
              if (selected && (!docTitle.trim() || docTitle === pdfFile?.name)) setDocTitle(selected.name);
            }}
          />
        </label>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="Title"
            aria-label="Document title"
            className="p-input"
          />
          <select value={docType} onChange={(e) => setDocType(e.target.value)} aria-label="Document type" className="p-input">
            <option value="BL">Bill of lading</option>
            <option value="COMMERCIAL_INVOICE">Commercial invoice</option>
            <option value="PACKING_LIST">Packing list</option>
            <option value="COA">Certificate of analysis</option>
            <option value="COO">Certificate of origin</option>
            <option value="MSDS">MSDS</option>
            <option value="PEB">PEB (export declaration)</option>
            <option value="OTHER">Other</option>
          </select>
          <select
            value={docVisibility}
            onChange={(e) => setDocVisibility(e.target.value as "client" | "internal")}
            aria-label="Who can see it"
            className="p-input"
          >
            <option value="client">Buyer can see it</option>
            <option value="internal">Internal only</option>
          </select>
        </div>
      </details>

      <label className="mt-6 flex cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          id="visibleToClient"
          checked={visibleToClient}
          disabled={updateSaved}
          onChange={(e) => setVisibleToClient(e.target.checked)}
          className="h-4 w-4 accent-[var(--color-dye)]"
        />
        Show this update to the buyer
      </label>
    </ModalShell>
  );
}
