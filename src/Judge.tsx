import { useEffect, useState, type FormEvent } from "react";

type Mode = "run" | "submit";
const languages = { python: "Python", cpp: "C++", javascript: "JavaScript (Node.js)" };
type Language = keyof typeof languages;
type Job = { id: string; status: string; verdict: string; stdout: string; stderr: string };
const jobsApi = "/api/v1/submissions/";

export function Judge({ problem }: { problem: string }) {
  const [language, setLanguage] = useState<Language>("python");
  const [drafts, setDrafts] = useState<Record<Language, string>>({ python: "", cpp: "", javascript: "" });
  const [input, setInput] = useState("");
  const [job, setJob] = useState<Job>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const pending = job?.status === "queued" || job?.status === "running";

  useEffect(() => {
    if (!job || !pending || error) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`${jobsApi}${job.id}/`, { signal: controller.signal });
        if (!response.ok) throw new Error();
        const result: Job = await response.json();
        if (!controller.signal.aborted) setJob(result);
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t check the result.");
      }
    }, 1000);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [job, pending, error]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const mode: Mode = button?.value === "run" ? "run" : "submit";
    setSending(true);
    setError("");
    try {
      const session = await fetch("/api/v1/accounts/session/");
      if (!session.ok) throw new Error("Couldn’t check your session.");
      const { csrf_token } = await session.json();
      const response = await fetch(jobsApi, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrf_token },
        body: JSON.stringify({
          problem, mode, language, source: drafts[language],
          custom_input: mode === "run" ? input : "",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Check your code and input, then try again.");
      setJob(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn’t send your code.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="judge" aria-label="Code editor">
      <form onSubmit={send}>
        <label>Language
          <select value={language} disabled={sending || pending} onChange={(event) => {
            setLanguage(event.target.value as Language);
            setJob(undefined);
            setError("");
          }}>
            {Object.entries(languages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Source code
          <textarea value={drafts[language]} onChange={(event) => {
            const value = event.target.value;
            setDrafts((current) => ({ ...current, [language]: value }));
          }} rows={8}
            spellCheck={false} autoCapitalize="off" maxLength={16000} required />
        </label>
        <label>Custom input (for Run)
          <textarea value={input} onChange={(event) => setInput(event.target.value)} rows={3}
            spellCheck={false} maxLength={16000} />
        </label>
        <button type="submit" value="run" disabled={sending || pending}>Run</button>{" "}
        <button type="submit" value="submit" disabled={sending || pending}>Submit</button>
      </form>
      {error && <p role="alert">{error} {pending && <button onClick={() => setError("")}>Retry</button>}</p>}
      {job && (
        <>
          <p role="status"><strong>{job.verdict}</strong></p>
          {job.stdout && <div>Output<pre>{job.stdout}</pre></div>}
          {job.stderr && <div>Diagnostics<pre>{job.stderr}</pre></div>}
        </>
      )}
    </section>
  );
}
