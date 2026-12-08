'use client';

import { useState } from 'react';
import { FaCheck, FaFacebookF, FaLink, FaWhatsapp } from 'react-icons/fa6';
import styles from './ShareButtons.module.css';

type ShareButtonsProps = {
  judul: string;
  url: string;
};

export function ShareButtons({ judul, url }: ShareButtonsProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const shareText = encodeURIComponent(`${judul}: ${url}`);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }

    window.setTimeout(() => setCopyStatus('idle'), 2200);
  }

  return (
    <section className={styles.share} aria-label="Bagikan artikel">
      <h2 className={styles.heading}>Bagikan artikel</h2>

      <div className={styles.actions}>
        <a
          href={`https://wa.me/?text=${shareText}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.action} ${styles.whatsapp}`}
        >
          <FaWhatsapp aria-hidden="true" />
          <span>WhatsApp</span>
        </a>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.action} ${styles.facebook}`}
        >
          <FaFacebookF aria-hidden="true" />
          <span>Facebook</span>
        </a>

        <button
          type="button"
          onClick={copyLink}
          className={`${styles.action} ${styles.copy}`}
          data-state={copyStatus}
          aria-live="polite"
        >
          {copyStatus === 'copied' ? <FaCheck aria-hidden="true" /> : <FaLink aria-hidden="true" />}
          <span>
            {copyStatus === 'copied'
              ? 'Tautan tersalin'
              : copyStatus === 'error'
                ? 'Gagal menyalin'
                : 'Salin tautan'}
          </span>
        </button>
      </div>
    </section>
  );
}
