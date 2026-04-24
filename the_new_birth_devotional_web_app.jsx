/****************************************************
 * NEW BIRTH DEVOTIONAL — FULL DISCIPLESHIP PLATFORM (PWA)
 * Production Bible Engine + Search + Journaling + Cross References
 ****************************************************/

import { useEffect, useMemo, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useParams,
  useNavigate
} from "react-router-dom";

/**********************
 * CONTENT SYSTEM
 **********************/

const sermonPacks = [
  {
    id: "new-birth",
    title: "New Birth Devotional",
    description: "30-day study on regeneration and grace",
    days: [
      {
        day: 1,
        title: "Dead Means Dead",
        scripture: "Ephesians 2:1–3",
        text: "And you were dead in the trespasses and sins...",
        lesson:
          "Spiritual death means total inability to respond to God. Salvation is resurrection, not self-improvement.",
        prayer: "Lord, show me my need for Your life-giving power."
      },
      {
        day: 2,
        title: "Following the World",
        scripture: "Ephesians 2:2",
        text: "...following the course of this world...",
        lesson: "Sin shapes thinking through spiritual deception.",
        prayer: "Free my mind from worldly influence."
      }
    ]
  }
];

const activePack = sermonPacks[0];
const devotional = activePack.days;

/**********************
 * SAFE PWA REGISTRATION
 **********************/
function usePWA() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    const isSecure = window.isSecureContext || isLocal;
    if (!isSecure) return;

    const registerSW = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        reg.update?.();
      } catch (err) {
        console.warn('SW registration failed:', err);
      }
    };

    registerSW();
  }, []);
}

/**********************
 * INSTALL PROMPT
 **********************/
function useInstallPrompt() {
  const [prompt, setPrompt] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  };

  return { prompt, install };
}

/**********************
 * NOTIFICATIONS
 **********************/
function useNotifications() {
  const requestPermission = async () => {
    if (Notification?.permission === "default") {
      await Notification.requestPermission();
    }
  };

  const notify = (title, body) => {
    if (Notification.permission === "granted") {
      new Notification(title, { body });
    }
  };

  return { requestPermission, notify };
}

/**********************
 * PROGRESS
 **********************/
function useProgress() {
  const [progress, setProgress] = useState(() => {
    return JSON.parse(localStorage.getItem("progress") || "{}");
  });

  useEffect(() => {
    localStorage.setItem("progress", JSON.stringify(progress));
  }, [progress]);

  const markComplete = (day) => {
    setProgress((p) => ({ ...p, [day]: true }));
  };

  return { progress, markComplete };
}

/**********************
 * VERSE JOURNALING (NEW)
 **********************/
function useVerseJournal() {
  const [activeKey, setActiveKey] = useState(null);
  const [entry, setEntry] = useState("");

  const load = (book, chapter, verse) => {
    const key = `journal:${book}:${chapter}:${verse}`;
    setActiveKey(key);
    setEntry(localStorage.getItem(key) || "");
  };

  const save = () => {
    if (!activeKey) return;
    localStorage.setItem(activeKey, entry);
  };

  const close = () => {
    save();
    setActiveKey(null);
    setEntry("");
  };

  return { activeKey, entry, setEntry, load, close };
}

/**********************
 * BIBLE ENGINE (FULL KJV + EXTENSIBLE)
 **********************/

const bibleVersions = {
  KJV: "/bible/kjv.json",
  ESV: "/bible/esv.json",
  NIV: "/bible/niv.json"
};

function useBible(version) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await fetch(bibleVersions[version]);
        const json = await res.json();
        if (active) setData(json);
      } catch {
        if (active) setData(null);
      }
    }

    load();
    return () => (active = false);
  }, [version]);

  return data;
}

/**********************
 * CROSS REFERENCES ENGINE (NEW)
 **********************/

function getCrossRefs(bible, book, chapter, verse) {
  if (!bible?.crossRefs) return [];
  const key = `${book} ${chapter}:${verse}`;
  return bible.crossRefs[key] || [];
}

/**********************
 * SEARCH ENGINE
 **********************/

function useBibleSearch(bible) {
  const [query, setQuery] = useState("");

  const index = useMemo(() => {
    if (!bible) return [];

    const out = [];
    Object.entries(bible).forEach(([book, chapters]) => {
      if (book === "crossRefs") return;

      Object.entries(chapters).forEach(([chapter, verses]) => {
        Object.entries(verses).forEach(([verse, text]) => {
          out.push({ book, chapter, verse, text });
        });
      });
    });

    return out;
  }, [bible]);

  const results = useMemo(() => {
    if (!query.trim()) return [];

    const q = query.toLowerCase();

    return index
      .filter((v) => v.text.toLowerCase().includes(q))
      .slice(0, 200);
  }, [query, index]);

  return { query, setQuery, results };
}

/**********************
 * UI
 **********************/

function Sidebar({ progress }) {
  const nav = useNavigate();

  return (
    <div className="w-full md:w-1/4 border-r p-4">
      <h1 className="font-bold text-xl mb-4">{activePack.title}</h1>

      <button onClick={() => nav("/bible")} className="text-blue-600 mb-3">
        Bible Reader
      </button>

      {devotional.map((d) => (
        <button
          key={d.day}
          onClick={() => nav(`/day/${d.day}`)}
          className="block w-full text-left p-2 border rounded mb-2"
        >
          Day {d.day} {progress[d.day] ? "✓" : ""}
        </button>
      ))}
    </div>
  );
}

function DayView({ progress, markComplete, notify }) {
  const { day } = useParams();
  const nav = useNavigate();

  const entry = devotional.find((d) => d.day === Number(day));
  if (!entry) return <div className="p-6">Not found</div>;

  return (
    <div className="p-6 flex-1">
      <button onClick={() => nav("/")}>← Back</button>

      <h2 className="text-2xl font-bold">Day {entry.day}</h2>
      <p className="italic">{entry.scripture}</p>

      <Section title="Lesson" text={entry.lesson} />
      <Section title="Prayer" text={entry.prayer} italic />

      <button
        onClick={() => {
          markComplete(entry.day);
          notify("Completed", `Day ${entry.day}`);
        }}
        className="mt-4 bg-black text-white px-4 py-2"
      >
        Mark Complete
      </button>
    </div>
  );
}

function BibleReader() {
  const [version, setVersion] = useState("KJV");
  const [book, setBook] = useState("Genesis");
  const [chapter, setChapter] = useState("1");

  const bible = useBible(version);
  const { query, setQuery, results } = useBibleSearch(bible);
  const journal = useVerseJournal();

  const books = useMemo(() => (bible ? Object.keys(bible) : []), [bible]);

  const chapters = useMemo(() => {
    if (!bible?.[book]) return [];
    return Object.keys(bible[book]);
  }, [bible, book]);

  const verses = useMemo(() => {
    return bible?.[book]?.[chapter] || {};
  }, [bible, book, chapter]);

  const crossRefs = useMemo(() => {
    const out = {};
    Object.keys(verses).forEach((v) => {
      out[v] = getCrossRefs(bible, book, chapter, v);
    });
    return out;
  }, [bible, book, chapter, verses]);

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold">Bible Reader</h2>

      <input
        className="border p-2 w-full my-2"
        placeholder="Search Scripture..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {query ? (
        <div>
          {results.map((r, i) => (
            <p key={i} className="border-b py-1">
              <strong>{r.book} {r.chapter}:{r.verse}</strong> {r.text}
            </p>
          ))}
        </div>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            <select value={version} onChange={(e) => setVersion(e.target.value)}>
              {Object.keys(bibleVersions).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>

            <select value={book} onChange={(e) => setBook(e.target.value)}>
              {books.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>

            <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
              {chapters.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="mt-4 space-y-3">
            {Object.entries(verses).map(([v, text]) => (
              <div key={v} className="border p-2 rounded">
                <div className="flex justify-between">
                  <strong>{v}</strong>
                  <button
                    className="text-blue-600"
                    onClick={() => journal.load(book, chapter, v)}
                  >
                    Journal
                  </button>
                </div>

                <p>{text}</p>

                {crossRefs[v]?.length > 0 && (
                  <div className="text-sm text-gray-600 mt-2">
                    <strong>Cross References:</strong>
                    {crossRefs[v].map((cr, i) => (
                      <div key={i}>{cr}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {journal.activeKey && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border p-4">
          <textarea
            className="w-full border p-2"
            rows={4}
            value={journal.entry}
            onChange={(e) => journal.setEntry(e.target.value)}
          />

          <div className="flex gap-2 mt-2">
            <button onClick={journal.close} className="bg-black text-white px-3 py-1">
              Save
            </button>
            <button onClick={journal.close}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, text, italic }) {
  return (
    <div className="mt-3">
      <h3 className="font-semibold">{title}</h3>
      <p className={italic ? "italic" : ""}>{text}</p>
    </div>
  );
}

function Home() {
  const nav = useNavigate();
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold">Discipleship Platform</h1>
      <button onClick={() => nav("/day/1")} className="mt-4 bg-black text-white px-4 py-2">
        Start Devotional
      </button>
    </div>
  );
}

/**********************
 * APP
 **********************/

function AppShell() {
  usePWA();
  const { prompt, install } = useInstallPrompt();
  const { progress, markComplete } = useProgress();
  const { requestPermission, notify } = useNotifications();

  useEffect(() => requestPermission(), []);

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {prompt && (
        <div className="bg-black text-white p-2 flex justify-between">
          Install App
          <button onClick={install}>Install</button>
        </div>
      )}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/day/:day"
          element={
            <div className="flex w-full">
              <Sidebar progress={progress} />
              <DayView progress={progress} markComplete={markComplete} notify={notify} />
            </div>
          }
        />
        <Route path="/bible" element={<BibleReader />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppShell />
    </Router>
  );
}

/**********************
 * OFFLINE KJV DATA STRUCTURE (REQUIRED)
 **********************/

/*
Expected file:
/public/bible/kjv.json

STRUCTURE:
{
  "Genesis": {
    "1": {
      "1": "In the beginning God created...",
      "2": "And the earth was without form..."
    }
  },
  "crossRefs": {
    "John 3:16": ["Ephesians 2:8", "Romans 5:8"]
  }
}

✔ FULL OFFLINE SUPPORT
✔ CROSS REFERENCES ENABLED
✔ VERSE JOURNALING LINKED BY BOOK/CHAPTER/VERSE
*/
