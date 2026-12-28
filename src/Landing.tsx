import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  Radio,
  Users,
  ChartNoAxesCombined,
} from "lucide-react";
import { SplineScene } from "./components/ui/splite";
import "./landing.css";

const SCENE = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";

const features = [
  {
    icon: Layers,
    title: "Define the scenario",
    body: "Set your objective, assumptions and market conditions.",
  },
  {
    icon: Users,
    title: "Build your agents",
    body: "Assign stakeholders distinct perspectives and goals.",
  },
  {
    icon: Radio,
    title: "Run the simulation",
    body: "Observe interactions as the scenario unfolds over multiple rounds.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Read the outcomes",
    body: "Compare runs and identify assumptions worth validating.",
  },
];

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <a href="/" className="landing-brand" aria-label="Chameo home">
          <img src="/logo.png" alt="" />
          <span>
            chameo<span className="landing-dot">.</span>
          </span>
        </a>
        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#platform">Platform</a>
          <a
            href="https://github.com/chameotech/chameo"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ArrowUpRight size={14} />
          </a>
        </nav>
        <a href="/app" className="landing-button landing-header-cta">
          Enter workspace <ArrowUpRight size={16} />
        </a>
      </header>
      <main className="landing-main">
        <section className="spline-hero">
          <div className="spline-spotlight" aria-hidden="true" />
          <div className="spline-hero-content">
            <span className="landing-kicker">
              <span /> AI SCENARIO SIMULATION
            </span>
            <h1>
              Simulate before
              <br className="desktop-break" /> you execute<span>.</span>
            </h1>
            <p>
              Explore how decisions could unfold. Build scenarios, observe AI
              agents and compare outcomes before committing to a strategy.
            </p>
            <a href="/app" className="landing-button landing-primary">
              Launch simulation <ArrowRight size={18} />
            </a>
            <span className="landing-note">
              Explore the demo without an API key.
            </span>
          </div>
          <div className="spline-hero-visual">
            <SplineScene scene={SCENE} className="landing-spline" />
          </div>
        </section>
        <section id="platform" className="landing-platform">
          <div className="landing-section-heading">
            <h2>From assumptions to insight.</h2>
            <p>One workspace for exploring alternative futures.</p>
          </div>
          <div className="landing-features">
            {features.map((f) => (
              <article key={f.title}>
                <f.icon size={23} />
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </section>
        <div className="landing-bottom">
          <span>Exploratory simulation, not a market forecast.</span>
          <a href="/app">
            Open Chameo <ArrowUpRight size={16} />
          </a>
        </div>
      </main>
      <footer className="landing-footer">
        <a href="/" className="landing-brand">
          <img src="/logo.png" alt="" />
          <span>
            chameo<span className="landing-dot">.</span>
          </span>
        </a>
        <span>chameo.tech</span>
      </footer>
    </div>
  );
}
