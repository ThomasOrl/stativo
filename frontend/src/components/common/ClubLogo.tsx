import clsx from 'clsx';
import { useState } from 'react';

interface Props {
  src: string | null;
  name: string;
  className?: string;
}

/** Team or competition logo with an initials fallback when the image is missing or broken. */
export function ClubLogo({ src, name, className = 'size-8' }: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    const initials = name
      .replace(/^(FC|CF|CD|UD|SD|AC|AS|SS|SC|RC|Real|Club)\s+/i, '')
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 3)
      .toUpperCase();
    return (
      <span
        className={clsx('inline-grid shrink-0 place-items-center rounded-full border border-line bg-card-hi font-semibold text-muted', className)}
        role="img"
        aria-label={name}
      >
        <span className="text-[0.62em]">{initials}</span>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      className={clsx('logo shrink-0 object-contain', className)}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
