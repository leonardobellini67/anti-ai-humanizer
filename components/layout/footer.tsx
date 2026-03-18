export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full py-8 px-4 text-center text-sm text-[var(--vv-text-secondary)]">
      <div className="flex flex-col items-center gap-1">
        <span className="font-semibold text-[var(--vv-text-primary)]">VeraVoce</span>
        <div className="flex items-center gap-1">
          <span>Un progetto di</span>
          <a
            href="https://linkedinforibusiness.it"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-[var(--vv-brand)] transition-colors"
          >
            LinkedInForBusiness.it
          </a>
        </div>
        <span>&copy; {year} VeraVoce. Tutti i diritti riservati.</span>
      </div>
    </footer>
  );
}
