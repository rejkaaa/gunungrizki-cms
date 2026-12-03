"use client";

import { useState } from "react";
import { ArrowUpRight, Clock3, MapPin, Navigation } from "lucide-react";
import TopographicLines from "../../../illustrations/TopographicLines";
import type { OfficeLocationData } from "./office-locations";
import styles from "./OfficeLocator.module.css";

function mapQuery(office: OfficeLocationData) {
  if (office.latitude !== null && office.longitude !== null) {
    return `${office.latitude},${office.longitude}`;
  }
  return office.address;
}

function mapsEmbedUrl(office: OfficeLocationData) {
  return `https://www.google.com/maps?q=${encodeURIComponent(mapQuery(office))}&output=embed`;
}

function directionsUrl(office: OfficeLocationData) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery(office))}`;
}

function whatsappUrl(number: string, officeName: string) {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 20) return "";
  const message = `Halo, saya ingin bertanya mengenai ${officeName} BPR Gunung Rizki.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function OfficeLocator({
  title,
  description,
  locations,
  preview = false,
  editorPreview = false,
}: {
  title: string;
  description: string;
  locations: OfficeLocationData[];
  preview?: boolean;
  editorPreview?: boolean;
}) {
  const [activeId, setActiveId] = useState("");
  const activeOffice = locations.find((office) => office.id === activeId) ?? locations[0];

  if (!activeOffice) {
    return editorPreview ? (
      <div className={`${styles.empty} ${styles.editorEmpty}`}>
        Tambahkan nama dan alamat kantor melalui panel pengaturan.
      </div>
    ) : null;
  }

  const whatsapp = whatsappUrl(activeOffice.whatsapp, activeOffice.name);
  const mapLink = directionsUrl(activeOffice);

  return (
    <section
      className={`${styles.officeNetwork} ${editorPreview ? styles.editorPreview : ""}`}
      data-ui="office-locator"
      aria-label={title || "Jaringan kantor"}
    >
      <header className={styles.introduction}>
        <h2>{title || "Jaringan Kantor"}</h2>
        {description && <p>{description}</p>}
      </header>

      <div className={styles.locator}>
        <nav className={styles.locationList} aria-label="Lokasi kantor">
          <h3>Lokasi kantor</h3>
          <p className={styles.locationHint}>Pilih kantor untuk melihat peta dan informasi layanan.</p>
          <div className={styles.locationOptions}>
            {locations.map((office) => {
              const selected = office.id === activeOffice.id;
              return (
                <button
                  type="button"
                  key={office.id}
                  className={`${styles.locationOption} ${selected ? styles.locationSelected : ""}`}
                  aria-pressed={selected}
                  disabled={editorPreview}
                  onClick={() => setActiveId(office.id)}
                >
                  <span className={styles.locationName}>
                    <MapPin size={17} aria-hidden="true" />
                    {office.name}
                  </span>
                  <span className={styles.locationAddress}>{office.address}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className={styles.mapColumn}>
          <iframe
            className={styles.mapFrame}
            src={mapsEmbedUrl(activeOffice)}
            title={`Peta lokasi ${activeOffice.name}`}
            loading={editorPreview ? "eager" : "lazy"}
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />

          <div className={styles.officeDetails} aria-live="polite">
            <TopographicLines
              className={styles.officeContour}
              seed={activeOffice.id}
              variant="field"
            />
            <div className={styles.officeCopy}>
              <h3>{activeOffice.name}</h3>
              <address>{activeOffice.address}</address>
              {activeOffice.hours && (
                <p className={styles.officeHours}>
                  <Clock3 size={16} aria-hidden="true" />
                  <span>{activeOffice.hours}</span>
                </p>
              )}
            </div>
            <div className={styles.officeActions}>
              {preview ? (
                <span className={`${styles.officeAction} ${styles.officeActionPrimary}`}>
                  <Navigation size={16} aria-hidden="true" />
                  Petunjuk arah
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              ) : (
                <a
                  className={`${styles.officeAction} ${styles.officeActionPrimary}`}
                  href={mapLink}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Petunjuk arah ke ${activeOffice.name}`}
                >
                  <Navigation size={16} aria-hidden="true" />
                  Petunjuk arah
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )}
              {whatsapp && (preview ? (
                <span className={`${styles.officeAction} ${styles.officeActionSecondary}`}>
                  Hubungi via WhatsApp
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              ) : (
                <a
                  className={`${styles.officeAction} ${styles.officeActionSecondary}`}
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Hubungi ${activeOffice.name} via WhatsApp`}
                >
                  Hubungi via WhatsApp
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
