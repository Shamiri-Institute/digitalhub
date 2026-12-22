"use client";

import { useSearchParams } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { Icons } from "#/components/icons";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { toastOnError } from "#/components/ui/use-toast";
import { isCredentialAuthAllowedClient } from "#/lib/auth/client-credential-auth";
import { devLogin } from "#/lib/auth/dev-login";
import { authClient } from "#/lib/auth-client";

/** The proxy's `?next=` deep link, kept only when it stays on this site. */
function pathAfterLogin(next: string | null | undefined) {
  if (!next) return "/?login=1";
  const target = new URL(next, window.location.origin);
  return target.origin === window.location.origin ? target.pathname + target.search : "/?login=1";
}

export function LoginForm() {
  const searchParams = useSearchParams();
  const [clickedGoogle, setClickedGoogle] = useState(false);
  const [isCredentialLogin, setIsCredentialLogin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const showCredentialAuth = isCredentialAuthAllowedClient();

  // A failed sign-in stays on the form, next to what to try, instead of a toast that times out.
  const [formError, setFormError] = useState<string | null>(null);
  const urlError = searchParams?.get("error");
  const signInError =
    formError ??
    (urlError
      ? (searchParams?.get("error_description") ??
        (urlError === "signup_disabled"
          ? "No account exists for this Google email. Sign in with the Google account your Shamiri team registered for you."
          : // The app signs people out with a sentence; the auth provider sends a code like `state_mismatch`.
            /\s/.test(urlError)
            ? urlError
            : "Sign-in did not complete. Try again."))
      : null);

  const handleCredentialSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email || !password) {
      setFormError("Please enter email and password");
      return;
    }
    setFormError(null);
    setIsCredentialLogin(true);
    try {
      const result = await devLogin(email, password);
      if (result.error) {
        setFormError(result.error);
        return;
      }
      window.location.assign(pathAfterLogin(searchParams?.get("next")));
    } finally {
      setIsCredentialLogin(false);
    }
  };

  const isLoading = clickedGoogle || isCredentialLogin;

  return (
    <div className="flex flex-col space-y-4">
      {signInError && (
        <p
          role="alert"
          className="flex gap-2.5 rounded-lg border border-shamiri-red/25 bg-shamiri-red/5 p-3 text-sm text-shamiri-red"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{signInError}</span>
        </p>
      )}
      <Button
        variant="brand"
        disabled={isLoading}
        onClick={() => {
          setClickedGoogle(true);
          setFormError(null);
          authClient.signIn
            .social({
              provider: "google",
              callbackURL: pathAfterLogin(searchParams?.get("next")),
              errorCallbackURL: "/login",
              fetchOptions: { throw: true },
            })
            .catch(() => {
              setClickedGoogle(false);
              setFormError(
                "Could not start Google sign-in. Check your connection, then try again.",
              );
            });
        }}
        className="flex h-11 w-full gap-2.5 text-[0.9375rem]"
        loading={clickedGoogle}
        data-testid="google-login"
      >
        {!clickedGoogle && <Icons.google className="size-4" />}
        Continue with Google
      </Button>

      {showCredentialAuth && (
        <>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 tracking-caps text-muted-foreground">
                Or continue with email
              </span>
            </div>
          </div>

          <form onSubmit={toastOnError(handleCredentialSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                data-testid="email-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                data-testid="password-input"
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              className="h-10 w-full"
              disabled={isLoading}
              data-testid="credentials-login"
            >
              {isCredentialLogin ? "Signing in..." : "Sign in with Email"}
            </Button>
          </form>

          <div className="rounded-lg bg-shamiri-light-orange/10 p-3 text-center">
            <p className="text-xs text-shamiri-dark-orange">
              Development mode - Email login is only available in non-production environments
            </p>
          </div>
        </>
      )}
    </div>
  );
}
