import { CookieSettingsButton } from "#/components/common/cookie-consent";

export default function PageFooter() {
  return (
    <footer className="w-full border-t bg-background-secondary print:hidden">
      <div className="container py-3">
        <div className="flex flex-col-reverse gap-3 text-xs text-shamiri-text-grey lg:flex-row lg:items-center lg:justify-between lg:gap-2">
          <p>© {new Date().getFullYear()} Shamiri Institute Inc.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <span>Terms of Use</span>
            <span>Privacy Policy</span>
            <CookieSettingsButton className="text-left transition-colors hover:text-shamiri-black hover:underline" />
          </div>
        </div>
      </div>
    </footer>
  );
}
