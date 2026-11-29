"use client";
// The help page FAQ (Bootstrap accordion, one open at a time, the first open), without Bootstrap JS.
import { useState } from "react";

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "Q: Product add करते समय error आ रही है?",
    a: (
      <>
        <strong>A:</strong> Check करें कि:
        <ul>
          <li>कम से कम 9 lines हैं (Image URL optional)</li>
          <li>MRP और Rate या तो numbers में हों, या &quot;-&quot; लिखें (optional fields)</li>
          <li>आप logged in हैं</li>
          <li>Submit के बाद Results Modal देखें — वहाँ exact error reason दिखेगा</li>
        </ul>
      </>
    ),
  },
  {
    q: "Q: Product update नहीं हो रहा?",
    a: (
      <>
        <strong>A:</strong> पहले search करके product select करें, फिर form fill करके Update button दबाएं। अगर तब भी error आए तो page refresh करें।
      </>
    ),
  },
  {
    q: "Q: Multiple products एक साथ कैसे add करें?",
    a: (
      <>
        <strong>A:</strong> Products को <strong>empty line</strong> से separate करें। Example ऊपर Add Product section में देखें।
      </>
    ),
  },
  {
    q: "Q: Image URL कहाँ से लाएं?",
    a: (
      <>
        <strong>A:</strong> किसी भी image hosting service (जैसे Imgur, Google Drive public link) से image URL copy करें। URL &quot;https://&quot; से शुरू होना चाहिए।
      </>
    ),
  },
];

export function HelpFaq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="accordion" id="faqAccordion">
      {FAQ.map((item, i) => (
        <div className="accordion-item" key={i}>
          <h2 className="accordion-header">
            <button
              className={`accordion-button${open === i ? "" : " collapsed"}`}
              type="button"
              aria-expanded={open === i}
              aria-controls={`faq${i + 1}`}
              onClick={() => setOpen(open === i ? null : i)}
            >
              {item.q}
            </button>
          </h2>
          <div id={`faq${i + 1}`} className={`accordion-collapse collapse${open === i ? " show" : ""}`}>
            <div className="accordion-body">{item.a}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
