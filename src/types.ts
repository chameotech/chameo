export type Agent = { id: string; name: string; role: string; goal: string };
export type Scenario = {
  title: string;
  objective: string;
  context: string;
  rounds: number;
  variables: { budget: number; competition: number; demand: number };
  agents: Agent[];
  mode: "demo" | "live";
};
export type Turn = {
  round: number;
  agentId: string;
  action: string;
  reason: string;
  support: number;
  risk: number;
};
export type Outcome = {
  summary: string;
  recommendations: string[];
  risks: string[];
  support: number;
  risk: number;
};
export type Run = {
  id: string;
  createdAt: string;
  scenario: Scenario;
  turns: Turn[];
  outcome: Outcome;
};
export type StreamEvent =
  | { type: "turn"; turn: Turn }
  | { type: "complete"; run: Run; persisted: boolean }
  | { type: "error"; message: string };
export const initialScenario: Scenario = {
  title: "Launch a Web3 product",
  objective:
    "Identify the strongest launch strategy and test our assumptions before investing resources.",
  context:
    "A small independent team is preparing to launch an AI-powered Web3 product. The audience is early adopters and crypto builders.",
  rounds: 3,
  variables: { budget: 50, competition: 60, demand: 70 },
  agents: [
    {
      id: "founder",
      name: "Founder",
      role: "Strategy",
      goal: "Maximize sustainable growth with limited resources.",
    },
    {
      id: "customer",
      name: "Early adopter",
      role: "Customer",
      goal: "Find real utility, transparency and a fair price.",
    },
    {
      id: "competitor",
      name: "Competitor",
      role: "Market",
      goal: "Protect market share and react to competing products.",
    },
    {
      id: "analyst",
      name: "Risk analyst",
      role: "Risk",
      goal: "Identify fragile assumptions, operational risks and mitigation.",
    },
  ],
  mode: "demo",
};
