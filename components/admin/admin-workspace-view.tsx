"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { QuickUpdateModal } from "@/components/admin/quick-update-modal";
import { CreateOrderModal } from "@/components/admin/create-order-modal";
import { ReportIssueModal } from "@/components/admin/report-issue-modal";
import { CreateClientModal } from "@/components/admin/create-client-modal";
import {
  PublicContentManager,
  AdminGalleryItem,
  AdminArticleItem,
} from "@/components/admin/public-content-manager";
import {
  updateInquiryStatusAction,
  resolveOrderIssueAction,
  cancelOrderAction,
  CreateOrderInput,
} from "@/app/actions/orders";
import { formatDate as formatDateWib, formatDateTime } from "@/lib/format";
import { normalizeIncoterm, normalizeProductLine, PRODUCT_LINES } from "@/lib/domain/constants";
import {
  Plus,
  ArrowSquareOut,
  MagnifyingGlass,
  CheckCircle,
  WarningCircle,
  X,
  UploadSimple,
  SpinnerGap,
} from "@phosphor-icons/react";
import { Journey, StatusChip, riskTone } from "@/components/portal/journey";

interface Milestone {
  id: string;
  code: string;
  name: string;
  phase: string;
  sequence: number;
}

interface ClientItem {
  id: string;
  name: string;
  email: string;
  companyName: string | null;
  country: string;
  city: string | null;
  phone: string | null;
  taxId: string | null;
  orderCount: number;
  createdAt: string;
}

interface TrackingLogItem {
  id: string;
  locationNote: string | null;
  delayNote: string | null;
  reason: string | null;
  visibleToClient: boolean;
  changedAt: string;
  eventAt: string;
  toMilestone: { code: string; name: string; sequence: number };
}

interface DocumentItem {
  id: string;
  type: string;
  fileName: string;
  originalName: string;
  sizeBytes: number;
  visibility: string;
  uploadedAt: string;
}

interface IssueItem {
  id: string;
  category: string;
  description: string;
  severity: string;
  status: string;
  createdAt: string;
}

interface OrderItem {
  id: string;
  orderNo: string;
  blNumber: string | null;
  productCategory: string;
  cargoDescription: string;
  quantity: number;
  unit: string;
  cargoValue: number | null;
  currency: string;
  incoterm: string;
  originPort: string;
  destinationPort: string;
  destinationCountry: string;
  carrierName: string | null;
  etd: string | null;
  etaInitial: string;
  etaCurrent: string;
  currentMilestoneId: string;
  currentMilestone: Milestone;
  riskLevel: string;
  isDelayFlagged: boolean;
  internalReferenceUrl: string | null;
  status: string;
  openIssuesCount?: number;
  client: {
    id: string;
    name: string;
    companyName: string | null;
  };
  trackingLogs: TrackingLogItem[];
  documents: DocumentItem[];
  issues: IssueItem[];
}

interface InquiryItem {
  id: string;
  referenceCode: string;
  productCategory: string;
  specificationDetail: string | null;
  packagingPreference: string | null;
  volume: string;
  destinationCountry: string;
  destinationPort: string | null;
  incotermPreference: string | null;
  companyName: string;
  contactName: string;
  businessEmail: string;
  phone: string;
  notes: string | null;
  status: string;
  orderCount: number;
  createdAt: string;
}

interface AdminWorkspaceViewProps {
  orders: OrderItem[];
  allMilestones: Milestone[];
  clients: ClientItem[];
  inquiries: InquiryItem[];
  galleryItems: AdminGalleryItem[];
  articles: AdminArticleItem[];
}

const RFQ_STAGES = [
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "need_information", label: "Waiting for info" },
  { value: "quotation_prepared", label: "Quote ready" },
  { value: "quotation_sent", label: "Quote sent" },
  { value: "negotiation", label: "Negotiating" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
  { value: "nurture", label: "Keep in touch" },
];

const DOC_TYPES = [
  { value: "BL", label: "Bill of lading" },
  { value: "COMMERCIAL_INVOICE", label: "Commercial invoice" },
  { value: "PACKING_LIST", label: "Packing list" },
  { value: "COA", label: "Certificate of analysis" },
  { value: "COO", label: "Certificate of origin" },
  { value: "MSDS", label: "MSDS" },
  { value: "PEB", label: "PEB (export declaration)" },
  { value: "OTHER", label: "Other" },
];

export function AdminWorkspaceView({
  orders,
  allMilestones,
  clients,
  inquiries,
  galleryItems,
  articles,
}: AdminWorkspaceViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"orders" | "rfqs" | "clients" | "content">("orders");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [rfqStatusFilter, setRfqStatusFilter] = useState<string>("all");

  // Modals & Drawers state
  const [selectedOrderForUpdate, setSelectedOrderForUpdate] = useState<OrderItem | null>(null);
  const [selectedOrderForIssue, setSelectedOrderForIssue] = useState<OrderItem | null>(null);
  const [dossierOrderId, setDossierOrderId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [orderPrefill, setOrderPrefill] = useState<Partial<CreateOrderInput> | undefined>(undefined);
  const [isCreateClientModalOpen, setIsCreateClientModalOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastKind, setToastKind] = useState<"success" | "error">("success");

  // Dossier actions state
  const [resolvingIssueId, setResolvingIssueId] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState<string>("");
  const [uploadType, setUploadType] = useState<string>("BL");
  const [uploadVisibility, setUploadVisibility] = useState<"client" | "internal">("client");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>("");

  const dossierOrder = orders.find((o) => o.id === dossierOrderId) ?? null;

  const showToast = (msg: string, kind: "success" | "error" = "success") => {
    setToastMsg(msg);
    setToastKind(kind);
    setTimeout(() => setToastMsg(null), kind === "error" ? 6000 : 3500);
  };

  // Filter orders
  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.orderNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.blNumber && o.blNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.client.companyName && o.client.companyName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      o.destinationCountry.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filter RFQs
  const filteredInquiries = inquiries.filter((inq) => {
    const matchesSearch =
      inq.referenceCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inq.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inq.destinationCountry.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = rfqStatusFilter === "all" || inq.status === rfqStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleInquiryStatusChange = async (inquiryId: string, newStatus: string) => {
    let lostReason: string | undefined;
    if (newStatus === "lost") {
      const answer = window.prompt("Why didn't this one go ahead? A short reason helps the sales review.");
      if (!answer?.trim()) {
        showToast("Stage not changed. Add a reason to mark it as lost.", "error");
        router.refresh();
        return;
      }
      lostReason = answer.trim();
    }
    const res = await updateInquiryStatusAction(inquiryId, newStatus, lostReason);
    if (!res.success) {
      showToast(res.error || "The stage wasn't changed. Try again.", "error");
    } else {
      showToast(`Moved to “${RFQ_STAGES.find((s) => s.value === newStatus)?.label ?? newStatus}”.`);
    }
    router.refresh();
  };

  const handleCancelOrder = async (orderId: string, orderNo: string) => {
    const reason = window.prompt(`Cancel ${orderNo}? Write why (at least 10 characters). The buyer will see it as cancelled.`);
    if (reason === null) return;
    const res = await cancelOrderAction(orderId, reason);
    if (!res.success) {
      showToast(res.error || "The order wasn't cancelled. Try again.", "error");
      return;
    }
    showToast(`${orderNo} cancelled.`);
    router.refresh();
  };

  const handleConvertRfqToOrder = (inq: InquiryItem) => {
    const matchedClient = clients.find(
      (c) =>
        c.email.toLowerCase() === inq.businessEmail.toLowerCase() ||
        (c.companyName && c.companyName.toLowerCase() === inq.companyName.toLowerCase())
    );
    // Nomor order dibuat server; RFQ ditautkan agar otomatis berstatus "won" saat order tersimpan
    setOrderPrefill({
      inquiryId: inq.id,
      clientId: matchedClient?.id,
      productCategory: PRODUCT_LINES[normalizeProductLine(inq.productCategory)],
      cargoDescription: [inq.specificationDetail, inq.packagingPreference].filter(Boolean).join(" | "),
      destinationCountry: inq.destinationCountry,
      destinationPort: inq.destinationPort || "",
      incoterm: normalizeIncoterm(inq.incotermPreference),
    });
    if (!matchedClient) {
      showToast("This buyer doesn't have an account yet. Add them as a client first, then pick them in the order form.", "error");
    }
    setIsCreateModalOpen(true);
  };

  const handleResolveIssue = async (issueId: string) => {
    setResolvingIssueId(issueId);
    try {
      const res = await resolveOrderIssueAction(issueId);
      if (res.success) {
        showToast("Issue resolved. The order status has been updated.");
        router.refresh();
      } else {
        showToast(res.error || "The issue wasn't marked as resolved. Try again.", "error");
      }
    } finally {
      setResolvingIssueId(null);
    }
  };

  const handleStandaloneUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossierOrder || !uploadFile) {
      setUploadError("Choose a PDF file first.");
      return;
    }

    setUploadError("");
    setIsUploadingDoc(true);

    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("title", uploadTitle.trim() || uploadFile.name);
      formData.append("type", uploadType);
      formData.append("visibility", uploadVisibility);

      const res = await fetch(`/api/admin/orders/${encodeURIComponent(dossierOrder.id)}/documents`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(json.error || "The file wasn't uploaded. Try again.");
      } else {
        setUploadFile(null);
        setUploadTitle("");
        showToast(`Added to ${dossierOrder.orderNo}.`);
        router.refresh();
      }
    } catch {
      setUploadError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const formatDate = (dateStr: string) => formatDateWib(dateStr);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const activeOrders = orders.filter((o) => o.status === "active");
  const atSea = activeOrders.filter((o) => o.currentMilestone.phase === "shipping").length;
  const toWatch = activeOrders.filter((o) => o.riskLevel !== "green").length;
  const openRfqs = inquiries.filter((i) => !["won", "lost"].includes(i.status)).length;
  const totalMilestones = allMilestones.length || 10;

  const tabs = [
    { key: "orders" as const, label: "Orders", count: orders.length },
    { key: "rfqs" as const, label: "Quote requests", count: inquiries.length },
    { key: "clients" as const, label: "Clients", count: clients.length },
    { key: "content" as const, label: "Website content", count: galleryItems.length + articles.length },
  ];

  const summaryBits = [
    `${activeOrders.length} ${activeOrders.length === 1 ? "order" : "orders"} in progress`,
    `${atSea} at sea`,
    toWatch > 0 ? `${toWatch} to keep an eye on` : "none running late",
    `${openRfqs} quote ${openRfqs === 1 ? "request" : "requests"} waiting`,
  ];

  return (
    <div className="p-rise mx-auto max-w-[1400px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      {/* Heading */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight">Export operations</h1>
          <p className="mt-1 text-[15px] text-[var(--color-tx-soft)]">
            {summaryBits.slice(0, -1).join(", ")} and {summaryBits[summaryBits.length - 1]}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setIsCreateClientModalOpen(true)} className="p-btn p-btn-quiet">
            New client
          </button>
          <button
            type="button"
            onClick={() => {
              setOrderPrefill(undefined);
              setIsCreateModalOpen(true);
            }}
            className="p-btn p-btn-primary"
          >
            <Plus size={16} weight="bold" />
            New order
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap rounded-lg bg-[var(--color-sunk)] p-1" role="tablist" aria-label="Workspace sections">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              onClick={() => {
                setActiveTab(t.key);
                setSearchQuery("");
              }}
              className={`rounded-md px-4 py-2 text-sm transition ${
                activeTab === t.key
                  ? "bg-[var(--color-card)] font-medium text-[var(--color-tx)] shadow-[0_1px_2px_rgba(43,40,37,0.08)]"
                  : "text-[var(--color-tx-soft)] hover:text-[var(--color-tx)]"
              }`}
            >
              {t.label} <span className="tabular-nums text-[var(--color-tx-faint)]">{t.count}</span>
            </button>
          ))}
        </div>

        {(activeTab === "orders" || activeTab === "rfqs") && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-72">
              <MagnifyingGlass size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-tx-faint)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={activeTab === "orders" ? "Order, client, country or B/L" : "Reference, company or country"}
                aria-label="Search"
                className="p-input py-2! pl-9!"
              />
            </div>
            {activeTab === "orders" ? (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter orders"
                className="p-input w-auto! py-2!"
              >
                <option value="all">All orders</option>
                <option value="active">In progress</option>
                <option value="arrived">Arrived</option>
                <option value="cancelled">Cancelled</option>
              </select>
            ) : (
              <select
                value={rfqStatusFilter}
                onChange={(e) => setRfqStatusFilter(e.target.value)}
                aria-label="Filter by stage"
                className="p-input w-auto! py-2!"
              >
                <option value="all">Every stage</option>
                {RFQ_STAGES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* Orders */}
      {activeTab === "orders" && (
        <section className="p-panel mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-rule)] text-xs text-[var(--color-tx-soft)]">
                  <th className="px-6 pt-5 pb-3 font-medium">Order</th>
                  <th className="px-4 pt-5 pb-3 font-medium">Product</th>
                  <th className="px-4 pt-5 pb-3 font-medium">Going to</th>
                  <th className="w-[210px] px-4 pt-5 pb-3 font-medium">Progress</th>
                  <th className="px-4 pt-5 pb-3 font-medium">Arrival</th>
                  <th className="px-4 pt-5 pb-3 font-medium">Status</th>
                  <th className="px-6 pt-5 pb-3 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((ord) => {
                    const { tone, label } = riskTone(ord.riskLevel, ord.status);
                    const issues = ord.openIssuesCount ?? 0;
                    return (
                      <tr key={ord.id} className="border-b border-[var(--color-rule)] transition-colors last:border-0 hover:bg-[var(--color-canvas)]">
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => setDossierOrderId(ord.id)}
                            className="text-left font-medium hover:text-[var(--color-dye)]"
                          >
                            {ord.orderNo}
                          </button>
                          <p className="max-w-[180px] truncate text-xs text-[var(--color-tx-soft)]">
                            {ord.client.companyName || ord.client.name}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <p>{ord.productCategory}</p>
                          <p className="text-xs text-[var(--color-tx-soft)]">
                            {ord.quantity} {ord.unit}, {ord.incoterm}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="max-w-[200px] truncate">{ord.destinationPort}</p>
                          <p className="text-xs text-[var(--color-tx-soft)]">{ord.destinationCountry}</p>
                        </td>
                        <td className="px-4 py-4">
                          <Journey step={ord.currentMilestone.sequence} total={totalMilestones} tone={tone} />
                          <p className="mt-1.5 truncate text-xs text-[var(--color-tx-soft)]">
                            {ord.currentMilestone.name}
                            {ord.documents.length > 0 && `, ${ord.documents.length} ${ord.documents.length === 1 ? "doc" : "docs"}`}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 tabular-nums">
                          <p>{formatDate(ord.etaCurrent)}</p>
                          {formatDate(ord.etaCurrent) !== formatDate(ord.etaInitial) && (
                            <p className="text-xs text-[var(--color-tx-soft)]">was {formatDate(ord.etaInitial)}</p>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <StatusChip tone={tone}>{label}</StatusChip>
                          {issues > 0 && (
                            <p className="mt-1 text-xs text-[var(--color-clay)]">
                              {issues} open {issues === 1 ? "issue" : "issues"}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button type="button" onClick={() => setDossierOrderId(ord.id)} className="p-btn p-btn-ghost p-btn-sm">
                              Details
                            </button>
                            {ord.status !== "cancelled" && (
                              <button type="button" onClick={() => setSelectedOrderForUpdate(ord)} className="p-btn p-btn-primary p-btn-sm">
                                Update
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-14 text-center text-[var(--color-tx-soft)]">
                      {orders.length === 0 ? "No orders yet. Create the first one with “New order”." : "No orders match. Try another search or filter."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Quote requests */}
      {activeTab === "rfqs" && (
        <section className="p-panel mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-rule)] text-xs text-[var(--color-tx-soft)]">
                  <th className="px-6 pt-5 pb-3 font-medium">Request</th>
                  <th className="px-4 pt-5 pb-3 font-medium">From</th>
                  <th className="px-4 pt-5 pb-3 font-medium">What they want</th>
                  <th className="px-4 pt-5 pb-3 font-medium">Shipping to</th>
                  <th className="px-4 pt-5 pb-3 font-medium">Stage</th>
                  <th className="px-6 pt-5 pb-3 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredInquiries.length > 0 ? (
                  filteredInquiries.map((inq) => (
                    <tr key={inq.id} className="border-b border-[var(--color-rule)] align-top transition-colors last:border-0 hover:bg-[var(--color-canvas)]">
                      <td className="px-6 py-4">
                        <p className="font-medium">{inq.referenceCode}</p>
                        <p className="text-xs text-[var(--color-tx-soft)]">{formatDate(inq.createdAt)}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p>{inq.companyName}</p>
                        <p className="text-xs text-[var(--color-tx-soft)]">{inq.contactName}</p>
                        <a href={`mailto:${inq.businessEmail}`} className="text-xs text-[var(--color-dye)] hover:underline">
                          {inq.businessEmail}
                        </a>
                        {inq.phone && <p className="text-xs text-[var(--color-tx-soft)]">{inq.phone}</p>}
                      </td>
                      <td className="max-w-[280px] px-4 py-4">
                        <p className="first-letter:uppercase">
                          {inq.productCategory}, {inq.volume}
                        </p>
                        {inq.specificationDetail && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-tx-soft)]">{inq.specificationDetail}</p>
                        )}
                        {inq.notes && (
                          <p className="mt-1 line-clamp-2 rounded-lg bg-[var(--color-husk-tint)] px-2 py-1 text-xs text-[var(--color-husk)]">
                            “{inq.notes}”
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <p>{inq.destinationCountry}</p>
                        <p className="text-xs text-[var(--color-tx-soft)]">
                          {inq.destinationPort || "Port not chosen"}, {inq.incotermPreference || "FOB"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <select
                          value={inq.status}
                          onChange={(e) => handleInquiryStatusChange(inq.id, e.target.value)}
                          aria-label={`Stage for ${inq.referenceCode}`}
                          className="p-input w-auto! py-1.5! text-sm"
                        >
                          {RFQ_STAGES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {/* RFQ "won" tanpa order tertaut (status diubah manual) tetap bisa dijadikan order */}
                        {inq.status !== "lost" && !(inq.status === "won" && inq.orderCount > 0) && (
                          <button
                            type="button"
                            onClick={() => handleConvertRfqToOrder(inq)}
                            className="p-btn p-btn-quiet p-btn-sm"
                            title="Start a new order with this request's details filled in"
                          >
                            Turn into order
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-14 text-center text-[var(--color-tx-soft)]">
                      {inquiries.length === 0 ? "No quote requests yet. They arrive from the form on the website." : "No requests match. Try another search or stage."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Clients */}
      {activeTab === "clients" && (
        <section className="p-panel mt-4 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3">
            <p className="text-sm text-[var(--color-tx-soft)]">Buyers who can sign in and follow their orders.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-y border-[var(--color-rule)] text-xs text-[var(--color-tx-soft)]">
                  <th className="px-6 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Country</th>
                  <th className="px-4 py-3 font-medium">Sign-in email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-6 py-3 text-right font-medium">Orders</th>
                </tr>
              </thead>
              <tbody>
                {clients.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-14 text-center text-[var(--color-tx-soft)]">
                      No clients yet. Add one with “New client”.
                    </td>
                  </tr>
                )}
                {clients.map((client) => (
                  <tr key={client.id} className="border-b border-[var(--color-rule)] last:border-0 hover:bg-[var(--color-canvas)]">
                    <td className="px-6 py-4">
                      <p className="font-medium">{client.companyName || client.name}</p>
                      <p className="text-xs text-[var(--color-tx-soft)]">{client.name}</p>
                    </td>
                    <td className="px-4 py-4">
                      {client.country}
                      {client.city && <span className="text-[var(--color-tx-soft)]">, {client.city}</span>}
                    </td>
                    <td className="px-4 py-4">{client.email}</td>
                    <td className="px-4 py-4">
                      {client.phone || <span className="text-[var(--color-tx-faint)]">Not given</span>}
                      {client.taxId && <p className="text-xs text-[var(--color-tx-soft)]">Tax ID {client.taxId}</p>}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums">{client.orderCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Website content */}
      {activeTab === "content" && (
        <div className="mt-4">
          <PublicContentManager galleryItems={galleryItems} articles={articles} onNotify={showToast} />
        </div>
      )}

      {/* Toast: floats at the bottom so it never pushes the page around */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            key="toast"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            role={toastKind === "error" ? "alert" : "status"}
            className={`fixed bottom-6 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-start gap-2.5 rounded-xl px-4 py-3 text-sm shadow-[0_12px_40px_-12px_rgba(43,40,37,0.35)] ${
              toastKind === "error" ? "bg-[var(--color-clay)] text-white" : "bg-[var(--color-tx)] text-white"
            }`}
          >
            {toastKind === "error" ? <WarningCircle size={18} weight="fill" className="mt-px shrink-0" /> : <CheckCircle size={18} weight="fill" className="mt-px shrink-0 text-[#9fd3ae]" />}
            <span>{toastMsg}</span>
            <button type="button" onClick={() => setToastMsg(null)} className="ml-2 opacity-70 hover:opacity-100" aria-label="Dismiss">
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Order details drawer */}
      <AnimatePresence>
        {dossierOrder && (
          <>
            <motion.div
              key="admin-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-[#2b2825]/30"
              onClick={() => setDossierOrderId(null)}
            />
            <motion.aside
              key="admin-drawer"
              role="dialog"
              aria-modal="true"
              aria-label={`Order ${dossierOrder.orderNo}`}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="portal fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-[var(--color-card)] shadow-[-16px_0_48px_-16px_rgba(43,40,37,0.25)] sm:w-[560px] sm:rounded-l-2xl"
            >
              <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-[var(--color-card)] px-7 pt-7 pb-4">
                <div className="min-w-0">
                  <p className="truncate text-sm text-[var(--color-tx-soft)]">{dossierOrder.client.companyName || dossierOrder.client.name}</p>
                  <h3 className="text-2xl font-semibold">{dossierOrder.orderNo}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDossierOrderId(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--color-tx-soft)] transition hover:bg-[var(--color-sunk)] hover:text-[var(--color-tx)]"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-8 px-7 pb-10">
                {(() => {
                  const { tone, label } = riskTone(dossierOrder.riskLevel, dossierOrder.status);
                  return (
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm font-medium">{dossierOrder.currentMilestone.name}</p>
                        <div className="flex items-center gap-2">
                          {dossierOrder.isDelayFlagged && <StatusChip tone="watch">Marked as late</StatusChip>}
                          <StatusChip tone={tone}>{label}</StatusChip>
                        </div>
                      </div>
                      <Journey step={dossierOrder.currentMilestone.sequence} total={totalMilestones} tone={tone} className="mt-3" />
                      <div className="mt-5 flex flex-wrap gap-2">
                        {dossierOrder.status !== "cancelled" && (
                          <button
                            type="button"
                            onClick={() => setSelectedOrderForUpdate(dossierOrder)}
                            className="p-btn p-btn-primary p-btn-sm"
                          >
                            Update progress
                          </button>
                        )}
                        {dossierOrder.internalReferenceUrl && (
                          <a href={dossierOrder.internalReferenceUrl} target="_blank" rel="noopener noreferrer" className="p-btn p-btn-quiet p-btn-sm">
                            Carrier tracking
                            <ArrowSquareOut size={14} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Documents */}
                <section>
                  <h4 className="text-[15px] font-semibold">Documents</h4>
                  {dossierOrder.documents.length === 0 ? (
                    <p className="mt-1 text-sm text-[var(--color-tx-soft)]">Nothing uploaded yet.</p>
                  ) : (
                    <ul className="mt-2">
                      {dossierOrder.documents.map((doc) => (
                        <li key={doc.id} className="flex items-center gap-3 border-b border-[var(--color-rule)] py-3 last:border-0">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{doc.originalName}</p>
                            <p className="text-xs text-[var(--color-tx-soft)]">
                              {DOC_TYPES.find((d) => d.value === doc.type)?.label ?? doc.type}, {formatBytes(doc.sizeBytes)}, {formatDate(doc.uploadedAt)}
                            </p>
                          </div>
                          <span className="text-xs text-[var(--color-tx-soft)]">
                            {doc.visibility === "client" ? "Buyer can see" : "Internal"}
                          </span>
                          <a
                            href={`/api/client/orders/${encodeURIComponent(dossierOrder.id)}/documents/${encodeURIComponent(doc.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-btn p-btn-quiet p-btn-sm"
                          >
                            Open
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form onSubmit={handleStandaloneUpload} className="mt-4 rounded-xl bg-[var(--color-canvas)] p-4">
                    <p className="text-sm font-medium">Add a PDF</p>
                    {uploadError && (
                      <div role="alert" className="mt-2 rounded-xl bg-[var(--color-clay-tint)] px-3 py-2 text-sm text-[var(--color-clay)]">
                        {uploadError}
                      </div>
                    )}
                    <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#cfcac1] bg-[var(--color-card)] px-4 py-3 text-sm transition hover:border-[var(--color-dye)]">
                      <UploadSimple size={18} className="shrink-0 text-[var(--color-tx-soft)]" />
                      <span className={`min-w-0 flex-1 truncate ${uploadFile ? "" : "text-[var(--color-tx-soft)]"}`}>
                        {uploadFile ? uploadFile.name : "Choose a PDF, up to 10 MB"}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setUploadFile(file);
                          if (file && !uploadTitle.trim()) setUploadTitle(file.name);
                        }}
                      />
                    </label>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="upload-title" className="sr-only">Title</label>
                        <input
                          id="upload-title"
                          type="text"
                          value={uploadTitle}
                          onChange={(e) => setUploadTitle(e.target.value)}
                          placeholder="Title, e.g. Bill of lading (original)"
                          className="p-input"
                        />
                      </div>
                      <select value={uploadType} onChange={(e) => setUploadType(e.target.value)} aria-label="Document type" className="p-input">
                        {DOC_TYPES.map((d) => (
                          <option key={d.value} value={d.value}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={uploadVisibility}
                        onChange={(e) => setUploadVisibility(e.target.value as "client" | "internal")}
                        aria-label="Who can see it"
                        className="p-input"
                      >
                        <option value="client">Buyer can see it</option>
                        <option value="internal">Internal only</option>
                      </select>
                    </div>
                    <button type="submit" disabled={isUploadingDoc || !uploadFile} className="p-btn p-btn-primary p-btn-sm mt-3">
                      {isUploadingDoc && <SpinnerGap size={14} className="animate-spin" />}
                      {isUploadingDoc ? "Uploading…" : "Upload"}
                    </button>
                  </form>
                </section>

                {/* Issues */}
                <section>
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-[15px] font-semibold">Issues</h4>
                    <button type="button" onClick={() => setSelectedOrderForIssue(dossierOrder)} className="p-btn p-btn-ghost p-btn-sm">
                      Report issue
                    </button>
                  </div>
                  {dossierOrder.issues.length === 0 ? (
                    <p className="mt-1 text-sm text-[var(--color-tx-soft)]">None reported.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {dossierOrder.issues.map((issue) => {
                        const open = issue.status === "open";
                        return (
                          <li
                            key={issue.id}
                            className={`rounded-xl px-4 py-3 ${open ? (issue.severity === "high" ? "bg-[var(--color-clay-tint)]" : "bg-[var(--color-sun-tint)]") : "bg-[var(--color-canvas)]"}`}
                          >
                            <div className="flex items-center justify-between gap-3 text-sm">
                              <span className="font-medium capitalize">{issue.category}</span>
                              <span className="text-xs text-[var(--color-tx-soft)]">
                                {open ? `${issue.severity} priority` : "Resolved"}, {formatDate(issue.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-sm leading-relaxed">{issue.description}</p>
                            {open && (
                              <button
                                type="button"
                                onClick={() => handleResolveIssue(issue.id)}
                                disabled={resolvingIssueId === issue.id}
                                className="p-btn p-btn-quiet p-btn-sm mt-3"
                              >
                                <CheckCircle size={15} />
                                {resolvingIssueId === issue.id ? "Marking…" : "Mark as resolved"}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                {/* History */}
                <section>
                  <h4 className="text-[15px] font-semibold">History</h4>
                  <ol className="mt-3 space-y-4">
                    {dossierOrder.trackingLogs.map((log) => (
                      <li key={log.id} className="text-sm">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className="font-medium">
                            {log.toMilestone.name}
                            {!log.visibleToClient && (
                              <span className="ml-2 rounded-full bg-[var(--color-sunk)] px-2 py-0.5 text-xs font-normal text-[var(--color-tx-soft)]">
                                Hidden from buyer
                              </span>
                            )}
                          </span>
                          <time className="text-xs text-[var(--color-tx-soft)]" title={`Recorded ${formatDateTime(log.changedAt)}`}>
                            {formatDateTime(log.eventAt)}
                          </time>
                        </div>
                        {log.locationNote && <p className="mt-0.5 text-[var(--color-tx-soft)]">{log.locationNote}</p>}
                        {log.delayNote && <p className="mt-0.5 text-[var(--color-sun)]">Delay: {log.delayNote}</p>}
                        {log.reason && <p className="mt-0.5 text-[var(--color-tx-soft)]">Why: {log.reason}</p>}
                      </li>
                    ))}
                  </ol>
                </section>

                {dossierOrder.status === "active" && (
                  <section className="border-t border-[var(--color-rule)] pt-6">
                    <h4 className="text-[15px] font-semibold">Cancel this order</h4>
                    <p className="mt-1 text-sm text-[var(--color-tx-soft)]">
                      The order stays in the records, marked as cancelled. The buyer will see that too.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(dossierOrder.id, dossierOrder.orderNo)}
                      className="p-btn p-btn-danger p-btn-sm mt-3"
                    >
                      Cancel order
                    </button>
                  </section>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {selectedOrderForUpdate && (
        <QuickUpdateModal
          order={selectedOrderForUpdate}
          allMilestones={allMilestones}
          onClose={() => setSelectedOrderForUpdate(null)}
          onSuccess={() => {
            showToast(`${selectedOrderForUpdate.orderNo} updated.`);
            router.refresh();
          }}
        />
      )}

      {selectedOrderForIssue && (
        <ReportIssueModal
          order={selectedOrderForIssue}
          onClose={() => setSelectedOrderForIssue(null)}
          onSuccess={() => {
            showToast(`Issue reported on ${selectedOrderForIssue.orderNo}.`);
            router.refresh();
          }}
        />
      )}

      {isCreateModalOpen && (
        <CreateOrderModal
          clients={clients}
          initialPrefill={orderPrefill}
          onClose={() => {
            setIsCreateModalOpen(false);
            setOrderPrefill(undefined);
          }}
          onSuccess={() => {
            showToast("Order created. Tracking has started.");
            router.refresh();
          }}
        />
      )}

      {isCreateClientModalOpen && (
        <CreateClientModal
          onClose={() => setIsCreateClientModalOpen(false)}
          onSuccess={() => {
            showToast("Client added.");
            setActiveTab("clients");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
