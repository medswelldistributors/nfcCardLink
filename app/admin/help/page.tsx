// Admin help. Same content as legacy/help.html; the old file names in the text point at the new paths (8.6).
import type { Metadata } from "next";
import { HelpFaq } from "@/components/admin/HelpFaq";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "Admin Help Guide" };

export default function HelpPage() {
  return (
    <main className="container admin-main page-admin-help">
      {/* Page Header */}
      <div className="page-header text-center">
        <h1>
          <Icon name="book-open" className="me-3" />
          Admin Help Guide
        </h1>
        <p className="mb-0 opacity-75">MedsWell Admin Panel का complete usage guide</p>
      </div>

      <div className="row">
        {/* Table of Contents */}
        <div className="col-lg-3 mb-4">
          <div className="help-card">
            <div className="help-card-header">
              <Icon name="list-ul" className="me-2" />
              Quick Links
            </div>
            <div className="help-card-body p-2">
              <a href="#add-product" className="toc-link">
                <Icon name="plus" className="me-2 text-muted" />
                Product Add करें
              </a>
              <a href="#update-product" className="toc-link">
                <Icon name="edit" className="me-2 text-muted" />
                Product Update करें
              </a>
              <a href="#delete-product" className="toc-link">
                <Icon name="trash" className="me-2 text-muted" />
                Product Delete करें
              </a>
              <a href="#pdf-report" className="toc-link">
                <Icon name="file-pdf" className="me-2 text-muted" />
                PDF Report बनाएं
              </a>
              <a href="#login-logout" className="toc-link">
                <Icon name="right-from-bracket" className="me-2 text-muted" />
                Login / Logout
              </a>
              <a href="#faq" className="toc-link">
                <Icon name="circle-question" className="me-2 text-muted" />
                FAQs
              </a>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="col-lg-9">
          {/* ========== ADD PRODUCT ========== */}
          <div className="help-card" id="add-product">
            <div className="help-card-header">
              <Icon name="plus-circle" className="me-2" />
              Product Add कैसे करें?
            </div>
            <div className="help-card-body">
              <h6 className="text-primary fw-bold mb-3">📋 Input Format (Line by Line)</h6>
              <p>एक product add करने के लिए textarea में नीचे दिए गए sequence में data enter करें:</p>

              <table className="table table-bordered field-table">
                <thead>
                  <tr>
                    <th>Line #</th>
                    <th>Field Name</th>
                    <th>Example</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>1</td>
                    <td>Product Name</td>
                    <td>Dolo 650</td>
                    <td>
                      <span className="badge-required">Required</span>
                    </td>
                  </tr>
                  <tr>
                    <td>2</td>
                    <td>Company Name</td>
                    <td>Micro Labs</td>
                    <td>
                      <span className="badge-required">Required</span>
                    </td>
                  </tr>
                  <tr>
                    <td>3</td>
                    <td>Content</td>
                    <td>Paracetamol</td>
                    <td>
                      <span className="badge-required">Required</span>
                    </td>
                  </tr>
                  <tr>
                    <td>4</td>
                    <td>Form</td>
                    <td>Tablet</td>
                    <td>
                      <span className="badge-required">Required</span>
                    </td>
                  </tr>
                  <tr>
                    <td>5</td>
                    <td>Strength (mg/ml)</td>
                    <td>650mg</td>
                    <td>
                      <span className="badge-required">Required</span>
                    </td>
                  </tr>
                  <tr>
                    <td>6</td>
                    <td>MRP</td>
                    <td>35 या -</td>
                    <td>
                      <span className="badge-optional">Optional</span>
                    </td>
                  </tr>
                  <tr>
                    <td>7</td>
                    <td>Rate</td>
                    <td>28 या -</td>
                    <td>
                      <span className="badge-optional">Optional</span>
                    </td>
                  </tr>
                  <tr>
                    <td>8</td>
                    <td>Unit of Sale</td>
                    <td>Strip</td>
                    <td>
                      <span className="badge-required">Required</span>
                    </td>
                  </tr>
                  <tr>
                    <td>9</td>
                    <td>Unit Name</td>
                    <td>Tablet</td>
                    <td>
                      <span className="badge-required">Required</span>
                    </td>
                  </tr>
                  <tr>
                    <td>10</td>
                    <td>Image URL</td>
                    <td>https://...</td>
                    <td>
                      <span className="badge-optional">Optional</span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <h6 className="text-primary fw-bold mb-3 mt-4">📝 Example Input</h6>
              <div className="code-block">
                Dolo 650 Micro Labs Paracetamol Tablet 650mg 35 28 Strip Tablet https://example.com/dolo.jpg Crocin Advance GSK Paracetamol Tablet 500mg 25 20
                Box Tablet
              </div>

              <div className="tip-box">
                <Icon name="lightbulb" className="me-2 fs-5" />
                <strong>Tip:</strong> Multiple products add करने के लिए उन्हें <strong>empty line</strong> से separate करें।
              </div>

              <h6 className="text-primary fw-bold mb-3 mt-4">❓ अगर कोई Field Empty रखनी हो?</h6>
              <p>अगर आप किसी field को empty रखना चाहते हैं:</p>
              <ul>
                <li>
                  <strong>MRP / Rate</strong> (Line 6-7) - अगर price available नहीं है तो <strong>"-"</strong> लिखें
                </li>
                <li>
                  <strong>Image URL</strong> (Line 10) - Simply skip करें, blank छोड़ें
                </li>
                <li>
                  <strong>Other Required Fields</strong> - खाली नहीं छोड़ सकते, कम से कम "-" या "N/A" लिखें
                </li>
              </ul>

              <div className="code-block">
                Ozole-D Abbott Omeprazole and Domperidone Capsules 20 mg + 10 mg - - 15 Capsules Strip https://example.com/ozole.jpg
              </div>
              <small className="text-muted">^ MRP और Rate में "-" use किया गया — product बिना price के add होगा</small>

              <h6 className="text-primary fw-bold mb-3 mt-4">📊 Results Modal — क्या Add हुआ, क्या Fail हुआ?</h6>
              <p>
                Submit करने के बाद एक <strong>Results Modal</strong> popup होगा जो हर product का status दिखाएगा:
              </p>
              <ul>
                <li>
                  <Icon name="circle-check" className="text-success me-1" /> <strong>Green</strong> = Product successfully add हुआ
                </li>
                <li>
                  <Icon name="circle-xmark" className="text-danger me-1" /> <strong>Red</strong> = Product fail हुआ — reason भी दिखेगा (जैसे "name is required")
                </li>
              </ul>
              <p>इससे आपको exactly पता चलेगा कि कौन सा product add हुआ और कौन सा नहीं।</p>

              <div className="warning-box mt-3">
                <Icon name="triangle-exclamation" className="me-2 fs-5" />
                <strong>Warning:</strong> अगर 9 lines से कम होंगी तो product skip हो जाएगा!
              </div>
            </div>
          </div>

          {/* ========== UPDATE PRODUCT ========== */}
          <div className="help-card" id="update-product">
            <div className="help-card-header">
              <Icon name="pen-to-square" className="me-2" />
              Product Update कैसे करें?
            </div>
            <div className="help-card-body">
              <div className="step-item">
                <span className="step-number">1</span>
                <div>
                  <strong>Update Product</strong> page पर जाएं (navbar से)
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">2</span>
                <div>
                  Search box में <strong>product name या company name</strong> type करें
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">3</span>
                <div>
                  List में से <strong>product select</strong> करें (click करें)
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">4</span>
                <div>
                  Form में <strong>details edit</strong> करें (जो भी change करना है)
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">5</span>
                <div>
                  <strong>"Update Product"</strong> button click करें
                </div>
              </div>

              <div className="tip-box">
                <Icon name="lightbulb" className="me-2 fs-5" />
                <strong>Tip:</strong> Popular product बनाने के लिए ⭐ checkbox check करें।
              </div>
            </div>
          </div>

          {/* ========== DELETE PRODUCT ========== */}
          <div className="help-card" id="delete-product">
            <div className="help-card-header">
              <Icon name="trash" className="me-2" />
              Product Delete कैसे करें?
            </div>
            <div className="help-card-body">
              <div className="step-item">
                <span className="step-number">1</span>
                <div>
                  <strong>Update Product</strong> page पर जाएं
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">2</span>
                <div>
                  Search करके <strong>product select</strong> करें
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">3</span>
                <div>
                  Red <strong>"Delete"</strong> button click करें
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">4</span>
                <div>
                  Confirmation popup में <strong>"OK"</strong> click करें
                </div>
              </div>

              <div className="warning-box">
                <Icon name="triangle-exclamation" className="me-2 fs-5" />
                <strong>Warning:</strong> Delete होने के बाद product permanently हट जाएगा! यह action undo नहीं हो सकता।
              </div>
            </div>
          </div>

          {/* ========== PDF REPORT ========== */}
          <div className="help-card" id="pdf-report">
            <div className="help-card-header">
              <Icon name="file-pdf" className="me-2" />
              PDF Report कैसे Generate करें?
            </div>
            <div className="help-card-body">
              <div className="step-item">
                <span className="step-number">1</span>
                <div>
                  <strong>Catalogue</strong> page पर जाएं
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">2</span>
                <div>
                  Page पर <strong>PDF icon/button</strong> देखें
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">3</span>
                <div>
                  Click करने पर <strong>PDF download</strong> हो जाएगी
                </div>
              </div>

              <div className="tip-box">
                <Icon name="lightbulb" className="me-2 fs-5" />
                <strong>PDF में शामिल होगा:</strong> Product Name, Company, Content, MRP, Rate - सभी products की list।
              </div>
            </div>
          </div>

          {/* ========== LOGIN / LOGOUT ========== */}
          <div className="help-card" id="login-logout">
            <div className="help-card-header">
              <Icon name="right-from-bracket" className="me-2" />
              Login / Logout
            </div>
            <div className="help-card-body">
              <h6 className="text-primary fw-bold mb-3">🔐 Login करना</h6>
              <div className="step-item">
                <span className="step-number">1</span>
                <div>
                  Login page (<strong>/login</strong>) पर जाएं
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">2</span>
                <div>
                  <strong>Email और Password</strong> enter करें
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">3</span>
                <div>
                  <strong>"Sign In"</strong> button click करें
                </div>
              </div>

              <h6 className="text-primary fw-bold mb-3 mt-4">🚪 Logout करना</h6>
              <div className="step-item">
                <span className="step-number">1</span>
                <div>
                  Navbar में <strong className="text-danger">Logout</strong> button click करें
                </div>
              </div>
              <div className="step-item">
                <span className="step-number">2</span>
                <div>
                  आप automatically <strong>Login page</strong> पर redirect हो जाएंगे
                </div>
              </div>

              <div className="tip-box">
                <Icon name="lightbulb" className="me-2 fs-5" />
                <strong>Note:</strong> Login session browser बंद करने के बाद भी रहती है। Logout manually करना होगा।
              </div>
            </div>
          </div>

          {/* ========== FAQ ========== */}
          <div className="help-card" id="faq">
            <div className="help-card-header">
              <Icon name="circle-question" className="me-2" />
              Frequently Asked Questions (FAQs)
            </div>
            <div className="help-card-body">
              <HelpFaq />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
