import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Seed ini MENGHAPUS seluruh data lalu mengisi data demo.
// Jangan pernah dijalankan di database produksi.
if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
  console.error("❌ Seed demo ditolak karena NODE_ENV=production. Set ALLOW_DEMO_SEED=true hanya untuk staging.");
  process.exit(1);
}

async function main() {
  console.log("🌱 Starting rich database seeding for Bumi Charcoal...");

  // 1. Clear existing data in reverse dependency order
  await prisma.article.deleteMany();
  await prisma.galleryItem.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.issue.deleteMany();
  await prisma.document.deleteMany();
  await prisma.orderTrackingLog.deleteMany();
  await prisma.order.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.clientProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.counter.deleteMany();

  // 2. Seed 10 Milestones across 4 Phases
  const milestonesData = [
    { code: "M01_ORDER_CONFIRMED", name: "Order Confirmed", phase: "production", sequence: 1 },
    { code: "M02_DP_RECEIVED", name: "DP Received", phase: "production", sequence: 2 },
    { code: "M03_QUALITY_CHECK", name: "Quality Check", phase: "production", sequence: 3 },
    { code: "M04_PACKING", name: "Packing", phase: "packing_documents", sequence: 4 },
    { code: "M05_CONTAINER_STUFFING", name: "Container Stuffing", phase: "packing_documents", sequence: 5 },
    { code: "M06_DG_EXPORT_DOCS", name: "DG & Export Documents", phase: "packing_documents", sequence: 6 },
    { code: "M07_LOADED_AT_PORT", name: "Loaded at Port", phase: "shipping", sequence: 7 },
    { code: "M08_ON_BOARD_BL", name: "On Board & B/L Released", phase: "shipping", sequence: 8 },
    { code: "M09_IN_TRANSIT", name: "In Transit", phase: "shipping", sequence: 9 },
    { code: "M10_ARRIVED_PORT", name: "Arrived at Destination Port", phase: "delivery", sequence: 10 },
  ];

  const milestonesMap: Record<string, string> = {};
  for (const m of milestonesData) {
    const created = await prisma.milestone.create({ data: m });
    milestonesMap[m.code] = created.id;
  }
  console.log("✅ Seeded 10 Milestones in 4 Phases");

  // 3. Seed Users (Owner, Admin, 2 Clients)
  const passwordHash = await bcrypt.hash("bumi12345", 10);

  const owner = await prisma.user.create({
    data: {
      email: "owner@bumicharcoal.com",
      password: passwordHash,
      name: "Direksi PT Bumi Perkasa Nanjaya",
      role: "owner",
      companyName: "PT Bumi Perkasa Nanjaya",
      status: "active",
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: "admin@bumicharcoal.com",
      password: passwordHash,
      name: "Tim Operasional & Ekspor",
      role: "admin",
      companyName: "PT Bumi Perkasa Nanjaya",
      status: "active",
    },
  });

  const clientDubai = await prisma.user.create({
    data: {
      email: "buyer@albaraka-trading.ae",
      password: passwordHash,
      name: "Tariq Al-Mansoor",
      role: "client",
      companyName: "Al-Baraka General Trading LLC",
      status: "active",
    },
  });

  await prisma.clientProfile.create({
    data: {
      userId: clientDubai.id,
      companyName: "Al-Baraka General Trading LLC",
      country: "United Arab Emirates",
      city: "Dubai",
      address: "Al Ras, Deira, Commercial Area 4, Warehouse 12",
      phone: "+971 4 223 8891",
      contactPerson: "Tariq Al-Mansoor",
      taxId: "TRN-100293847500003",
    },
  });

  const clientGermany = await prisma.user.create({
    data: {
      email: "import@bavaria-handel.de",
      password: passwordHash,
      name: "Hans Richter",
      role: "client",
      companyName: "Bavaria Handelshaus GmbH",
      status: "active",
    },
  });

  await prisma.clientProfile.create({
    data: {
      userId: clientGermany.id,
      companyName: "Bavaria Handelshaus GmbH",
      country: "Germany",
      city: "Hamburg",
      address: "Speicherstadt Block B, Am Sandtorkai 48",
      phone: "+49 40 8921 3400",
      contactPerson: "Hans Richter",
      taxId: "DE-319482015",
    },
  });

  console.log("✅ Seeded Users (Owner, Admin, 2 Importers)");

  // 4. Seed Orders

  // ORDER 1: Al-Baraka - IN TRANSIT ON SEA (Green)
  const order1 = await prisma.order.create({
    data: {
      orderNo: "BC-2026-001",
      clientId: clientDubai.id,
      blNumber: "MAEU948271034",
      productCategory: "Cube briquettes",
      cargoDescription: "Premium Coconut Charcoal Briquettes (25x25x25mm Cube), 100% natural, master carton 10kg with inner plastic liner",
      quantity: 26.0,
      unit: "MT",
      cargoValue: 36400,
      currency: "USD",
      incoterm: "FOB",
      originPort: "Tanjung Emas, Semarang (IDSRG)",
      destinationPort: "Port of Jebel Ali (AEJEA)",
      destinationCountry: "United Arab Emirates",
      carrierName: "Maersk Line",
      etd: new Date("2026-10-28T08:00:00Z"),
      etaInitial: new Date("2026-11-20T14:00:00Z"),
      etaCurrent: new Date("2026-11-21T18:00:00Z"),
      atd: new Date("2026-10-29T13:00:00Z"),
      currentMilestoneId: milestonesMap["M09_IN_TRANSIT"],
      riskLevel: "green",
      internalReferenceUrl: "https://www.maersk.com/tracking/MAEU948271034",
      status: "active",
      createdById: admin.id,
    },
  });

  // ORDER 2: Bavaria Handelshaus - PACKING & STUFFING (Yellow Risk due to port congestion)
  const order2 = await prisma.order.create({
    data: {
      orderNo: "BC-2026-002",
      clientId: clientGermany.id,
      blNumber: null,
      productCategory: "Hexagonal briquettes",
      cargoDescription: "Hexagonal Coconut Shell Charcoal Briquettes, center-hole airflow, master box 10kg with branded inner sleeve",
      quantity: 22.0,
      unit: "MT",
      cargoValue: 28600,
      currency: "USD",
      incoterm: "CIF",
      originPort: "Tanjung Emas, Semarang (IDSRG)",
      destinationPort: "Port of Hamburg (DEHAM)",
      destinationCountry: "Germany",
      carrierName: "Hapag-Lloyd",
      etd: new Date("2026-12-05T10:00:00Z"),
      etaInitial: new Date("2027-01-08T12:00:00Z"),
      etaCurrent: new Date("2027-01-13T16:00:00Z"),
      currentMilestoneId: milestonesMap["M05_CONTAINER_STUFFING"],
      riskLevel: "yellow",
      internalReferenceUrl: "https://www.hapag-lloyd.com/en/tracking/HLX902819284",
      status: "active",
      createdById: admin.id,
    },
  });

  // ORDER 3: Al-Baraka - ARRIVED / DELIVERED (Historical On-Time Order)
  const order3 = await prisma.order.create({
    data: {
      orderNo: "BC-2026-003",
      clientId: clientDubai.id,
      blNumber: "MSKU849201948",
      productCategory: "Cube briquettes",
      cargoDescription: "Premium Coconut Shell Briquettes 26mm, neutral bulk master packaging 10kg",
      quantity: 18.0,
      unit: "MT",
      cargoValue: 25200,
      currency: "USD",
      incoterm: "FOB",
      originPort: "Tanjung Emas, Semarang (IDSRG)",
      destinationPort: "Port of Jebel Ali (AEJEA)",
      destinationCountry: "United Arab Emirates",
      carrierName: "MSC Mediterranean Shipping",
      etd: new Date("2026-09-12T08:00:00Z"),
      etaInitial: new Date("2026-10-16T12:00:00Z"),
      etaCurrent: new Date("2026-10-15T18:00:00Z"),
      atd: new Date("2026-09-12T08:00:00Z"),
      actualArrivalDate: new Date("2026-10-15T18:00:00Z"),
      currentMilestoneId: milestonesMap["M10_ARRIVED_PORT"],
      riskLevel: "green",
      internalReferenceUrl: null,
      status: "arrived",
      createdById: admin.id,
    },
  });

  // ORDER 4: Al-Baraka - PRODUCTION QUALITY CHECK (Green Active)
  const order4 = await prisma.order.create({
    data: {
      orderNo: "BC-2026-004",
      clientId: clientDubai.id,
      blNumber: null,
      productCategory: "Cube briquettes",
      cargoDescription: "Special Blend Calorie 7,600 kcal/kg, 25mm Cube Briquettes, Drop Test Certified",
      quantity: 26.0,
      unit: "MT",
      cargoValue: 36400,
      currency: "USD",
      incoterm: "FOB",
      originPort: "Tanjung Emas, Semarang (IDSRG)",
      destinationPort: "Port of Jebel Ali (AEJEA)",
      destinationCountry: "United Arab Emirates",
      carrierName: null,
      etd: new Date("2026-12-18T08:00:00Z"),
      etaInitial: new Date("2027-01-20T14:00:00Z"),
      etaCurrent: new Date("2027-01-20T14:00:00Z"),
      currentMilestoneId: milestonesMap["M03_QUALITY_CHECK"],
      riskLevel: "green",
      internalReferenceUrl: null,
      status: "active",
      createdById: admin.id,
    },
  });

  console.log("✅ Seeded 4 Orders (3 Active in Different Phases + 1 Arrived)");

  // 5. Seed Tracking Logs for Order 1
  await prisma.orderTrackingLog.createMany({
    data: [
      {
        orderId: order1.id,
        toMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        locationNote: "Kantor Pusat Jakarta Timur",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-05T09:00:00Z"),
        eventAt: new Date("2026-10-05T09:00:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        toMilestoneId: milestonesMap["M02_DP_RECEIVED"],
        locationNote: "Bank Mandiri Escrow Verification",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-07T14:30:00Z"),
        eventAt: new Date("2026-10-07T14:30:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M02_DP_RECEIVED"],
        toMilestoneId: milestonesMap["M03_QUALITY_CHECK"],
        locationNote: "Fasilitas Produksi & Lab Pengujian",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-18T11:00:00Z"),
        eventAt: new Date("2026-10-18T11:00:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M03_QUALITY_CHECK"],
        toMilestoneId: milestonesMap["M04_PACKING"],
        locationNote: "Packing Hall, Semarang Facility",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-21T16:00:00Z"),
        eventAt: new Date("2026-10-21T16:00:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M04_PACKING"],
        toMilestoneId: milestonesMap["M05_CONTAINER_STUFFING"],
        locationNote: "Container Yard 1x40ft HC (MSKU8392019)",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-23T10:00:00Z"),
        eventAt: new Date("2026-10-23T10:00:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M05_CONTAINER_STUFFING"],
        toMilestoneId: milestonesMap["M06_DG_EXPORT_DOCS"],
        locationNote: "Kantor Bea Cukai & Surveyor Ekspor",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-25T15:00:00Z"),
        eventAt: new Date("2026-10-25T15:00:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M06_DG_EXPORT_DOCS"],
        toMilestoneId: milestonesMap["M07_LOADED_AT_PORT"],
        locationNote: "Terminal Petikemas Pelabuhan Tanjung Emas",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-27T08:00:00Z"),
        eventAt: new Date("2026-10-27T08:00:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M07_LOADED_AT_PORT"],
        toMilestoneId: milestonesMap["M08_ON_BOARD_BL"],
        locationNote: "Kapal MV Maersk Genoa Voy 401W",
        delayNote: null,
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-29T13:00:00Z"),
        eventAt: new Date("2026-10-29T13:00:00Z"),
      },
      {
        orderId: order1.id,
        fromMilestoneId: milestonesMap["M08_ON_BOARD_BL"],
        toMilestoneId: milestonesMap["M09_IN_TRANSIT"],
        locationNote: "Laut Arab menuju Selat Hormuz (ETA diperbarui +1 hari akibat kepadatan lalu lintas)",
        delayNote: "Jadwal sandar feeder di Colombo bergeser 18 jam",
        etaSnapshot: new Date("2026-11-21T18:00:00Z"),
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-12T07:30:00Z"),
        eventAt: new Date("2026-11-12T07:30:00Z"),
      },
    ],
  });

  // Tracking Logs for Order 2 (At Risk)
  await prisma.orderTrackingLog.createMany({
    data: [
      {
        orderId: order2.id,
        toMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        locationNote: "Sales contract signed for winter distribution in Europe.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-01T10:00:00Z"),
        eventAt: new Date("2026-11-01T10:00:00Z"),
      },
      {
        orderId: order2.id,
        fromMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        toMilestoneId: milestonesMap["M02_DP_RECEIVED"],
        locationNote: "50% down payment received via Deutsche Bank wire transfer.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-04T11:00:00Z"),
        eventAt: new Date("2026-11-04T11:00:00Z"),
      },
      {
        orderId: order2.id,
        fromMilestoneId: milestonesMap["M02_DP_RECEIVED"],
        toMilestoneId: milestonesMap["M03_QUALITY_CHECK"],
        locationNote: "Hexagonal charcoal extrusion & moisture testing passed (4.9%).",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-14T14:00:00Z"),
        eventAt: new Date("2026-11-14T14:00:00Z"),
      },
      {
        orderId: order2.id,
        fromMilestoneId: milestonesMap["M03_QUALITY_CHECK"],
        toMilestoneId: milestonesMap["M04_PACKING"],
        locationNote: "Master carton assembly and palletizing completed.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-18T16:00:00Z"),
        eventAt: new Date("2026-11-18T16:00:00Z"),
      },
      {
        orderId: order2.id,
        fromMilestoneId: milestonesMap["M04_PACKING"],
        toMilestoneId: milestonesMap["M05_CONTAINER_STUFFING"],
        locationNote: "Semarang Container Freight Station. Feeder delay reported.",
        delayNote: "Feeder vessel delayed due to seasonal weather in Java Sea. ETA revised +5 days.",
        etaSnapshot: new Date("2027-01-13T16:00:00Z"),
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-21T09:00:00Z"),
        eventAt: new Date("2026-11-21T09:00:00Z"),
      },
    ],
  });

  // Tracking Logs for Order 3 (Arrived)
  await prisma.orderTrackingLog.createMany({
    data: [
      {
        orderId: order3.id,
        toMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        locationNote: "Order confirmed under standard framework contract.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-08-20T08:00:00Z"),
        eventAt: new Date("2026-08-20T08:00:00Z"),
      },
      {
        orderId: order3.id,
        fromMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        toMilestoneId: milestonesMap["M10_ARRIVED_PORT"],
        locationNote: "Discharged safely at Jebel Ali Terminal 2. Customs cleared.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-10-15T18:00:00Z"),
        eventAt: new Date("2026-10-15T18:00:00Z"),
      },
    ],
  });

  // Tracking Logs for Order 4 (Production)
  await prisma.orderTrackingLog.createMany({
    data: [
      {
        orderId: order4.id,
        toMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        locationNote: "Order confirmed for January delivery batch.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-10T09:00:00Z"),
        eventAt: new Date("2026-11-10T09:00:00Z"),
      },
      {
        orderId: order4.id,
        fromMilestoneId: milestonesMap["M01_ORDER_CONFIRMED"],
        toMilestoneId: milestonesMap["M02_DP_RECEIVED"],
        locationNote: "Wire transfer confirmed.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-12T14:00:00Z"),
        eventAt: new Date("2026-11-12T14:00:00Z"),
      },
      {
        orderId: order4.id,
        fromMilestoneId: milestonesMap["M02_DP_RECEIVED"],
        toMilestoneId: milestonesMap["M03_QUALITY_CHECK"],
        locationNote: "Kiln carbonization batch 4 underway. Sample drop-testing.",
        visibleToClient: true,
        changedById: admin.id,
        changedAt: new Date("2026-11-20T11:00:00Z"),
        eventAt: new Date("2026-11-20T11:00:00Z"),
      },
    ],
  });

  // 6. Seed Documents
  await prisma.document.createMany({
    data: [
      {
        orderId: order1.id,
        type: "COMMERCIAL_INVOICE",
        fileName: "INV-2026-001-AlBaraka.pdf",
        originalName: "Commercial_Invoice_BC_001.pdf",
        storagePath: "/storage/documents/orders/BC-2026-001/invoice.pdf",
        mimeType: "application/pdf",
        sizeBytes: 245000,
        version: 1,
        visibility: "client",
        uploadedById: admin.id,
      },
      {
        orderId: order1.id,
        type: "PACKING_LIST",
        fileName: "PL-2026-001-AlBaraka.pdf",
        originalName: "Packing_List_BC_001.pdf",
        storagePath: "/storage/documents/orders/BC-2026-001/packing_list.pdf",
        mimeType: "application/pdf",
        sizeBytes: 198000,
        version: 1,
        visibility: "client",
        uploadedById: admin.id,
      },
      {
        orderId: order1.id,
        type: "BL",
        fileName: "BL-MAEU948271034-Original.pdf",
        originalName: "Bill_of_Lading_Released.pdf",
        storagePath: "/storage/documents/orders/BC-2026-001/bl.pdf",
        mimeType: "application/pdf",
        sizeBytes: 512000,
        version: 1,
        visibility: "client",
        uploadedById: admin.id,
      },
      {
        orderId: order1.id,
        type: "COA",
        fileName: "COA-Batch-BC2026-A12.pdf",
        originalName: "Certificate_of_Analysis_Batch_A12.pdf",
        storagePath: "/storage/documents/orders/BC-2026-001/coa.pdf",
        mimeType: "application/pdf",
        sizeBytes: 380000,
        version: 1,
        visibility: "client",
        uploadedById: admin.id,
      },
      {
        orderId: order1.id,
        type: "MSDS",
        fileName: "MSDS-UN1361-BumiCharcoal.pdf",
        originalName: "Material_Safety_Data_Sheet_UN1361.pdf",
        storagePath: "/storage/documents/orders/BC-2026-001/msds.pdf",
        mimeType: "application/pdf",
        sizeBytes: 420000,
        version: 1,
        visibility: "client",
        uploadedById: admin.id,
      },
      {
        orderId: order1.id,
        type: "PEB",
        fileName: "Internal-PEB-Customs-Clearance.pdf",
        originalName: "PEB_Approval_Official.pdf",
        storagePath: "/storage/documents/orders/BC-2026-001/peb.pdf",
        mimeType: "application/pdf",
        sizeBytes: 310000,
        version: 1,
        visibility: "internal",
        uploadedById: admin.id,
      },
      // Documents for Order 2
      {
        orderId: order2.id,
        type: "COMMERCIAL_INVOICE",
        fileName: "INV-2026-002-Bavaria.pdf",
        originalName: "Commercial_Invoice_BC_002.pdf",
        storagePath: "/storage/documents/orders/BC-2026-002/invoice.pdf",
        mimeType: "application/pdf",
        sizeBytes: 250000,
        version: 1,
        visibility: "client",
        uploadedById: admin.id,
      },
      {
        orderId: order2.id,
        type: "COA",
        fileName: "COA-Batch-BC2026-B04.pdf",
        originalName: "COA_Lab_Test_HEX_B04.pdf",
        storagePath: "/storage/documents/orders/BC-2026-002/coa.pdf",
        mimeType: "application/pdf",
        sizeBytes: 310000,
        version: 1,
        visibility: "client",
        uploadedById: admin.id,
      },
    ],
  });

  // 7. Seed Issues (1 Open on Order 2, 1 Resolved on Order 1)
  await prisma.issue.createMany({
    data: [
      {
        orderId: order2.id,
        milestoneId: milestonesMap["M05_CONTAINER_STUFFING"],
        category: "carrier",
        description: "Feeder vessel delayed due to seasonal weather in Java Sea. Carrier shifted booking to next feeder window.",
        severity: "medium",
        status: "open",
        reportedById: admin.id,
      },
      {
        orderId: order1.id,
        milestoneId: milestonesMap["M09_IN_TRANSIT"],
        category: "delay",
        description: "Bunkering queue at Colombo transshipment port shifted ETA by +1 day.",
        severity: "low",
        status: "resolved",
        reportedById: admin.id,
        resolvedAt: new Date("2026-11-14T08:00:00Z"),
      },
    ],
  });

  // 8. Seed Inquiries (RFQs)
  await prisma.inquiry.createMany({
    data: [
      {
        referenceCode: "RFQ-2026-001",
        productCategory: "cube",
        specificationDetail: "Cube 25x25x25mm, Premium Grade, Max Ash 2.2%, Calorie min 7500 kcal/kg",
        packagingPreference: "Master carton 10kg with individual 1kg inner box, custom private label",
        volume: "1x40ft HC (approx 26 MT)",
        destinationCountry: "United Arab Emirates",
        destinationPort: "Port of Jebel Ali",
        incotermPreference: "FOB",
        companyName: "Al-Baraka General Trading LLC",
        contactName: "Tariq Al-Mansoor",
        businessEmail: "buyer@albaraka-trading.ae",
        phone: "+971 4 223 8891",
        notes: "Target delivery mid November ahead of their peak season.",
        status: "won",
        assignedSalesId: admin.id,
      },
      {
        referenceCode: "RFQ-2026-002",
        productCategory: "cube",
        specificationDetail: "Cube 26x26x26mm, Medium Grade, Ash max 2.5%",
        packagingPreference: "Standard neutral 10kg master box",
        volume: "1x20ft FCL (18 MT)",
        destinationCountry: "Germany",
        destinationPort: "Port of Hamburg",
        incotermPreference: "CIF",
        companyName: "Bavaria Handelshaus GmbH",
        contactName: "Hans Richter",
        businessEmail: "h.richter@bavaria-handel.de",
        phone: "+49 89 4521 9830",
        notes: "Request sample 2kg sent to Munich office first before placing bulk contract.",
        status: "reviewing",
        assignedSalesId: admin.id,
      },
      {
        referenceCode: "RFQ-2026-003",
        productCategory: "hexagonal",
        specificationDetail: "Hexagonal with center hole, Grade A, Long burning time min 4 hours",
        packagingPreference: "20kg PP woven bag with inner plastic lining",
        volume: "2x40ft HC (52 MT)",
        destinationCountry: "Australia",
        destinationPort: "Port of Melbourne",
        incotermPreference: "FOB",
        companyName: "Southern Cross Fuel Supplies Pty",
        contactName: "Liam O'Connor",
        businessEmail: "liam@southerncrossfuel.com.au",
        phone: "+61 3 9820 4412",
        notes: "Looking for a long-term supply agreement for their wholesale network.",
        status: "new",
      },
      {
        referenceCode: "RFQ-2026-004",
        productCategory: "flat",
        specificationDetail: "Flat 25x25x17mm, Premium Grade, White ash guaranteed",
        packagingPreference: "Custom 1kg retail boxes (embossed gold foil)",
        volume: "1x40ft HC (26 MT)",
        destinationCountry: "United States",
        destinationPort: "Port of Los Angeles",
        incotermPreference: "CIF",
        companyName: "Pacific Coast Fuel Trading Inc",
        contactName: "David Miller",
        businessEmail: "dmiller@calsmoke.com",
        phone: "+1 310 555 0192",
        notes: "Urgent quote needed for spring 2027 inventory replenishment.",
        status: "quotation_prepared",
        assignedSalesId: admin.id,
      },
    ],
  });

  // 9. Seed Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        userId: admin.id,
        action: "CREATE_ORDER",
        entity: "order",
        entityId: order1.id,
        details: JSON.stringify({ orderNo: "BC-2026-001", volume: "26 MT" }),
      },
      {
        userId: admin.id,
        action: "UPDATE_MILESTONE",
        entity: "order",
        entityId: order1.id,
        details: JSON.stringify({ toMilestone: "M09_IN_TRANSIT", eta: "2026-11-21" }),
      },
      {
        userId: admin.id,
        action: "CREATE_ORDER",
        entity: "order",
        entityId: order2.id,
        details: JSON.stringify({ orderNo: "BC-2026-002", risk: "yellow" }),
      },
    ],
  });

  // 10. Seed Public Project Gallery Items
  await prisma.galleryItem.createMany({
    data: [
      {
        title: "40ft HC Container Stuffing for Jebel Ali Export",
        category: "Loading & Stuffing",
        location: "Port of Tanjung Emas, Semarang (IDSRG)",
        caption: "26 Metric Tons of 25mm cube coconut briquettes packed in double-wall 10kg master cartons with moisture-barrier PE liners.",
        imageUrl: "/images/gallery/container-stuffing-semarang.svg",
        projectDate: new Date("2026-10-25T09:00:00Z"),
        isPublished: true,
        createdById: admin.id,
      },
      {
        title: "High-Density 25mm Cube Molding & Oven Drying",
        category: "Production & Kiln",
        location: "Central Java Manufacturing Facility",
        caption: "Continuous extrusion and controlled 48-hour oven curing ensuring sub-5% moisture content and crack-free structure.",
        imageUrl: "/images/gallery/kiln-production-central-java.svg",
        projectDate: new Date("2026-10-18T11:00:00Z"),
        isPublished: true,
        createdById: admin.id,
      },
      {
        title: "Pre-Shipment Ash & Drop Test Certification",
        category: "Quality Lab",
        location: "Semarang Export QA Lab",
        caption: "Batch verification confirming 2.1% white ash, 7,620 kcal/kg calorific value, and three-story concrete drop resilience.",
        imageUrl: "/images/gallery/lab-drop-ash-testing.svg",
        projectDate: new Date("2026-11-04T14:00:00Z"),
        isPublished: true,
        createdById: admin.id,
      },
      {
        title: "Custom Private Label 1kg Inner Box Printing",
        category: "Packaging OEM",
        location: "Jakarta & Semarang Packaging Line",
        caption: "Gold-foil embossed inner packaging and UN 1361 compliant outer master boxes tailored for European distributors.",
        imageUrl: "/images/gallery/oem-private-label-cartons.svg",
        projectDate: new Date("2026-11-12T10:00:00Z"),
        isPublished: true,
        createdById: admin.id,
      },
    ],
  });

  // 11. Seed Public Articles & Operational Updates
  await prisma.article.createMany({
    data: [
      {
        slug: "november-dispatch-al-baraka-dubai-26mt",
        title: "November Export Dispatch: 26 MT Cube Briquettes Sailed to Jebel Ali",
        category: "Shipment Dispatch",
        excerpt: "PT Bumi Perkasa Nanjaya completed stuffing and customs clearance for a full 40ft High Cube consignment of cube briquettes bound for Dubai.",
        content: `Our export operations desk in Semarang has finalized pre-shipment inspection, Self-Heating Test Certificate (SHTC) verification, and PEB customs clearance for order BC-2026-001 bound for Port of Jebel Ali, UAE.\n\nEach master carton is lined with food-grade inner moisture plastic and stacked to maximize airflow inside the 40ft High Cube container. Independent lab sampling recorded 2.1% compact white ash and 7,620 kcal/kg heat output.\n\nImporters can track every milestone in real time through our Client Tracking Portal, including direct access to Commercial Invoice, Packing List, Certificate of Analysis, and Ocean Bill of Lading.`,
        coverImageUrl: "/images/gallery/container-stuffing-semarang.svg",
        authorName: "Bumi Charcoal Export Desk",
        isPublished: true,
        publishedAt: new Date("2026-11-18T08:00:00Z"),
        createdById: admin.id,
      },
      {
        slug: "understanding-charcoal-specifications",
        title: "Understanding Coconut Charcoal Briquette Specifications",
        category: "Technical Guide",
        excerpt: "A practical guide on evaluating ash percentage, moisture levels, fixed carbon, and drop-test resilience before locking annual contracts.",
        content: `When sourcing Indonesian coconut shell charcoal briquettes, importers should evaluate four laboratory indicators rather than relying solely on unit price.\n\n1. Ash Content (Target <= 2.5%): Lower mineral contamination produces tight, snow-white ash that stays compact without smothering the heat.\n\n2. Moisture Content (Target <= 6.0%): Excess moisture causes briquettes to crack during lighting and increases weight loss in transit.\n\n3. Fixed Carbon (Target >= 78%): Drives clean, odorless burning for 90 to 120 minutes per burn.\n\n4. Drop Test Resilience: Three drops from 1.5 meters onto concrete confirm strong natural tapioca binding without chemical additives.`,
        coverImageUrl: "/images/gallery/lab-drop-ash-testing.svg",
        authorName: "QA Engineering Team",
        isPublished: true,
        publishedAt: new Date("2026-11-10T09:30:00Z"),
        createdById: admin.id,
      },
      {
        slug: "demystifying-un-1361-dangerous-goods",
        title: "Demystifying UN 1361 Dangerous Goods Clearance for Ocean Freight",
        category: "Compliance",
        excerpt: "Why Self-Heating Test Certificates (SHTC), kiln cooling logs, and carrier DG approval protect your container from port holds.",
        content: `Charcoal briquettes fall under IMDG Code UN 1361 Class 4.2 (Substances liable to spontaneous combustion). Shipping lines require documented proof that cargo has cooled sufficiently and passed laboratory self-heating tests prior to gate-in.\n\nAt Bumi Charcoal, every production batch undergoes natural ambient cooling, oven moisture stabilization, and a 24-hour thermal stability test certified by an accredited surveyor.\n\nProviding clean MSDS and SHTC paperwork before stuffing eliminates unexpected vessel rollovers and detention charges at transshipment hubs.`,
        coverImageUrl: "/images/gallery/kiln-production-central-java.svg",
        authorName: "Export Compliance Desk",
        isPublished: true,
        publishedAt: new Date("2026-11-02T14:00:00Z"),
        createdById: admin.id,
      },
      {
        slug: "preparing-first-private-label-container",
        title: "Preparing Your First OEM Private Label Charcoal Container Order",
        category: "Export Operations",
        excerpt: "Checklist of packaging dielines, barcode placement, 20ft vs 40ft HC loading configurations, and Incoterms for first-time importers.",
        content: `Launching your own retail briquette brand starts with aligning packaging geometry and container loading math.\n\nA 1x20ft FCL holds roughly 17 to 18 Metric Tons depending on inner box dimensions, while a 1x40ft High Cube optimizes ocean freight per kilogram by carrying up to 26 Metric Tons.\n\nOur packaging desk supplies print-ready vector dielines for 1kg, 500g, and 250g inner boxes, coordinates moisture-barrier inner polybags, and verifies barcode scannability before master carton sealing.`,
        coverImageUrl: "/images/gallery/oem-private-label-cartons.svg",
        authorName: "OEM Packaging Team",
        isPublished: true,
        publishedAt: new Date("2026-10-24T11:00:00Z"),
        createdById: admin.id,
      },
    ],
  });

  console.log("🚀 Rich database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
