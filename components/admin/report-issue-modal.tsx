"use client";

import { useState } from "react";
import { addOrderIssueAction, AddIssueInput } from "@/app/actions/orders";
import { SpinnerGap } from "@phosphor-icons/react";
import { ModalShell, FormError } from "@/components/portal/modal-shell";

interface Milestone {
  id: string;
  name: string;
}

interface OrderItem {
  id: string;
  orderNo: string;
  currentMilestoneId: string;
  currentMilestone: Milestone;
}

interface ReportIssueModalProps {
  order: OrderItem;
  onClose: () => void;
  onSuccess: () => void;
}

export function ReportIssueModal({ order, onClose, onSuccess }: ReportIssueModalProps) {
  const [category, setCategory] = useState<string>("delay");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [description, setDescription] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setErrorMsg("Describe what happened.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const res = await addOrderIssueAction({
        orderId: order.id,
        milestoneId: order.currentMilestoneId,
        category,
        severity,
        description: description.trim(),
      });

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res.error || "The issue wasn't saved. Try again.");
      }
    } catch {
      setErrorMsg("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const severities: { value: "low" | "medium" | "high"; label: string; effect: string; tone: string }[] = [
    { value: "low", label: "Minor", effect: "Just for the record", tone: "var(--color-tx-soft)" },
    { value: "medium", label: "Needs watching", effect: "Order shows as “watch closely”", tone: "var(--color-sun)" },
    { value: "high", label: "Serious", effect: "Order shows as “needs action”", tone: "var(--color-clay)" },
  ];

  return (
    <ModalShell
      title="Report an issue"
      subtitle={
        <>
          {order.orderNo}, now at {order.currentMilestone.name}
        </>
      }
      width="md"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button type="button" onClick={onClose} className="p-btn p-btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={isLoading} className="p-btn p-btn-primary">
            {isLoading && <SpinnerGap size={16} className="animate-spin" />}
            {isLoading ? "Saving…" : "Report issue"}
          </button>
        </>
      }
    >
      {errorMsg && <FormError>{errorMsg}</FormError>}

      <div>
        <label htmlFor="ri-cat" className="p-label">What kind of issue?</label>
        <select id="ri-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="p-input">
          <option value="delay">Delay in transit</option>
          <option value="customs">Customs or inspection</option>
          <option value="carrier">Shipping line or vessel schedule</option>
          <option value="quality">Quality or lab test</option>
          <option value="documentation">Documents</option>
        </select>
      </div>

      <fieldset className="mt-5">
        <legend className="p-label">How serious is it?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {severities.map((sv) => {
            const active = severity === sv.value;
            return (
              <label
                key={sv.value}
                className={`cursor-pointer rounded-xl border p-3 transition ${
                  active ? "border-[var(--color-dye)] bg-[var(--color-dye-tint)]" : "border-[var(--color-rule)] hover:bg-[var(--color-canvas)]"
                }`}
              >
                <input
                  type="radio"
                  name="severity"
                  value={sv.value}
                  checked={active}
                  onChange={() => setSeverity(sv.value)}
                  className="sr-only"
                />
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className="h-2 w-2 rounded-full" style={{ background: sv.tone }} />
                  {sv.label}
                </span>
                <span className="mt-1 block text-xs text-[var(--color-tx-soft)]">{sv.effect}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5">
        <label htmlFor="ri-desc" className="p-label">What happened, and what&apos;s the plan?</label>
        <textarea
          id="ri-desc"
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="For example: feeder vessel held at Singapore. Rebooked on Friday's feeder, about 4 days later than planned."
          className="p-input leading-relaxed"
        />
        <p className="p-hint">The owner is notified straight away. Buyers don&apos;t see issues.</p>
      </div>
    </ModalShell>
  );
}
