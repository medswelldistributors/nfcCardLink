// "/" — the NFC/QR profile card. A 1:1 port of legacy/index.html.
import Image from "next/image";
import { AddContactButton } from "@/components/home/AddContactButton";
import { HomeFooter } from "@/components/layout/SiteFooter";
import { Icon } from "@/components/ui/Icon";
import { JsonLd } from "@/components/ui/JsonLd";
import { pageMeta, storeJsonLd, websiteJsonLd } from "@/lib/seo";
import { BUSINESS } from "@/lib/site";
import "@/styles/home.css";

export const metadata = pageMeta({
  title: "MedsWell Distributors – Medical Supplies, Surkhai (Navsari)",
  absolute: true,
  // The brief's 4.2 text is 171 characters; 9.3 allows 160, so "our catalogue of" was dropped.
  description: "MedsWell Distributors, Surkhai, Chikhli, Navsari (Gujarat). Browse tablets, capsules, syrups, injections and more, and order on WhatsApp: +91 99046 85222.",
  path: "/",
  imageAlt: "MedsWell Distributors",
});

export default function Home() {
  return (
    <div className="page-home">
      <div className="profile-page">
        <header className="profile-header">
          <Image src={BUSINESS.bannerImage} alt="Pharmacy Banner" className="header-image" width={800} height={250} sizes="(max-width: 800px) 100vw, 800px" preload fetchPriority="high" />
        </header>
        <Image src={BUSINESS.profilePhoto} alt="Owner Profile Photo" className="profile-photo" width={160} height={160} preload />
        <main className="profile-content">
          <h1 className="profile-name">MedsWell</h1>
          <p className="profile-title">Aniket Parmar (Owner)</p>

          <section className="info-section">
            <Icon name="location-dot" className="icon" fw />
            <span>{BUSINESS.addressLine}</span>
          </section>
          <section className="action-buttons">
            <AddContactButton />
            <a href={`https://wa.me/${BUSINESS.whatsappNumber}`} className="btn-custom btn-secondary" target="_blank">
              {" "}
              <Icon name="whatsapp" /> WhatsApp{" "}
            </a>
            <a href={`mailto:${BUSINESS.email}`} className="btn-custom btn-outline">
              {" "}
              <Icon name="envelope" /> Email{" "}
            </a>
            <a href="/catlogue" className="btn-custom btn-outline" target="_blank" rel="noopener noreferrer">
              {" "}
              <Icon name="book-open" /> Catalogue{" "}
            </a>
          </section>
        </main>
        <footer className="profile-footer">Your Trusted Health Partner</footer>
      </div>
      <HomeFooter />
      <JsonLd data={storeJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
    </div>
  );
}
