"use client";

import { useState } from "react";
import { createOrderAction, CreateOrderInput } from "@/app/actions/orders";
import { SpinnerGap } from "@phosphor-icons/react";
import { ModalShell, FormError } from "@/components/portal/modal-shell";
import { PRODUCT_LINES } from "@/lib/domain/constants";

interface ClientOption {
  id: string;
  name: string;
  companyName: string | null;
}

interface CreateOrderModalProps {
  clients: ClientOption[];
  initialPrefill?: Partial<CreateOrderInput>;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateOrderModal({ clients, initialPrefill, onClose, onSuccess }: CreateOrderModalProps) {
  const [formData, setFormData] = useState<CreateOrderInput>({
    clientId: initialPrefill?.clientId || "",
    inquiryId: initialPrefill?.inquiryId,
    blNumber: initialPrefill?.blNumber || "",
    productCategory: initialPrefill?.productCategory || PRODUCT_LINES.cube,
    cargoDescription: initialPrefill?.cargoDescription || "",
    // Jumlah dan nilai kargo sengaja kosong: angka default berisiko masuk ke KPI direksi tanpa disadari
    quantity: 0,
    unit: "MT",
    cargoValue: undefined,
    currency: "USD",
    incoterm: initialPrefill?.incoterm || "FOB",
    originPort: "Tanjung Emas, Semarang",
    destinationPort: initialPrefill?.destinationPort || "",
    destinationCountry: initialPrefill?.destinationCountry || "",
    carrierName: initialPrefill?.carrierName || "",
    etd: "",
    etaInitial: "",
    internalReferenceUrl: "",
  });

  const [quantityText, setQuantityText] = useState<string>(initialPrefill?.quantity ? String(initialPrefill.quantity) : "");
  const [cargoValueText, setCargoValueText] = useState<string>(initialPrefill?.cargoValue ? String(initialPrefill.cargoValue) : "");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!formData.clientId) {
      setErrorMsg("Choose which client this order is for.");
      return;
    }
    const quantity = Number(quantityText);
    if (!quantityText || !Number.isFinite(quantity) || quantity <= 0) {
      setErrorMsg("Enter the quantity in metric tons.");
      return;
    }
    if (!formData.destinationPort.trim() || !formData.destinationCountry.trim()) {
      setErrorMsg("Add the destination port and country.");
      return;
    }
    if (!formData.etaInitial) {
      setErrorMsg("Add the expected arrival date.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await createOrderAction({
        ...formData,
        quantity,
        cargoValue: cargoValueText ? Number(cargoValueText) : undefined,
      });
      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res.error || "The order wasn't created. Try again.");
      }
    } catch {
      setErrorMsg("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const set = <K extends keyof CreateOrderInput>(key: K, value: CreateOrderInput[K]) => setFormData({ ...formData, [key]: value });

  return (
    <ModalShell
      title="New order"
      subtitle={
        initialPrefill?.inquiryId
          ? "Filled in from the quote request. Check the details, then save."
          : `It gets its number (BC-${new Date().getFullYear()}-…) when you save.`
      }
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button type="button" onClick={onClose} className="p-btn p-btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={isLoading} className="p-btn p-btn-primary">
            {isLoading && <SpinnerGap size={16} className="animate-spin" />}
            {isLoading ? "Creating…" : "Create order"}
          </button>
        </>
      }
    >
      {errorMsg && <FormError>{errorMsg}</FormError>}

      <div className="space-y-4">
        <div>
          <label htmlFor="co-client" className="p-label">Client</label>
          <select id="co-client" value={formData.clientId} onChange={(e) => set("clientId", e.target.value)} className="p-input">
            <option value="" disabled>
              Choose a client
            </option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName || c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="co-product" className="p-label">Briquette shape</label>
            <select id="co-product" value={formData.productCategory} onChange={(e) => set("productCategory", e.target.value)} className="p-input">
              {Object.values(PRODUCT_LINES).map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="co-incoterm" className="p-label">Incoterm</label>
            <select id="co-incoterm" value={formData.incoterm} onChange={(e) => set("incoterm", e.target.value)} className="p-input">
              <option value="FOB">FOB, buyer arranges shipping</option>
              <option value="CFR">CFR, we pay freight</option>
              <option value="CIF">CIF, we pay freight and insurance</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="co-desc" className="p-label">Description</label>
          <input
            id="co-desc"
            type="text"
            required
            value={formData.cargoDescription}
            onChange={(e) => set("cargoDescription", e.target.value)}
            placeholder="For example: 25 mm cubes, 1 kg inner boxes, 1×40HC"
            className="p-input"
          />
          <p className="p-hint">The buyer sees this on their tracking page.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="co-qty" className="p-label">Quantity (metric tons)</label>
            <input
              id="co-qty"
              type="number"
              step="0.1"
              required
              min="0.1"
              value={quantityText}
              onChange={(e) => setQuantityText(e.target.value)}
              placeholder="26"
              className="p-input"
            />
          </div>
          <div>
            <label htmlFor="co-value" className="p-label">
              Order value in USD <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
            </label>
            <input
              id="co-value"
              type="number"
              min="0"
              step="0.01"
              value={cargoValueText}
              onChange={(e) => setCargoValueText(e.target.value)}
              placeholder="36400"
              className="p-input"
            />
            <p className="p-hint">Only the owner sees this.</p>
          </div>
        </div>
      </div>

      <h3 className="mt-7 text-[15px] font-semibold">Shipping</h3>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="co-port" className="p-label">Destination port</label>
          <input
            id="co-port"
            type="text"
            required
            value={formData.destinationPort}
            onChange={(e) => set("destinationPort", e.target.value)}
            placeholder="Port of Hamburg"
            className="p-input"
          />
        </div>
        <div>
          <label htmlFor="co-country" className="p-label">Country</label>
          <input
            id="co-country"
            type="text"
            required
            value={formData.destinationCountry}
            onChange={(e) => set("destinationCountry", e.target.value)}
            placeholder="Germany"
            className="p-input"
          />
        </div>
        <div>
          <label htmlFor="co-etd" className="p-label">
            Planned departure <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
          </label>
          <input id="co-etd" type="date" value={formData.etd} onChange={(e) => set("etd", e.target.value)} className="p-input" />
        </div>
        <div>
          <label htmlFor="co-eta" className="p-label">Expected arrival</label>
          <input id="co-eta" type="date" required value={formData.etaInitial} onChange={(e) => set("etaInitial", e.target.value)} className="p-input" />
          <p className="p-hint">The date you promise the buyer. Later changes are compared to it.</p>
        </div>
        <div>
          <label htmlFor="co-carrier" className="p-label">
            Shipping line <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
          </label>
          <input
            id="co-carrier"
            type="text"
            value={formData.carrierName || ""}
            onChange={(e) => set("carrierName", e.target.value)}
            placeholder="Maersk, MSC…"
            className="p-input"
          />
        </div>
        <div>
          <label htmlFor="co-url" className="p-label">
            Carrier tracking link <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
          </label>
          <input
            id="co-url"
            type="url"
            value={formData.internalReferenceUrl || ""}
            onChange={(e) => set("internalReferenceUrl", e.target.value)}
            placeholder="https://…"
            className="p-input"
          />
          <p className="p-hint">For the team only. Buyers don&apos;t see it.</p>
        </div>
      </div>
    </ModalShell>
  );
}
