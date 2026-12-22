"use client";

import { useEffect, useState } from "react";
import { submitInquiry, InquiryFormData } from "@/app/actions/inquiry";
import { CheckCircle, ArrowLeft, SpinnerGap } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { Reveal } from "@/components/public/motion";
import { normalizeProductLine } from "@/lib/domain/constants";
import { whatsappUrl } from "@/lib/company";

const SHAPES = [
  "Cube 25 mm",
  "Cube 26 mm",
  "Cube 27 mm",
  "Hexagonal with centre hole",
  "Pillow",
  "Something else (see notes)",
];
const VOLUME_LABELS: Record<string, string> = {
  "1 to 2 kg Physical Sample": "Just a sample (1–2 kg)",
  "1x20ft FCL (~18 MT)": "One 20ft container (about 18 t)",
  "1x40ft HC (~26 MT)": "One 40ft high cube (about 26 t)",
  "2x40ft HC (52+ MT)": "Two or more 40ft (52 t +)",
  "Recurring Monthly Contract": "A regular monthly supply",
};
const PACK_LABELS: Record<string, string> = {
  "10kg master carton with 1kg inner boxes": "10 kg carton with 1 kg retail boxes inside",
  "10kg master carton with inner plastic liner": "10 kg carton with a plastic liner (bulk)",
  "20kg master carton for commercial wholesale": "20 kg carton for wholesale",
  "20kg PP woven bag": "20 kg woven bag",
  "Private Label Custom Brand Artwork": "Packed under my own brand",
};
const GRADES = ["Premium", "Medium", "Grade A", "Grade B", "Not sure yet, please advise"];


export function RfqSection() {
  const [shape, setShape] = useState<string>(SHAPES[0]);
  const [grade, setGrade] = useState<string>(GRADES[0]);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const [formData, setFormData] = useState<InquiryFormData>({
    productCategory: "cube",
    specificationDetail: `${SHAPES[0]}, ${GRADES[0]}`,
    packagingPreference: "10kg master carton with 1kg inner boxes",
    volume: "1x40ft HC (~26 MT)",
    destinationCountry: "",
    destinationPort: "",
    incotermPreference: "FOB",
    companyName: "",
    contactName: "",
    businessEmail: "",
    phone: "",
    notes: "",
  });

  // Keep the stored fields in step with the shape and grade the buyer picks.
  useEffect(() => {
    setFormData((prev) => ({ ...prev, productCategory: normalizeProductLine(shape), specificationDetail: `${shape}, ${grade}` }));
  }, [shape, grade]);

  const handleNext = () => {
    setErrorMessage("");
    if (currentStep === 1 && !shape) {
      setErrorMessage("Choose a shape.");
      return;
    }
    if (currentStep === 3 && !formData.volume) {
      setErrorMessage("Choose roughly how much you need.");
      return;
    }
    if (currentStep === 4) {
      if (!formData.companyName.trim()) {
        setErrorMessage("Add your company name.");
        return;
      }
      if (!formData.contactName.trim()) {
        setErrorMessage("Add your name.");
        return;
      }
      if (!formData.businessEmail.trim() || !formData.businessEmail.includes("@")) {
        setErrorMessage("Add an email address we can reply to.");
        return;
      }
      if (!formData.phone.trim()) {
        setErrorMessage("Add a phone or WhatsApp number.");
        return;
      }
      if (!formData.destinationCountry.trim()) {
        setErrorMessage("Add the country you're shipping to.");
        return;
      }
    }
    setCurrentStep((prev) => Math.min(prev + 1, 5));
  };

  const handlePrev = () => {
    setErrorMessage("");
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const res = await submitInquiry(formData);
      if (res.success && res.referenceCode) {
        setSubmittedRef(res.referenceCode);
      } else {
        setErrorMessage(res.error || "Your request wasn't sent. Try again.");
      }
    } catch {
      setErrorMessage("Couldn't reach our server. Try again, or message us on WhatsApp.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = ["Shape", "Grade", "Amount", "About you", "Check"];
  const set = (patch: Partial<InquiryFormData>) => setFormData({ ...formData, ...patch });

  const Choice = ({ selected, onClick, title, desc }: { selected: boolean; onClick: () => void; title: string; desc?: string }) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-xl border p-4 text-left transition ${
        selected ? "border-[var(--color-dye)] bg-[var(--color-dye-tint)]" : "border-[var(--color-rule)] bg-[var(--color-card)] hover:border-[#cfcac1]"
      }`}
    >
      <span className="block text-[15px] font-medium">{title}</span>
      {desc && <span className="mt-1 block text-[14px] leading-snug text-[var(--color-tx-soft)]">{desc}</span>}
    </button>
  );

  const field = (
    id: keyof InquiryFormData,
    label: string,
    opts: { type?: string; placeholder?: string; optional?: boolean } = {}
  ) => (
    <div>
      <label htmlFor={`rfq-${id}`} className="p-label">
        {label} {opts.optional && <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>}
      </label>
      <input
        id={`rfq-${id}`}
        type={opts.type ?? "text"}
        required={!opts.optional}
        value={(formData[id] as string) ?? ""}
        onChange={(e) => set({ [id]: e.target.value } as Partial<InquiryFormData>)}
        placeholder={opts.placeholder}
        className="p-input"
      />
    </div>
  );

  const summary: [string, string][] = [
    ["Shape", shape],
    ["Grade", grade],
    ["Amount", VOLUME_LABELS[formData.volume] ?? formData.volume],
    ["Packaging", PACK_LABELS[formData.packagingPreference ?? ""] ?? formData.packagingPreference ?? ""],
    ["Shipping to", [formData.destinationPort, formData.destinationCountry].filter(Boolean).join(", ")],
    ["Incoterm", formData.incotermPreference ?? ""],
    ["Company", `${formData.companyName} (${formData.contactName})`],
    ["Contact", `${formData.businessEmail}, ${formData.phone}`],
  ];

  return (
    <section id="rfq" className="grid-lines scroll-mt-24 border-b border-[#dedad3] bg-[#f1e8dc] px-5 py-20 sm:px-8 lg:py-28">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <h2 className="text-[clamp(1.6rem,2.6vw,2.15rem)] font-semibold leading-[1.15] tracking-[-0.02em]">Ask for a price</h2>
          <p className="mt-3 text-[16px] leading-relaxed text-[var(--color-tx-soft)]">
            Tell us what you need and where it&apos;s going. Our export team will reply with FOB, CFR or CIF pricing.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-tx-soft)]">
            Mention what the charcoal will be used for in the notes, and we&apos;ll suggest the right spec.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-tx-soft)]">
            Rather talk first?{" "}
            <a
              href={whatsappUrl("Hello Bumi Charcoal, I'd like a price for coconut charcoal.")}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--color-dye)] hover:underline"
            >
              Message us on WhatsApp
            </a>
            .
          </p>
        </div>

        <Reveal y={40} className="rounded-[16px] border border-[#dccbb5] bg-white p-6 shadow-[0_30px_60px_-34px_rgba(29,27,25,0.45)] sm:p-9">
          {submittedRef ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="py-6 text-center">
              <CheckCircle size={52} weight="fill" className="mx-auto text-[var(--color-leaf)]" />
              <h3 className="mt-4 text-[22px] font-semibold">Thanks, we&apos;ve got it</h3>
              <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-[var(--color-tx-soft)]">
                We&apos;ll reply to <span className="font-medium text-[var(--color-tx)]">{formData.businessEmail}</span>. If you write to us
                in the meantime, mention this reference:
              </p>
              <p className="mx-auto mt-5 w-fit rounded-xl bg-[var(--color-sunk)] px-6 py-3 font-mono text-[22px] font-semibold tracking-wide">
                {submittedRef}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef(null);
                  setCurrentStep(1);
                }}
                className="s-btn s-btn-outline mt-8"
              >
                Send another request
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit}>
              {/* Progress */}
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {steps.map((label, idx) => (
                  <span key={label} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ebe8e2]">
                    <motion.span
                      className="block h-full rounded-full bg-[#2f4580]"
                      initial={false}
                      animate={{ width: idx < currentStep ? "100%" : "0%" }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[14px] text-[var(--color-tx-soft)]">
                Step {currentStep} of {steps.length}: {steps[currentStep - 1]}
              </p>

              {errorMessage && (
                <div role="alert" className="mt-5 rounded-xl bg-[var(--color-clay-tint)] px-4 py-3 text-[14px] text-[var(--color-clay)]">
                  {errorMessage}
                </div>
              )}

              <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 min-h-[260px]"
              >
                {currentStep === 1 && (
                  <fieldset>
                    <legend className="text-[18px] font-semibold">What shape and size?</legend>
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {SHAPES.map((sh) => (
                        <Choice key={sh} selected={shape === sh} onClick={() => setShape(sh)} title={sh} />
                      ))}
                    </div>
                  </fieldset>
                )}

                {currentStep === 2 && (
                  <fieldset>
                    <legend className="text-[18px] font-semibold">Which grade?</legend>
                    <p className="mt-1 text-[14px] text-[var(--color-tx-soft)]">The table above shows what each grade means.</p>
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {GRADES.map((g) => (
                        <Choice key={g} selected={grade === g} onClick={() => setGrade(g)} title={g} />
                      ))}
                    </div>
                  </fieldset>
                )}

                {currentStep === 3 && (
                  <div className="space-y-6">
                    <fieldset>
                      <legend className="text-[18px] font-semibold">How much do you need?</legend>
                      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {[
                          "1 to 2 kg Physical Sample",
                          "1x20ft FCL (~18 MT)",
                          "1x40ft HC (~26 MT)",
                          "2x40ft HC (52+ MT)",
                          "Recurring Monthly Contract",
                        ].map((vol) => (
                          <Choice
                            key={vol}
                            selected={formData.volume === vol}
                            onClick={() => set({ volume: vol })}
                            title={VOLUME_LABELS[vol] ?? vol}
                          />
                        ))}
                      </div>
                    </fieldset>
                    <div>
                      <label htmlFor="rfq-pack" className="p-label">Packaging</label>
                      <select id="rfq-pack" value={formData.packagingPreference} onChange={(e) => set({ packagingPreference: e.target.value })} className="p-input">
                        <option value="10kg master carton with 1kg inner boxes">10 kg carton with 1 kg retail boxes inside</option>
                        <option value="10kg master carton with inner plastic liner">10 kg carton with a plastic liner (bulk)</option>
                        <option value="20kg master carton for commercial wholesale">20 kg carton for wholesale</option>
                        <option value="20kg PP woven bag">20 kg woven bag</option>
                        <option value="Private Label Custom Brand Artwork">Packed under my own brand</option>
                      </select>
                    </div>
                  </div>
                )}

                {currentStep === 4 && (
                  <div>
                    <p className="text-[18px] font-semibold">Where should we send the price?</p>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {field("companyName", "Company", { placeholder: "Al-Baraka General Trading LLC" })}
                      {field("contactName", "Your name", { placeholder: "Tariq Al-Mansoor" })}
                      {field("businessEmail", "Email", { type: "email", placeholder: "you@company.com" })}
                      {field("phone", "Phone or WhatsApp", { type: "tel", placeholder: "+971 50 123 4567" })}
                      {field("destinationCountry", "Shipping to (country)", { placeholder: "United Arab Emirates" })}
                      {field("destinationPort", "Port or city", { placeholder: "Jebel Ali", optional: true })}
                    </div>
                    <fieldset className="mt-5">
                      <legend className="p-label">Incoterm you&apos;d like</legend>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { value: "FOB", label: "FOB" },
                          { value: "CFR", label: "CFR / CNF" },
                          { value: "CIF", label: "CIF" },
                        ].map((term) => (
                          <label
                            key={term.value}
                            className={`cursor-pointer rounded-full border px-4 py-2 text-[14px] transition ${
                              formData.incotermPreference === term.value
                                ? "border-[var(--color-dye)] bg-[var(--color-dye-tint)] font-medium"
                                : "border-[var(--color-rule)] hover:border-[#cfcac1]"
                            }`}
                          >
                            <input
                              type="radio"
                              name="incoterm"
                              value={term.value}
                              checked={formData.incotermPreference === term.value}
                              onChange={() => set({ incotermPreference: term.value })}
                              className="sr-only"
                            />
                            {term.label}
                          </label>
                        ))}
                        <span className="self-center text-[13px] text-[var(--color-tx-soft)]">Not sure? Leave FOB.</span>
                      </div>
                    </fieldset>
                  </div>
                )}

                {currentStep === 5 && (
                  <div>
                    <p className="text-[18px] font-semibold">Does this look right?</p>
                    <dl className="mt-4 divide-y divide-[var(--color-rule)] rounded-xl bg-[var(--color-canvas)] px-5">
                      {summary.map(([k, v]) => (
                        <div key={k} className="grid grid-cols-[110px_1fr] gap-4 py-3 text-[14px]">
                          <dt className="text-[var(--color-tx-soft)]">{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-5">
                      <label htmlFor="rfq-notes" className="p-label">
                        Anything else? <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
                      </label>
                      <textarea
                        id="rfq-notes"
                        rows={3}
                        value={formData.notes}
                        onChange={(e) => set({ notes: e.target.value })}
                        placeholder="When you'd like it shipped, branding details, questions…"
                        className="p-input"
                      />
                    </div>
                  </div>
                )}
              </motion.div>
              </AnimatePresence>

              <div className="mt-8 flex items-center justify-between gap-3">
                {currentStep > 1 ? (
                  <button type="button" onClick={handlePrev} className="s-btn s-btn-ghost">
                    <ArrowLeft size={16} />
                    Back
                  </button>
                ) : (
                  <span />
                )}
                {currentStep < 5 ? (
                  <button type="button" onClick={handleNext} className="s-btn s-btn-primary px-6!">
                    Continue
                  </button>
                ) : (
                  <button type="submit" disabled={isSubmitting} className="s-btn s-btn-primary px-6!">
                    {isSubmitting && <SpinnerGap size={16} className="animate-spin" />}
                    {isSubmitting ? "Sending…" : "Send request"}
                  </button>
                )}
              </div>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
