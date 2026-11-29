import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Account } from "./Account";
import { Judge } from "./Judge";
import "./styles.css";

type Problem = {
  slug: string;
  title: string;
  statement: string;
  difficulty: "easy" | "medium" | "hard";
  examples: { input: string; expected_output: string }[];
};

type ProblemState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; problems: Problem[] };

function App() {
  const [state, setState] = useState<ProblemState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProblems() {
      try {
        const response = await fetch("/api/v1/problems/", { signal: controller.signal });
        if (!response.ok) throw new Error("Problems request failed");
        const problems: Problem[] = await response.json();
        setState({ status: "ready", problems });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    }

    void loadProblems();
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <header>So You Think You Can Code?</header>
      <main>
        <Account onUserChange={setUsername} />
        <h1>Problems</h1>
        {state.status === "loading" && <p role="status">Loading problems…</p>}
        {state.status === "error" && (
          <div role="alert">
            <p>Couldn’t load the problems.</p>
            <button onClick={() => {
              setState({ status: "loading" });
              setAttempt((current) => current + 1);
            }}>Try again</button>
          </div>
        )}
        {state.status === "ready" && (state.problems.length ? (
          <ul>
            {state.problems.map((problem) => (
              <li key={problem.slug}>
                <details>
                  <summary>{problem.title}<span>{problem.difficulty}</span></summary>
                  <p className="statement">{problem.statement}</p>
                  {problem.examples.map((example, index) => (
                    <div className="example" key={index}>
                      <strong>Example {index + 1}</strong>
                      <div>Input<pre>{example.input}</pre></div>
                      <div>Output<pre>{example.expected_output}</pre></div>
                    </div>
                  ))}
                  {username ? <Judge key={username} problem={problem.slug} />
                    : <p className="statement">Sign in to run or submit a solution.</p>}
                </details>
              </li>
            ))}
          </ul>
        ) : <p>No problems have been published yet.</p>)}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
