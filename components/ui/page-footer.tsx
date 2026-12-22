import { BugReportButton } from "#/components/common/bug-report-button";
import { CookieSettingsButton } from "#/components/common/cookie-consent";

export default function PageFooter() {
  return (
    <footer className="mt-auto w-full border-t bg-background-secondary print:hidden">
      <div className="container py-3.5">
        <div className="flex flex-col-reverse gap-2 text-xs text-shamiri-text-grey sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Shamiri Institute Inc.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <BugReportButton className="relative touch-target inline-flex items-center text-left transition-colors hover:text-shamiri-black hover:underline" />
            <a
              href="mailto:tech-support@shamiri.institute?subject=Help%20with%20Shamiri%20Hub"
              className="relative touch-target inline-flex items-center transition-colors hover:text-shamiri-black hover:underline"
            >
              Support
            </a>
            <CookieSettingsButton className="relative touch-target inline-flex items-center text-left transition-colors hover:text-shamiri-black hover:underline" />
          </div>
        </div>
      </div>
    </footer>
  );
}
