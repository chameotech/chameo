import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  Activity,
  Box,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Download,
  FlaskConical,
  History,
  Layers,
  Menu,
  Plus,
  Radio,
  RotateCcw,
  Settings2,
  Square,
  Users,
  X,
  Play,
  Check,
  AlertTriangle,
} from "lucide-react";
import {
  initialScenario,
  type Scenario,
  type Agent,
  type Run,
  type Turn,
  type StreamEvent,
} from "./types";
import "./style.css";
import { Landing } from "./Landing";
type Page = "workspace" | "agents" | "results" | "history";
type Health = {
  liveConfigured: boolean;
  storageConfigured: boolean;
  model: string | null;
};
const defaults = () => structuredClone(initialScenario);
const loadRuns = (): Run[] => {
  try {
    return JSON.parse(localStorage.getItem("chameo-runs-v1") || "[]");
  } catch {
    return [];
  }
};
const labels = {
  budget: "Available resources",
  competition: "Competitive pressure",
  demand: "Market demand",
} as const;
const initials = (s: string) =>
  s
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
function App() {
  const [scenario, setScenario] = useState<Scenario>(defaults),
    [page, setPage] = useState<Page>("workspace"),
    [runs, setRuns] = useState<Run[]>(loadRuns),
    [current, setCurrent] = useState<Run | null>(null),
    [turns, setTurns] = useState<Turn[]>([]),
    [running, setRunning] = useState(false),
    [error, setError] = useState(""),
    [health, setHealth] = useState<Health | null>(null),
    [code, setCode] = useState(""),
    [saved, setSaved] = useState(""),
    [compare, setCompare] = useState(""),
    [mobile, setMobile] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth(null));
    fetch("/api/history")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.runs?.length)
          setRuns(
            (old) =>
              Array.from(
                new Map(
                  [...d.runs, ...old].map((r: Run) => [r.id, r]),
                ).values(),
              ).slice(0, 25) as Run[],
          );
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("chameo-runs-v1", JSON.stringify(runs.slice(0, 25)));
    } catch {
      /* storage quota */
    }
  }, [runs]);
  const update = (x: Partial<Scenario>) => setScenario((s) => ({ ...s, ...x }));
  const agentUpdate = (id: string, x: Partial<Agent>) =>
    update({
      agents: scenario.agents.map((a) => (a.id === id ? { ...a, ...x } : a)),
    });
  const go = (p: Page) => {
    setPage(p);
    setMobile(false);
  };
  const total = scenario.rounds * scenario.agents.length;
  const start = async () => {
    if (running) return;
    setRunning(true);
    setError("");
    setSaved("");
    setTurns([]);
    setCurrent(null);
    go("workspace");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(scenario.mode === "live" ? { "X-Chameo-Access": code } : {}),
        },
        body: JSON.stringify(scenario),
        signal: controller.signal,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Simulation failed.");
      }
      const reader = res.body?.getReader();
      if (!reader) throw new Error("No event stream received.");
      const decoder = new TextDecoder();
      let buffer = "",
        complete = false;
      const event = (line: string) => {
        if (!line.trim()) return;
        const e: StreamEvent = JSON.parse(line);
        if (e.type === "turn") setTurns((t) => [...t, e.turn]);
        if (e.type === "error") throw new Error(e.message);
        if (e.type === "complete") {
          complete = true;
          setCurrent(e.run);
          setRuns((r) =>
            [e.run, ...r.filter((x) => x.id !== e.run.id)].slice(0, 25),
          );
          setSaved(
            e.persisted
              ? "Saved to Supabase and this browser"
              : "Saved to this browser",
          );
          setPage("results");
        }
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          if (buffer.trim()) event(buffer);
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        lines.forEach(event);
      }
      if (!complete) throw new Error("The run ended before completion.");
    } catch (e) {
      setError(
        controller.signal.aborted
          ? "Simulation stopped."
          : e instanceof Error
            ? e.message
            : "Simulation failed.",
      );
    } finally {
      controller.abort();
      abort.current = null;
      setRunning(false);
    }
  };
  const openRun = (r: Run) => {
    setCurrent(r);
    setScenario(structuredClone(r.scenario));
    setTurns(r.turns);
    setSaved("Retrieved from history");
    setCompare("");
    go("results");
  };
  const reset = () => {
    setScenario(defaults());
    setTurns([]);
    setCurrent(null);
    setError("");
    go("workspace");
  };
  const exportRun = () => {
    if (!current) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(current, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "chameo-" + current.id.slice(0, 8) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const previous = runs.find((r) => r.id === compare);
  const nav = [
    { id: "workspace", label: "Scenario builder", icon: Layers },
    { id: "agents", label: "Agent environment", icon: Users },
    { id: "results", label: "Outcome analysis", icon: ChartNoAxesCombined },
    { id: "history", label: "Run history", icon: History },
  ] as const;
  return (
    <div className="shell">
      <aside className={"sidebar " + (mobile ? "open" : "")}>
        <div className="brand">
          <img src="/logo.png" alt="Chameo" />
          <span>
            chameo<span className="brand-dot">.</span>
          </span>
        </div>
        <div className="workspace-label">SIMULATION WORKSPACE</div>
        <button className="new" onClick={reset} disabled={running}>
          <Plus size={17} /> New scenario
        </button>
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              disabled={running && n.id !== "workspace"}
              onClick={() => go(n.id)}
              className={page === n.id ? "active" : ""}
            >
              <n.icon size={18} />
              {n.label}
              {page === n.id && <ChevronRight size={14} className="nav-end" />}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="connection">
            <span className={"dot " + (health ? "online" : "")}></span>
            <div>
              <strong>{health ? "Engine online" : "Engine offline"}</strong>
              <small>
                {health?.liveConfigured
                  ? "Live AI configured"
                  : "Demo environment"}
              </small>
            </div>
          </div>
          <a
            href="https://github.com/chameotech/chameo"
            target="_blank"
            rel="noreferrer"
          >
            Source repository <ArrowUpRight size={13} />
          </a>
          <div className="side-footer">CHAMEO / v0.1</div>
        </div>
      </aside>
      <main>
        <header>
          <div className="crumb">
            <button
              className="mobile-toggle"
              onClick={() => setMobile(!mobile)}
              aria-label="Menu"
            >
              <Menu size={20} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{nav.find((n) => n.id === page)?.label}</strong>
          </div>
          <span className="header-status">
            <span className="dot online" />{" "}
            {scenario.mode === "demo" ? "DEMO MODE" : "LIVE MODE"}
          </span>
        </header>
        <div className="content">
          {page === "workspace" && (
            <>
              <section className="hero">
                <div className="hero-copy">
                  <div className="eyebrow">
                    <FlaskConical size={15} /> CHAMEO SIMULATION LAB
                  </div>
                  <h1>
                    Simulate before
                    <br />
                    you execute<span>.</span>
                  </h1>
                  <p>
                    Test assumptions, observe stakeholder responses, and compare
                    outcomes before committing to a strategy.
                  </p>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="orbit orbit-three" />
                  <div className="core">
                    <img src="/logo.png" alt="" />
                  </div>
                  <i className="orb a" />
                  <i className="orb b" />
                  <i className="orb c" />
                  <i className="orb d" />
                  <span className="art-label">SCENARIO ENVIRONMENT</span>
                </div>
              </section>
              <div className="metrics">
                <div>
                  <span>AGENTS</span>
                  <b>{String(scenario.agents.length).padStart(2, "0")}</b>
                  <small>Assigned perspectives</small>
                </div>
                <div>
                  <span>ROUNDS</span>
                  <b>{String(scenario.rounds).padStart(2, "0")}</b>
                  <small>Iterations per agent</small>
                </div>
                <div>
                  <span>INTERACTIONS</span>
                  <b>{String(total).padStart(2, "0")}</b>
                  <small>Planned responses</small>
                </div>
                <div>
                  <span>SIMULATIONS</span>
                  <b>{String(runs.length).padStart(2, "0")}</b>
                  <small>Completed runs</small>
                </div>
              </div>
              <div className="section-title">
                <div>
                  <h2>Configure scenario</h2>
                  <p>Define the environment, then run an experiment.</p>
                </div>
                <button
                  className="secondary"
                  onClick={reset}
                  disabled={running}
                >
                  <RotateCcw size={15} /> Reset
                </button>
              </div>
              <div className="work-grid">
                <section className="panel">
                  <div className="panel-heading">
                    <Layers size={18} />
                    <h3>Scenario details</h3>
                  </div>
                  <fieldset disabled={running}>
                    <label>
                      Scenario name
                      <input
                        value={scenario.title}
                        maxLength={100}
                        onChange={(e) => update({ title: e.target.value })}
                      />
                    </label>
                    <label>
                      Objective
                      <textarea
                        rows={3}
                        value={scenario.objective}
                        maxLength={1500}
                        onChange={(e) => update({ objective: e.target.value })}
                      />
                    </label>
                    <label>
                      Context & assumptions
                      <textarea
                        rows={4}
                        value={scenario.context}
                        maxLength={3000}
                        onChange={(e) => update({ context: e.target.value })}
                      />
                    </label>
                    <label>
                      Simulation rounds
                      <select
                        value={scenario.rounds}
                        onChange={(e) => update({ rounds: +e.target.value })}
                      >
                        {[1, 2, 3, 4, 5].map((x) => (
                          <option key={x} value={x}>
                            {x} round{x > 1 ? "s" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  </fieldset>
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <Settings2 size={18} />
                    <h3>Dynamic variables</h3>
                  </div>
                  <p className="muted small">
                    Change the initial conditions to explore alternative
                    scenarios.
                  </p>
                  <fieldset disabled={running}>
                    {(Object.keys(labels) as (keyof typeof labels)[]).map(
                      (k) => (
                        <label key={k} className="range-label">
                          <div>
                            <span>{labels[k]}</span>
                            <b>{scenario.variables[k]} / 100</b>
                          </div>
                          <input
                            aria-label={labels[k]}
                            type="range"
                            min="0"
                            max="100"
                            value={scenario.variables[k]}
                            onChange={(e) =>
                              update({
                                variables: {
                                  ...scenario.variables,
                                  [k]: +e.target.value,
                                },
                              })
                            }
                          />
                          <div className="range-end">
                            <span>LOW</span>
                            <span>HIGH</span>
                          </div>
                        </label>
                      ),
                    )}
                  </fieldset>
                  <div className="divider" />
                  <div className="panel-heading">
                    <Users size={18} />
                    <h3>Agent roster</h3>
                    <button
                      className="text-button"
                      disabled={running}
                      onClick={() => go("agents")}
                    >
                      Edit <ArrowRight size={13} />
                    </button>
                  </div>
                  <div className="roster">
                    {scenario.agents.map((a) => (
                      <div className="roster-row" key={a.id}>
                        <div className="avatar">{initials(a.name)}</div>
                        <div>
                          <strong>{a.name}</strong>
                          <small>{a.role}</small>
                        </div>
                        <div className="roster-dot" />
                      </div>
                    ))}
                  </div>
                </section>
              </div>
              <section className="run-panel">
                <div>
                  <div className="panel-heading">
                    <Radio size={18} />
                    <h3>Simulation engine</h3>
                  </div>
                  <p className="muted small">
                    {scenario.mode === "demo"
                      ? "Rule-based demo · No AI credits used."
                      : "OpenRouter · Subjective AI-generated simulation."}
                  </p>
                  <div className="mode">
                    <button
                      disabled={running}
                      className={scenario.mode === "demo" ? "selected" : ""}
                      onClick={() => update({ mode: "demo" })}
                    >
                      Demo
                    </button>
                    <button
                      disabled={running || !health?.liveConfigured}
                      className={scenario.mode === "live" ? "selected" : ""}
                      onClick={() => update({ mode: "live" })}
                    >
                      Live AI {!health?.liveConfigured && "· Not configured"}
                    </button>
                  </div>
                  {scenario.mode === "live" && (
                    <label>
                      Server access code
                      <input
                        type="password"
                        autoComplete="off"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                      />
                    </label>
                  )}
                </div>
                <div className="run-actions">
                  <span>{total} agent responses max</span>
                  {running ? (
                    <button
                      className="primary"
                      onClick={() => abort.current?.abort()}
                    >
                      <Square size={16} /> Stop simulation
                    </button>
                  ) : (
                    <button
                      className="primary"
                      onClick={start}
                      disabled={
                        !scenario.title.trim() ||
                        !scenario.objective.trim() ||
                        !scenario.context.trim() ||
                        scenario.agents.some(
                          (a) =>
                            !a.name.trim() || !a.role.trim() || !a.goal.trim(),
                        ) ||
                        !health
                      }
                    >
                      <Play size={17} fill="currentColor" /> Run simulation
                    </button>
                  )}
                </div>
              </section>
              {error && (
                <div className="error">
                  <AlertTriangle size={18} />
                  {error}
                </div>
              )}
              {(running || turns.length > 0) && (
                <section className="panel feed">
                  <div className="panel-heading">
                    <Activity size={18} />
                    <h3>Live simulation</h3>
                    <span className="feed-count">
                      {turns.length} / {total}
                    </span>
                  </div>
                  <div className="progress">
                    <div
                      style={{ width: (turns.length / total) * 100 + "%" }}
                    />
                  </div>
                  {turns.map((t, i) => (
                    <article key={i} className="turn">
                      <div className="avatar">
                        {initials(
                          scenario.agents.find((a) => a.id === t.agentId)
                            ?.name || "Agent",
                        )}
                      </div>
                      <div>
                        <small>
                          ROUND {t.round} ·{" "}
                          {
                            scenario.agents.find((a) => a.id === t.agentId)
                              ?.name
                          }
                        </small>
                        <h4>{t.action}</h4>
                        <p>{t.reason}</p>
                        <span>
                          Support {t.support} / 100 · Risk {t.risk} / 100
                        </span>
                      </div>
                    </article>
                  ))}
                  {running && (
                    <p className="muted">Processing next stakeholder…</p>
                  )}
                </section>
              )}
            </>
          )}
          {page === "agents" && (
            <>
              <div className="page-head">
                <div className="eyebrow">
                  <Users size={16} /> AGENT ENVIRONMENT
                </div>
                <h1>
                  Build your roster<span>.</span>
                </h1>
                <p>
                  Each agent represents a different perspective with its own
                  objective.
                </p>
              </div>
              <div className="section-title">
                <h2>{scenario.agents.length} active agents</h2>
                <button
                  className="primary"
                  disabled={scenario.agents.length >= 6}
                  onClick={() =>
                    update({
                      agents: [
                        ...scenario.agents,
                        {
                          id: crypto.randomUUID(),
                          name: "New agent",
                          role: "Stakeholder",
                          goal: "Evaluate the scenario from this perspective.",
                        },
                      ],
                    })
                  }
                >
                  <Plus size={16} /> Add agent
                </button>
              </div>
              <div className="agent-grid">
                {scenario.agents.map((a, i) => (
                  <section className="panel agent-card" key={a.id}>
                    <div className="panel-heading">
                      <div className="avatar large">{initials(a.name)}</div>
                      <h3>Agent {String(i + 1).padStart(2, "0")}</h3>
                      <button
                        className="icon-button"
                        title="Remove agent"
                        disabled={scenario.agents.length <= 2}
                        onClick={() =>
                          update({
                            agents: scenario.agents.filter(
                              (x) => x.id !== a.id,
                            ),
                          })
                        }
                      >
                        <X size={17} />
                      </button>
                    </div>
                    <label>
                      Name
                      <input
                        value={a.name}
                        maxLength={60}
                        onChange={(e) =>
                          agentUpdate(a.id, { name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Role
                      <input
                        value={a.role}
                        maxLength={80}
                        onChange={(e) =>
                          agentUpdate(a.id, { role: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Objective
                      <textarea
                        rows={4}
                        maxLength={500}
                        value={a.goal}
                        onChange={(e) =>
                          agentUpdate(a.id, { goal: e.target.value })
                        }
                      />
                    </label>
                  </section>
                ))}
              </div>
              <button
                className="primary bottom-button"
                onClick={() => go("workspace")}
              >
                Back to scenario <ArrowRight size={16} />
              </button>
            </>
          )}
          {page === "results" && (
            <>
              <div className="page-head">
                <div className="eyebrow">
                  <ChartNoAxesCombined size={16} /> OUTCOME ANALYSIS
                </div>
                <h1>
                  Read the signals<span>.</span>
                </h1>
                <p>
                  Review stakeholder responses and identify assumptions that
                  need real-world validation.
                </p>
              </div>
              {current ? (
                <>
                  <div className="section-title">
                    <div>
                      <h2>{current.scenario.title}</h2>
                      <p>
                        {current.scenario.mode === "demo"
                          ? "Rule-based demo"
                          : "AI-generated simulation"}{" "}
                        · {saved}
                      </p>
                    </div>
                    <button className="secondary" onClick={exportRun}>
                      <Download size={16} /> Export JSON
                    </button>
                  </div>
                  <div className="analysis-grid">
                    <section className="panel score">
                      <h3>Stakeholder support</h3>
                      <div className="score-value">
                        {current.outcome.support}
                        <small>/100</small>
                      </div>
                      <div className="progress">
                        <div style={{ width: current.outcome.support + "%" }} />
                      </div>
                      <p>Mean subjective signal, not probability.</p>
                    </section>
                    <section className="panel score">
                      <h3>Risk signal</h3>
                      <div className="score-value">
                        {current.outcome.risk}
                        <small>/100</small>
                      </div>
                      <div className="progress risk">
                        <div style={{ width: current.outcome.risk + "%" }} />
                      </div>
                      <p>Mean subjective signal, not measured risk.</p>
                    </section>
                  </div>
                  <section className="panel">
                    <div className="panel-heading">
                      <Activity size={18} />
                      <h3>Simulation summary</h3>
                    </div>
                    <p className="summary">{current.outcome.summary}</p>
                    <div className="divider" />
                    <h3>Suggested next steps</h3>
                    {current.outcome.recommendations.map((x, i) => (
                      <p className="result-line" key={i}>
                        <Check size={17} />
                        {x}
                      </p>
                    ))}
                    <div className="divider" />
                    <h3>Assumptions to validate</h3>
                    {current.outcome.risks.map((x, i) => (
                      <p className="result-line" key={i}>
                        <AlertTriangle size={17} />
                        {x}
                      </p>
                    ))}
                  </section>
                  <section className="panel comparison">
                    <div className="panel-heading">
                      <Layers size={18} />
                      <h3>Compare with another run</h3>
                    </div>
                    <label>
                      Baseline
                      <select
                        value={compare}
                        onChange={(e) => setCompare(e.target.value)}
                      >
                        <option value="">Select a completed run</option>
                        {runs
                          .filter(
                            (r) =>
                              r.id !== current.id &&
                              r.scenario.mode === current.scenario.mode,
                          )
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.scenario.title} ·{" "}
                              {new Date(r.createdAt).toLocaleString()}
                            </option>
                          ))}
                      </select>
                    </label>
                    {previous && (
                      <>
                        <div className="compare-line">
                          <span>Support signal</span>
                          <b>
                            {previous.outcome.support} →{" "}
                            {current.outcome.support}
                          </b>
                        </div>
                        <div className="compare-line">
                          <span>Risk signal</span>
                          <b>
                            {previous.outcome.risk} → {current.outcome.risk}
                          </b>
                        </div>
                        {(Object.keys(labels) as (keyof typeof labels)[]).map(
                          (k) => (
                            <div key={k} className="compare-line">
                              <span>{labels[k]}</span>
                              <b>
                                {previous.scenario.variables[k]} →{" "}
                                {current.scenario.variables[k]}
                              </b>
                            </div>
                          ),
                        )}
                        <p className="muted small">
                          Differences are exploratory, not causal evidence.
                        </p>
                      </>
                    )}
                  </section>
                  <section className="panel feed">
                    <div className="panel-heading">
                      <History size={18} />
                      <h3>Interaction transcript</h3>
                    </div>
                    {current.turns.map((t, i) => (
                      <article className="turn" key={i}>
                        <div className="avatar">
                          {initials(
                            current.scenario.agents.find(
                              (a) => a.id === t.agentId,
                            )?.name || "Agent",
                          )}
                        </div>
                        <div>
                          <small>
                            ROUND {t.round} ·{" "}
                            {
                              current.scenario.agents.find(
                                (a) => a.id === t.agentId,
                              )?.name
                            }
                          </small>
                          <h4>{t.action}</h4>
                          <p>{t.reason}</p>
                          <span>
                            Support {t.support} · Risk {t.risk}
                          </span>
                        </div>
                      </article>
                    ))}
                  </section>
                  <button
                    className="primary bottom-button"
                    onClick={() => {
                      setScenario(structuredClone(current.scenario));
                      go("workspace");
                    }}
                  >
                    Adjust and run again <ArrowRight size={16} />
                  </button>
                </>
              ) : (
                <div className="empty panel">
                  <ChartNoAxesCombined size={34} />
                  <h3>No completed scenario yet</h3>
                  <p>Run a simulation to generate an outcome analysis.</p>
                  <button className="primary" onClick={() => go("workspace")}>
                    Configure scenario
                  </button>
                </div>
              )}
            </>
          )}
          {page === "history" && (
            <>
              <div className="page-head">
                <div className="eyebrow">
                  <History size={16} /> RUN HISTORY
                </div>
                <h1>
                  Past experiments<span>.</span>
                </h1>
                <p>Review completed scenarios and revisit their results.</p>
              </div>
              {runs.length === 0 ? (
                <div className="empty panel">
                  <History size={34} />
                  <h3>No saved simulations</h3>
                  <p>Completed runs appear here.</p>
                  <button className="primary" onClick={() => go("workspace")}>
                    Create a scenario
                  </button>
                </div>
              ) : (
                <section className="panel history-list">
                  {runs.map((r) => (
                    <button
                      key={r.id}
                      className="history-row"
                      onClick={() => openRun(r)}
                    >
                      <div className="history-icon">
                        <Box size={20} />
                      </div>
                      <div>
                        <strong>{r.scenario.title}</strong>
                        <small>
                          {new Date(r.createdAt).toLocaleString()} ·{" "}
                          {r.scenario.mode.toUpperCase()} · {r.turns.length}{" "}
                          turns
                        </small>
                      </div>
                      <div className="history-score">
                        {r.outcome.support}/100 support
                      </div>
                      <ChevronRight size={18} />
                    </button>
                  ))}
                </section>
              )}
            </>
          )}
          <footer>
            <span>Chameo · Exploratory simulation, not a market forecast.</span>
            <span>chameo.tech</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  window.location.pathname.startsWith("/app") ? <App /> : <Landing />,
);
