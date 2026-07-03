"use client";

import {
  Activity,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  Flame,
  Gauge,
  HelpCircle,
  Import,
  Layers,
  RefreshCcw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  buildInterviewAnswer,
  buildScenarioAnswer,
  buildStudyNotes,
  parseDefinition,
  topics,
  type Topic,
} from "@/lib/topics";

type Mode = "learn" | "interview" | "scenario" | "mcq" | "admin";
type Confidence = "low" | "medium" | "high";
type ProgressRecord = {
  read: boolean;
  quizScore: number;
  completedMcq: number[];
  confidence: Confidence;
  customNotes: string;
};
type ProgressState = Record<string, ProgressRecord>;

const storageKey = "sre-interview-sprint-progress-v1";
const defaultRecord: ProgressRecord = {
  read: false,
  quizScore: 0,
  completedMcq: [],
  confidence: "low",
  customNotes: "",
};

function createInitialProgress(): ProgressState {
  return Object.fromEntries(
    topics.map((topic) => [topic.id, { ...defaultRecord }]),
  );
}

function mergeProgress(value: ProgressState): ProgressState {
  const initial = createInitialProgress();
  for (const topic of topics) {
    initial[topic.id] = {
      ...initial[topic.id],
      ...(value?.[topic.id] ?? {}),
    };
  }
  return initial;
}

function confidenceScore(confidence: Confidence) {
  return confidence === "high" ? 35 : confidence === "medium" ? 18 : 0;
}

function topicScore(record: ProgressRecord, topic: Topic) {
  const mcqRatio = record.completedMcq.length / topic.mcqs.length;
  return Math.min(
    100,
    Math.round((record.read ? 25 : 0) + mcqRatio * 40 + confidenceScore(record.confidence)),
  );
}

function priorityClass(priority: Topic["priority"]) {
  if (priority === "Must know") return "border-cyan-300/40 bg-cyan-300/10 text-cyan-100";
  if (priority === "Strong plus") return "border-emerald-300/30 bg-emerald-300/10 text-emerald-100";
  return "border-zinc-500 bg-zinc-900 text-zinc-200";
}

export default function Home() {
  const [progress, setProgress] = useState<ProgressState>(() => {
    if (typeof window === "undefined") return createInitialProgress();
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return createInitialProgress();
    try {
      return mergeProgress(JSON.parse(saved));
    } catch {
      return createInitialProgress();
    }
  });
  const [selectedTopicId, setSelectedTopicId] = useState(topics[0].id);
  const [mode, setMode] = useState<Mode>("learn");
  const [query, setQuery] = useState("");
  const [flipped, setFlipped] = useState<number | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [importText, setImportText] = useState("");
  const [notice, setNotice] = useState("");
  const [activeDefinition, setActiveDefinition] = useState(0);
  const [openScenario, setOpenScenario] = useState<number | null>(0);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(progress));
  }, [progress]);

  const selectedTopic = topics.find((topic) => topic.id === selectedTopicId) ?? topics[0];
  const selectedRecord = progress[selectedTopic.id] ?? defaultRecord;

  const filteredTopics = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return topics;
    return topics.filter((topic) =>
      [topic.title, topic.summary, topic.priority].join(" ").toLowerCase().includes(needle),
    );
  }, [query]);

  const overall = useMemo(() => {
    const scores = topics.map((topic) => topicScore(progress[topic.id] ?? defaultRecord, topic));
    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }, [progress]);

  const completedCount = topics.filter((topic) => topicScore(progress[topic.id] ?? defaultRecord, topic) >= 85).length;
  const currentQuestionKey = `${selectedTopic.id}-mcq`;
  const definitions = selectedTopic.fundamentals.map(parseDefinition);
  const activeDefinitionItem = definitions[activeDefinition] ?? definitions[0];
  const studyNotes = buildStudyNotes(selectedTopic);

  function updateTopic(topicId: string, patch: Partial<ProgressRecord>) {
    setProgress((current) => ({
      ...current,
      [topicId]: {
        ...(current[topicId] ?? defaultRecord),
        ...patch,
      },
    }));
  }

  function answerMcq(index: number, answer: number) {
    setSelectedAnswers((current) => ({ ...current, [`${currentQuestionKey}-${index}`]: answer }));
    const isCorrect = selectedTopic.mcqs[index].answer === answer;
    if (!isCorrect) return;
    const completedMcq = Array.from(new Set([...selectedRecord.completedMcq, index]));
    updateTopic(selectedTopic.id, {
      completedMcq,
      quizScore: Math.round((completedMcq.length / selectedTopic.mcqs.length) * 100),
    });
  }

  function resetAll() {
    setProgress(createInitialProgress());
    setSelectedTopicId(topics[0].id);
    setMode("learn");
    setNotice("All progress reset.");
  }

  function resetTopic(topicId: string) {
    updateTopic(topicId, { ...defaultRecord });
    setNotice("Topic progress reset.");
  }

  function exportProgress() {
    const payload = JSON.stringify(progress, null, 2);
    navigator.clipboard?.writeText(payload);
    setImportText(payload);
    setNotice("Progress JSON copied and placed in the import box.");
  }

  function importProgress() {
    try {
      setProgress(mergeProgress(JSON.parse(importText)));
      setNotice("Progress imported.");
    } catch {
      setNotice("Import failed. Paste valid progress JSON.");
    }
  }

  const score = topicScore(selectedRecord, selectedTopic);

  return (
    <main className="min-h-screen bg-[#050607] text-zinc-50">
      <div className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col lg:flex-row">
        <aside className="border-b border-white/10 bg-black/40 px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:w-[340px] lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-300">SRE Interview Sprint</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Reliability Lab</h1>
            </div>
            <button
              aria-label="Open admin"
              onClick={() => setMode("admin")}
              className="grid size-11 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-200 transition hover:-translate-y-0.5 hover:border-cyan-300/70 hover:text-cyan-200"
            >
              <Settings size={20} />
            </button>
          </div>

          <div className="mt-6 rounded-lg border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm text-zinc-400">Overall progress</p>
                <p className="mt-1 text-4xl font-semibold tabular-nums">{overall}%</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-zinc-400">Mastered</p>
                <p className="mt-1 font-mono text-xl text-cyan-200">
                  {completedCount}/{topics.length}
                </p>
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-cyan-300 transition-all duration-500"
                style={{ width: `${overall}%` }}
              />
            </div>
          </div>

          <label className="mt-5 flex h-11 items-center gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-zinc-400 focus-within:border-cyan-300/70">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search topics"
              className="w-full bg-transparent text-zinc-100 outline-none placeholder:text-zinc-500"
            />
          </label>

          <nav className="mt-4 grid gap-2 overflow-y-auto pr-1 lg:max-h-[calc(100vh-285px)]">
            {filteredTopics.map((topic) => {
              const record = progress[topic.id] ?? defaultRecord;
              const topicProgress = topicScore(record, topic);
              const active = topic.id === selectedTopic.id;
              return (
                <button
                  key={topic.id}
                  onClick={() => {
                    setSelectedTopicId(topic.id);
                    setMode("learn");
                    setFlipped(null);
                    setOpenScenario(0);
                    setActiveDefinition(0);
                  }}
                  className={`group rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-cyan-300 bg-cyan-300/10"
                      : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]"
                  } hover:-translate-y-0.5`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-white">{topic.title}</span>
                    {topicProgress >= 85 ? <Check size={16} /> : <ChevronRight size={16} />}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-cyan-300 transition-all" style={{ width: `${topicProgress}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-zinc-500">{topic.priority}</p>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {notice ? (
            <button
              onClick={() => setNotice("")}
              className="mb-4 flex w-full items-center justify-between rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-4 py-3 text-left text-sm text-cyan-100"
            >
              <span>{notice}</span>
              <Check size={16} />
            </button>
          ) : null}

          <header className="flex flex-col justify-between gap-5 border-b border-white/10 pb-5 xl:flex-row xl:items-end">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-md border px-2.5 py-1 text-xs font-medium ${priorityClass(selectedTopic.priority)}`}>
                  {selectedTopic.priority}
                </span>
                <span className="rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-400">
                  {selectedTopic.mcqs.length} MCQs · {selectedTopic.interview.length} interview prompts
                </span>
              </div>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">{selectedTopic.title}</h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-zinc-300">{selectedTopic.summary}</p>
            </div>
            <div className="grid min-w-[260px] gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Topic mastery</span>
                <span className="font-mono text-cyan-200">{score}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-cyan-300 transition-all duration-500" style={{ width: `${score}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <Metric active={selectedRecord.read} label="Read" />
                <Metric active={selectedRecord.quizScore === 100} label="Quiz" />
                <Metric active={selectedRecord.confidence === "high"} label="Confident" />
              </div>
            </div>
          </header>

          <div className="mt-5 flex flex-wrap gap-2">
            <ModeButton icon={<BookOpen size={17} />} label="Learn" active={mode === "learn"} onClick={() => setMode("learn")} />
            <ModeButton icon={<HelpCircle size={17} />} label="Interview" active={mode === "interview"} onClick={() => setMode("interview")} />
            <ModeButton icon={<Activity size={17} />} label="Scenarios" active={mode === "scenario"} onClick={() => setMode("scenario")} />
            <ModeButton icon={<Trophy size={17} />} label="MCQ" active={mode === "mcq"} onClick={() => setMode("mcq")} />
            <ModeButton icon={<Settings size={17} />} label="Admin" active={mode === "admin"} onClick={() => setMode("admin")} />
          </div>

          {mode === "learn" ? (
            <div className="mt-6 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
              <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-3">
                  <Sparkles className="text-cyan-300" size={20} />
                  <h3 className="text-xl font-semibold">Main explanation</h3>
                </div>
                <p className="mt-4 text-lg leading-8 text-zinc-200">{selectedTopic.explanation}</p>
                <button
                  onClick={() => updateTopic(selectedTopic.id, { read: true })}
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-semibold text-black transition hover:-translate-y-0.5 hover:bg-cyan-200"
                >
                  <Check size={17} />
                  Mark explanation read
                </button>
              </section>

              <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-3">
                  <Gauge className="text-cyan-300" size={20} />
                  <h3 className="text-xl font-semibold">Confidence</h3>
                </div>
                <div className="mt-4 grid gap-2">
                  {(["low", "medium", "high"] as Confidence[]).map((confidence) => (
                    <button
                      key={confidence}
                      onClick={() => updateTopic(selectedTopic.id, { confidence })}
                      className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left capitalize transition hover:-translate-y-0.5 ${
                        selectedRecord.confidence === confidence
                          ? "border-cyan-300 bg-cyan-300/10 text-cyan-100"
                          : "border-white/10 bg-black/20 text-zinc-300"
                      }`}
                    >
                      {confidence}
                      {selectedRecord.confidence === confidence ? <Check size={17} /> : null}
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-3 text-cyan-300">
                  <Layers size={20} />
                  <h3 className="text-xl font-semibold text-white">What to know</h3>
                </div>
                <div className="mt-4 grid gap-2">
                  {definitions.map((item, index) => (
                    <button
                      key={item.term}
                      onClick={() => setActiveDefinition(index)}
                      className={`rounded-lg border px-4 py-3 text-left transition hover:-translate-y-0.5 ${
                        activeDefinition === index
                          ? "border-cyan-300 bg-cyan-300/10"
                          : "border-white/10 bg-black/20 hover:border-cyan-300/50"
                      }`}
                    >
                      <span className="block text-sm font-semibold text-white">{item.term}</span>
                      <span className="mt-1 block text-sm leading-6 text-zinc-400">{item.definition}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-3 text-cyan-300">
                  <BookOpen size={20} />
                  <h3 className="text-xl font-semibold text-white">Interactive notes</h3>
                </div>
                <div className="mt-4 rounded-lg border border-cyan-300/30 bg-cyan-300/10 p-4">
                  <p className="text-sm font-semibold text-cyan-100">{activeDefinitionItem.term}</p>
                  <p className="mt-2 text-sm leading-6 text-zinc-200">{activeDefinitionItem.definition}</p>
                </div>
                <ol className="mt-4 grid gap-3">
                  {studyNotes.map((note, index) => (
                    <li key={note} className="flex gap-3 text-sm leading-6 text-zinc-300">
                      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-cyan-300 font-mono text-xs font-semibold text-black">
                        {index + 1}
                      </span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ol>
              </section>
              <ListPanel title="Commands / actions to practice" icon={<Flame size={20} />} items={selectedTopic.commands} mono />
            </div>
          ) : null}

          {mode === "interview" ? (
            <CardGrid>
              {selectedTopic.interview.map((question, index) => (
                <button
                  key={question}
                  onClick={() => setFlipped(flipped === index ? null : index)}
                  className="min-h-[150px] rounded-lg border border-white/10 bg-white/[0.03] p-5 text-left transition hover:-translate-y-1 hover:border-cyan-300/50"
                >
                  <p className="font-mono text-xs text-cyan-300">Question {index + 1}</p>
                  <p className="mt-3 text-lg font-medium leading-7 text-white">{question}</p>
                  {flipped === index ? (
                    <p className="mt-4 whitespace-pre-line text-sm leading-6 text-zinc-300">
                      {buildInterviewAnswer(selectedTopic, question, index)}
                    </p>
                  ) : (
                    <p className="mt-4 text-sm text-zinc-400">Tap to show detailed answer.</p>
                  )}
                </button>
              ))}
            </CardGrid>
          ) : null}

          {mode === "scenario" ? (
            <div className="mt-6 grid gap-4">
              {selectedTopic.scenarios.map((scenario, index) => (
                <article key={scenario} className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                  <div className="flex items-start gap-4">
                    <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-cyan-300 text-sm font-bold text-black">
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{scenario}</h3>
                      <button
                        onClick={() => setOpenScenario(openScenario === index ? null : index)}
                        className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm font-semibold text-zinc-200 transition hover:-translate-y-0.5 hover:border-cyan-300/60"
                      >
                        {openScenario === index ? "Hide detailed response" : "Show detailed response"}
                        <ChevronRight size={16} />
                      </button>
                      {openScenario === index ? (
                        <p className="mt-4 whitespace-pre-line text-sm leading-6 text-zinc-300">
                          {buildScenarioAnswer(selectedTopic, scenario, index)}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          {mode === "mcq" ? (
            <div className="mt-6 grid gap-4">
              {selectedTopic.mcqs.map((mcq, index) => {
                const chosen = selectedAnswers[`${currentQuestionKey}-${index}`];
                const answered = typeof chosen === "number";
                return (
                  <article key={mcq.question} className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                    <p className="font-mono text-xs text-cyan-300">MCQ {index + 1}</p>
                    <h3 className="mt-2 text-lg font-semibold text-white">{mcq.question}</h3>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {mcq.options.map((option, optionIndex) => {
                        const isAnswer = mcq.answer === optionIndex;
                        const isChosen = chosen === optionIndex;
                        return (
                          <button
                            key={option}
                            onClick={() => answerMcq(index, optionIndex)}
                            className={`rounded-lg border px-4 py-3 text-left text-sm transition hover:-translate-y-0.5 ${
                              answered && isAnswer
                                ? "border-emerald-300 bg-emerald-300/10 text-emerald-100"
                                : answered && isChosen
                                  ? "border-red-300 bg-red-300/10 text-red-100"
                                  : "border-white/10 bg-black/20 text-zinc-200 hover:border-cyan-300/50"
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {answered ? <p className="mt-4 text-sm leading-6 text-zinc-300">{mcq.why}</p> : null}
                  </article>
                );
              })}
            </div>
          ) : null}

          {mode === "admin" ? (
            <div className="mt-6 grid gap-5 xl:grid-cols-2">
              <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="text-cyan-300" size={20} />
                  <h3 className="text-xl font-semibold">Admin controls</h3>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <AdminButton icon={<RefreshCcw size={17} />} label="Reset all progress" onClick={resetAll} />
                  <AdminButton icon={<RotateCcw size={17} />} label="Reset this topic" onClick={() => resetTopic(selectedTopic.id)} />
                  <AdminButton icon={<Download size={17} />} label="Export progress" onClick={exportProgress} />
                </div>
              </section>

              <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-3">
                  <Import className="text-cyan-300" size={20} />
                  <h3 className="text-xl font-semibold">Import / export</h3>
                </div>
                <textarea
                  value={importText}
                  onChange={(event) => setImportText(event.target.value)}
                  placeholder="Paste exported progress JSON here"
                  className="mt-4 min-h-[150px] w-full resize-y rounded-lg border border-white/10 bg-black/35 p-3 font-mono text-xs leading-5 text-zinc-200 outline-none focus:border-cyan-300/70"
                />
                <button
                  onClick={importProgress}
                  className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-semibold text-black transition hover:-translate-y-0.5"
                >
                  <Import size={16} />
                  Import progress
                </button>
              </section>

              <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5 xl:col-span-2">
                <div className="flex items-center gap-3">
                  <Save className="text-cyan-300" size={20} />
                  <h3 className="text-xl font-semibold">Local edits for {selectedTopic.title}</h3>
                </div>
                <p className="mt-2 text-sm text-zinc-400">
                  Add your own questions, answers, recruiter notes, or weak spots. This stays in your browser progress export.
                </p>
                <textarea
                  value={selectedRecord.customNotes}
                  onChange={(event) => updateTopic(selectedTopic.id, { customNotes: event.target.value })}
                  placeholder="Example: Explain CrashLoopBackOff with probes, logs --previous, rollout rollback, and image config."
                  className="mt-4 min-h-[180px] w-full resize-y rounded-lg border border-white/10 bg-black/35 p-4 text-sm leading-6 text-zinc-200 outline-none focus:border-cyan-300/70"
                />
              </section>
            </div>
          ) : null}

          <footer className="mt-7 flex flex-col justify-between gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
            <p className="text-sm text-zinc-500">
              Completion rule: read explanation, score all MCQs, then mark confidence high. All topics are always available from the left navigation.
            </p>
          </footer>
        </section>
      </div>
    </main>
  );
}

function Metric({ active, label }: { active: boolean; label: string }) {
  return (
    <div className={`rounded-md border px-2 py-2 ${active ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-100" : "border-white/10 text-zinc-500"}`}>
      {label}
    </div>
  );
}

function ModeButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition hover:-translate-y-0.5 ${
        active ? "border-cyan-300 bg-cyan-300 text-black" : "border-white/10 bg-white/[0.035] text-zinc-300 hover:border-cyan-300/60"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function ListPanel({
  title,
  icon,
  items,
  mono,
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  mono?: boolean;
}) {
  return (
    <section className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center gap-3 text-cyan-300">
        {icon}
        <h3 className="text-xl font-semibold text-white">{title}</h3>
      </div>
      <ul className="mt-4 grid gap-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-zinc-300">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-cyan-300" />
            <span className={mono ? "font-mono text-xs text-zinc-200" : ""}>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function AdminButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/10 bg-black/25 px-4 text-sm font-semibold text-zinc-200 transition hover:-translate-y-0.5 hover:border-cyan-300/60 hover:text-cyan-100"
    >
      {icon}
      {label}
    </button>
  );
}
