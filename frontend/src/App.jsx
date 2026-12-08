import { useEffect, useState } from "react";
import { SignedIn, SignedOut, SignIn, UserButton, useUser } from "@clerk/clerk-react";

import QuizCard from "./QuizCard";
import { useApi } from "./api";

const MIN_CHARS = 100;

export default function App() {
  const { generateSet, fetchHistory, wakeServer } = useApi();
  const { user } = useUser();
  const [tab, setTab] = useState("create");
  const [notes, setNotes] = useState("");
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState("waking");
  const [error, setError] = useState(null);

  // The backend sleeps after 15 minutes idle. Knock on the door as soon
  // as the page opens, so it is awake by the time anyone presses Generate.
  useEffect(() => {
    wakeServer()
      .then(() => setStatus("idle"))
      .catch(() => setStatus("idle"));
  }, []);

  useEffect(() => {
    if (tab !== "history") return;
    fetchHistory()
      .then((data) => setHistory(data.items))
      .catch((err) => setError(err.message));
  }, [tab]);

  async function handleGenerate() {
    setStatus("working");
    setError(null);
    setCurrent(null);

    try {
      const data = await generateSet(notes);
      setCurrent(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setStatus("idle");
    }
  }

  const tooShort = notes.trim().length < MIN_CHARS;

  return (
    <main className="app">
      <header className="masthead">
        <div>
          <h1>Notes to quiz</h1>
          <p>Paste your notes. Get a summary and five questions to test yourself.</p>
        </div>
        <SignedIn>
          <UserButton />
        </SignedIn>
      </header>

      <SignedOut>
        <section className="signin">
          <p className="notice">Sign in to generate and save quizzes.</p>
          <SignIn routing="hash" />
        </section>
      </SignedOut>

      <SignedIn>

      {user && <p className="greeting">Signed in as {user.primaryEmailAddress?.emailAddress}</p>}

      <nav className="tabs">
        <button
          className={tab === "create" ? "tab is-active" : "tab"}
          onClick={() => setTab("create")}
        >
          Create
        </button>
        <button
          className={tab === "history" ? "tab is-active" : "tab"}
          onClick={() => setTab("history")}
        >
          Saved
        </button>
      </nav>

      {status === "waking" && (
        <p className="notice">Waking the server up. This takes up to a minute
        on the free plan.</p>
      )}

      {error && <p className="notice is-error">{error}</p>}

      {tab === "create" && (
        <section>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Paste a page of notes here."
            rows={10}
          />

          <div className="actions">
            <span className="counter">
              {notes.trim().length} characters
              {tooShort && ` — need at least ${MIN_CHARS}`}
            </span>
            <button
              className="primary"
              onClick={handleGenerate}
              disabled={tooShort || status !== "idle"}
            >
              {status === "working" ? "Generating" : "Generate quiz"}
            </button>
          </div>

          {current && <QuizCard set={current} />}
        </section>
      )}

      {tab === "history" && (
        <section>
          {history.length === 0 ? (
            <p className="notice">Nothing saved yet. Generate a quiz first.</p>
          ) : (
            history.map((set) => <QuizCard key={set.id} set={set} />)
          )}
        </section>
      )}

      </SignedIn>
    </main>
  );
}