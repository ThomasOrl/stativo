/** Les fournisseurs donnent soit un drapeau en emoji, soit l'URL d'une image. */
export function CountryFlag({ flag, className = 'h-3 w-4' }: { flag: string | null; className?: string }) {
  if (!flag) return null;
  if (/^(https?:)?\//.test(flag)) {
    return <img src={flag} alt="" className={`inline-block shrink-0 rounded-[2px] object-cover align-[-1px] ${className}`} loading="lazy" />;
  }
  return <span aria-hidden="true">{flag}</span>;
}
