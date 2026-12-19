// Catalogue PDF: an exact port of legacy/pdfGenerator.js (PDF_CONFIG, drawHeader, popular rows, page numbers).
// jsPDF + jspdf-autotable load only when the button is clicked. The list is the fresh store's full list, in the
// shared display order (D7), so the PDF order now matches the screen.
import { readDistributorUnlocked } from "./catalogue/distributor-access";
import type { Product } from "./catalogue/types";

/* =============================================================================
   CONFIGURATION (verbatim, except the logo path: the file is "Card.jpg")
   ============================================================================= */

const PDF_CONFIG = {
  companyName: "Medswell Distributors",
  orderUrl: "https://medswelldistributors.in/catlogue",

  // Local assets
  logoPath: "/assets/Card.jpg",
  qrPath: "/assets/Medswell_Site_QR.png",

  colors: {
    headerBg: [52, 58, 64],
    headerText: [255, 255, 255],
    urlText: [100, 180, 255],
    rowEven: [255, 255, 255],
    rowOdd: [248, 249, 250],
    text: [52, 58, 64],
    border: [222, 226, 230],
    popularBg: [254, 243, 199], // Amber-100
    popularStripe: [245, 158, 11], // Amber-500
  } as Record<string, [number, number, number]>,

  fonts: {
    header: 16,
    subheader: 9,
    tableHeader: 9,
    tableBody: 10,
    pageNumber: 5,
  },

  columns: {
    no: 5,
    name: 20,
    company: 12,
    content: 50,
    mrp: 7,
    rate: 7,
  },
};

type JsPdfDoc = InstanceType<typeof import("jspdf").jsPDF>;

/* =============================================================================
   IMAGE LOADING (verbatim)
   ============================================================================= */

async function loadImageAsBase64(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${path}`));
    img.src = path;
  });
}

/* =============================================================================
   PDF GENERATION
   ============================================================================= */

/** `products` is null when the catalogue could not be loaded. */
export async function downloadCataloguePdf(products: Product[] | null): Promise<void> {
  let jsPDF: typeof import("jspdf").jsPDF;
  let autoTable: typeof import("jspdf-autotable").autoTable;
  try {
    [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  } catch {
    alert("PDF library not loaded. Please refresh the page and try again.");
    return;
  }

  try {
    if (!products) throw new Error("Failed to fetch products from database");
    console.log(`[PDF] Found ${products.length} products`);

    if (products.length === 0) {
      alert("No products found in the database.");
      return;
    }

    // Initialize PDF
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Load images from local assets
    let logoBase64: string | null = null;
    let qrBase64: string | null = null;

    try {
      [logoBase64, qrBase64] = await Promise.all([loadImageAsBase64(PDF_CONFIG.logoPath), loadImageAsBase64(PDF_CONFIG.qrPath)]);
    } catch (imgError) {
      console.warn("[PDF] Could not load images:", imgError);
      alert("Warning: Logo or QR code image not found. PDF will be generated without images.");
    }

    // Draw header
    const startY = drawHeader(doc, logoBase64, qrBase64, pageWidth);

    const showRate = readDistributorUnlocked();

    // Prepare table data
    const tableData = products.map((product, index) => {
      const row: (string | number)[] = [
        index + 1,
        product.name || "-",
        product.companyName || "-",
        product.content || "-",
        product.mrp ? `${product.mrp}` : "-",
      ];
      if (showRate) row.push(product.rate ? `${product.rate}` : "-");
      return row;
    });

    // Calculate column widths
    const contentWidth = pageWidth;
    const contentShare = showRate ? PDF_CONFIG.columns.content : PDF_CONFIG.columns.content + PDF_CONFIG.columns.rate;
    const colWidths = {
      no: (PDF_CONFIG.columns.no / 100) * contentWidth,
      name: (PDF_CONFIG.columns.name / 100) * contentWidth,
      company: (PDF_CONFIG.columns.company / 100) * contentWidth,
      content: (contentShare / 100) * contentWidth,
      mrp: (PDF_CONFIG.columns.mrp / 100) * contentWidth,
      rate: (PDF_CONFIG.columns.rate / 100) * contentWidth,
    };

    // Generate table (jspdf-autotable v5: autoTable(doc, options) instead of doc.autoTable(options))
    autoTable(doc, {
      startY: startY,
      head: [showRate ? ["NO", "NAME", "COMPANY", "CONTENT", "MRP", "RATE"] : ["NO", "NAME", "COMPANY", "CONTENT", "MRP"]],
      body: tableData,
      margin: { left: 0, right: 0 },
      styles: {
        font: "helvetica",
        fontSize: PDF_CONFIG.fonts.tableBody,
        cellPadding: 1,
        textColor: PDF_CONFIG.colors.text,
        lineColor: PDF_CONFIG.colors.border,
        lineWidth: 0,
      },
      headStyles: {
        fillColor: PDF_CONFIG.colors.headerBg,
        textColor: PDF_CONFIG.colors.headerText,
        fontSize: PDF_CONFIG.fonts.tableHeader,
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: colWidths.no, halign: "center" },
        1: { cellWidth: colWidths.name },
        2: { cellWidth: colWidths.company },
        3: { cellWidth: colWidths.content },
        4: { cellWidth: colWidths.mrp },
        ...(showRate ? { 5: { cellWidth: colWidths.rate } } : {}),
      },
      alternateRowStyles: {
        fillColor: PDF_CONFIG.colors.rowOdd,
      },
      bodyStyles: {
        fillColor: PDF_CONFIG.colors.rowEven,
      },
      didParseCell: (data) => {
        if (data.section !== "body") return;
        const product = products[data.row.index];
        if (!product?.isPopular) return;

        data.cell.styles.fillColor = PDF_CONFIG.colors.popularBg;
        data.cell.styles.fontStyle = "bold";
      },
      didDrawCell: (data) => {
        if (data.section !== "body") return;
        const product = products[data.row.index];
        if (!product?.isPopular) return;

        if (data.column.index === 0) {
          const { x, y, height } = data.cell;
          doc.setFillColor(...PDF_CONFIG.colors.popularStripe);
          doc.rect(x - 1.2, y, 1.2, height, "F");
        }
      },
      didDrawPage: () => {
        // jsPDF 4 types expose it on the document; doc.internal.getCurrentPageInfo is the same function.
        const pageNum = doc.getCurrentPageInfo().pageNumber;
        addPageNumber(doc, pageNum, pageHeight, pageWidth);
      },
    });

    // Save PDF
    const fileName = `MedsWell_Catalogue_${formatDate(new Date())}.pdf`;
    doc.save(fileName);
    console.log(`[PDF] Saved as: ${fileName}`);
  } catch (error) {
    console.error("[PDF] Generation error:", error);
    alert("Failed to generate PDF. Check console for details.");
  }
}

/* =============================================================================
   HELPER FUNCTIONS (verbatim)
   ============================================================================= */

function drawHeader(doc: JsPdfDoc, logoBase64: string | null, qrBase64: string | null, pageWidth: number) {
  const headerHeight = 32; // slightly taller to fit all 4 lines
  const y = 0;

  // Black background
  doc.setFillColor(0, 0, 0);
  doc.rect(0, y, pageWidth, headerHeight, "F");

  // Logo (left side) - Card.jpg
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, "JPEG", 3, y + 4, 35, 22);
    } catch (e) {
      console.warn("[PDF] Could not add logo:", e);
    }
  }

  // Line 1: Company name (Center)
  doc.setTextColor(...PDF_CONFIG.colors.headerText);
  doc.setFontSize(PDF_CONFIG.fonts.header);
  doc.setFont("helvetica", "bold");
  doc.text(PDF_CONFIG.companyName, pageWidth / 2, y + 8, { align: "center" });

  // Line 2: Website Order URL (Center Link)
  doc.setFontSize(PDF_CONFIG.fonts.subheader);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...PDF_CONFIG.colors.urlText);
  doc.text(`Place Order From: ${PDF_CONFIG.orderUrl}`, pageWidth / 2, y + 14, { align: "center" });

  // Line 3: Company Mobile Number (Center Below URL)
  doc.setFontSize(PDF_CONFIG.fonts.subheader);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text(`Contact / WhatsApp: +91 99046 85222`, pageWidth / 2, y + 20, { align: "center" });

  // Line 4: Rate Disclaimer Note
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(255, 193, 7);
  doc.text(`* Prices may vary by up to ±5% depending on the order quantity.`, pageWidth / 2, y + 27, { align: "center" });

  // QR Code (right side)
  if (qrBase64) {
    try {
      doc.addImage(qrBase64, "PNG", pageWidth - 23, y + 4, 20, 20);
    } catch (e) {
      console.warn("[PDF] Could not add QR code:", e);
    }
  }

  // Reset text color
  doc.setTextColor(...PDF_CONFIG.colors.text);

  return y + headerHeight + 6;
}

function addPageNumber(doc: JsPdfDoc, pageNum: number, pageHeight: number, pageWidth: number) {
  doc.setFontSize(PDF_CONFIG.fonts.pageNumber);
  doc.setTextColor(100, 100, 100);
  doc.text(`${pageNum}`, pageWidth / 2, pageHeight - 10, { align: "center" });
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
