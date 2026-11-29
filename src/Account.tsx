import { useEffect, useState, type FormEvent } from "react";

type Session = { user: { username: string } | null; csrf_token: string };
type Mode = "login" | "register";
const accountApi = "/api/v1/accounts";

export function Account({ onUserChange }: { onUserChange: (username: string | null) => void }) {
  const [session, setSession] = useState<Session>();
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onUserChange(session?.user?.username ?? null);
  }, [session, onUserChange]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${accountApi}/session/`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(setSession)
      .catch(() => {
        if (!controller.signal.aborted) setError("Couldn’t load your session.");
      });
    return () => controller.abort();
  }, []);

  async function update(action: Mode | "logout", fields?: FormData) {
    setBusy(true);
    setError("");
    try {
      const current = await fetch(`${accountApi}/session/`);
      if (!current.ok) throw new Error();
      const { csrf_token }: Session = await current.json();

      const response = await fetch(`${accountApi}/${action}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrf_token },
        body: JSON.stringify(fields ? Object.fromEntries(fields) : {}),
      });
      if (response.status === 400) {
        const data: { errors?: Record<string, string[]>; error?: string } = await response.json();
        setError(data.errors ? Object.values(data.errors).flat().join(" ") : data.error ?? "Check your details.");
      } else if (response.ok) {
        setSession(await response.json());
      } else {
        throw new Error();
      }
    } catch {
      setError("Couldn’t update your session. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void update(mode, new FormData(event.currentTarget));
  }

  const registering = mode === "register";
  return (
    <section className="account" aria-label="Account">
      {session?.user ? (
        <>
          <span>Signed in as <strong>{session.user.username}</strong></span>
          <button disabled={busy} onClick={() => void update("logout")}>Sign out</button>
        </>
      ) : (
        <form key={mode} onSubmit={submit}>
          <label>Username<input name="username" autoComplete="username" maxLength={150} required /></label>
          <label>Password<input name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} required /></label>
          {registering && (
            <label>Confirm password<input name="password_confirmation" type="password" autoComplete="new-password" required /></label>
          )}
          <button disabled={busy} type="submit">{registering ? "Create account" : "Sign in"}</button>
          <button disabled={busy} type="button" onClick={() => {
            setMode(registering ? "login" : "register");
            setError("");
          }}>{registering ? "Back to sign in" : "Register"}</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
