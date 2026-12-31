import { Partners } from "./Partners.jsx";
import { Recovery } from "./Recovery.jsx";
import { Share } from "./Share.jsx";
import { Books, Portfolio } from "./Books.jsx";
import { remaining, initialAmount } from "./amount.mjs";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  LockKeyhole,
  Check,
  Gift,
  Code2,
  RotateCcw,
  Download,
  Eye,
  Plus,
  Boxes,
  Coins,
  Search,
  ExternalLink,
  FileCheck2,
  ChevronDown,
  Clock3,
  Shield,
  Wallet,
  BookOpen,
  CheckCircle2,
  X,
  Play,
  CircleHelp,
  ArrowDown,
  Globe,
  ClipboardCheck,
} from "lucide-react";
import Post from "./Route";
import {
  builds,
  hash,
  contract,
  explorer,
  verify,
  checkArchive,
} from "./proof.mjs";
import "./style.css";
const repo = "https://github.com/sidg2hp/ShieldGrant";
const first = {
  id: "recovery-v11",
  name: "ShieldGrant",
  version: "v1.1",
  author: "sidg2hp",
  desc: "Give from shielded ZEC. Fund open source in USDT on BNB Smart Chain.",
  detail:
    "The USDT landed in our wallet, but the swap provider left out the Zcash transaction ID. We had to step in to verify the payment. We’re publishing the recovery code and test cases so another maintainer can reproduce the problem without asking a donor to pay twice.",
  goal: 10,
  bonus: 5,
  status: "open",
};
const fmt = (n) =>
  Number(n).toLocaleString("en-US", { maximumFractionDigits: 6 });
const short = (s) => s.slice(0, 8) + "…" + s.slice(-6);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const phases = [
  "Shielded ZEC payment",
  "USDT settlement on BSC",
  "Signed receipt",
  "Sponsor contract",
];
const fresh = () => [first];
function saved() {
  try {
    const rows = JSON.parse(localStorage.getItem("sg-projects") || "null");
    return [
      first,
      ...(Array.isArray(rows)
        ? rows.filter((x) => x && !["veil", "grant", first.id].includes(x.id))
        : []),
    ];
  } catch {
    return fresh();
  }
}
function download(data, name = "shieldgrant-receipt.json") {
  const blob =
    typeof data === "string"
      ? new Blob([data], { type: "text/csv" })
      : new Blob(
          [
            JSON.stringify(
              data,
              (_, v) => (typeof v === "bigint" ? String(v) : v),
              2,
            ),
          ],
          { type: "application/json" },
        );
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
import { paymentId } from "../lib/receipt.mjs";
function LocalCheck({ expected }) {
  const [result, set] = useState("");
  async function compare(e) {
    e.preventDefault();
    const input = e.currentTarget.elements.tx;
    const hash = input.value.trim();
    input.value = "";
    if (!/^0x[a-fA-F0-9]{64}$/.test(hash))
      return set("Enter a BSC transaction hash beginning with 0x.");
    set("Checking locally…");
    for (let i = 0; i < 4096; i++) {
      if (i % 128 === 0) await pause(1);
      if (paymentId(hash, i) === expected)
        return set("Payment ID matches BSC log " + i + ".");
    }
    set("No match among the first 4,096 log indices.");
  }
  return (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          set("");
          e.currentTarget.querySelector("input").value = "";
        }
      }}
    >
      <summary>Compare a transfer privately</summary>
      <p className="small">
        If you have the BSC mainnet transaction hash, recompute the payment ID
        here. This checks the hash and log index only. The app never sends or
        saves your input.
      </p>
      <form className="form" autoComplete="off" onSubmit={compare}>
        <label className="wide">
          BSC transaction hash
          <input
            name="tx"
            required
            type="password"
            autoComplete="off"
            maxLength="66"
            placeholder="0x…"
          />
        </label>
        <button
          disabled={result === "Checking locally…"}
          className="secondary wide"
        >
          Compare locally
        </button>
      </form>
      <small role="status">{result}</small>
    </details>
  );
}
function Proof() {
  const [archive, setArchive] = useState("");
  async function offline() {
    try {
      const block = await checkArchive();
      setArchive(
        "Signature matches the saved signer for the digest from block " +
          block +
          ". This offline check alone cannot confirm payout or mainnet settlement.",
      );
    } catch {
      setArchive("Archived signature mismatch. Do not rely on this copy.");
    }
  }
  const [status, set] = useState(null),
    [error, fail] = useState("");
  async function check() {
    set("loading");
    fail("");
    try {
      set(await verify());
    } catch (e) {
      fail(e.message);
      set(null);
    }
  }
  const ok = status && status !== "loading";
  return (
    <section className="proof">
      <div className="intro">
        <Post funded={ok ? 100 : 0} variant="proof" />
        <div className="tag">
          <ShieldCheck /> Self-funded pilot
        </div>
        <h1>Pilot receipt</h1>
        <p>
          We sent ZEC between our own wallets and received USDT on BNB Smart
          Chain. Check the separate sponsor payout on testnet below.
        </p>
      </div>
      <div className="pair">
        <article className="paper flow">
          <h2>Settlement trail</h2>
          {[
            [
              Shield,
              "0.0015 ZEC",
              "Sent from Noir Wallet to a transparent NEAR Intents deposit. The sender used shielded funds.",
            ],
            [
              Coins,
              "1.166633 USDT",
              "Paid on BSC mainnet to the builder’s own wallet. The on-chain receipt records the verifier’s attestation.",
            ],
            [
              Gift,
              "5 tUSD released",
              "The contract crossed its 1 USDT goal and paid the beneficiary once. Test credits have no cash value.",
            ],
          ].map(([Icon, t, d]) => (
            <div className="stage" key={t}>
              <i>
                <Icon />
              </i>
              <div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </div>
          ))}
          <details>
            <summary>What happened when the hash was missing?</summary>
            <p>
              NEAR omitted the Zcash transaction ID. The pilot used assisted
              verification. Our updated worker found the exact output from
              compact blocks in a local replay. It waits for three confirmations
              and checks BSC finality before signing.
            </p>
          </details>
        </article>
        <article className="paper">
          <h2>Check the public record</h2>
          <p>Read-only BSC testnet query. No wallet, signing or payment.</p>
          <a
            className="line"
            target="_blank"
            rel="noreferrer"
            href={explorer + "/address/" + contract}
          >
            Match contract{" "}
            <span>
              {short(contract)} <ArrowUpRight />
            </span>
          </a>
          <a
            className="line"
            target="_blank"
            rel="noreferrer"
            href={explorer + "/tx/" + hash}
          >
            Payout transaction{" "}
            <span>
              {short(hash)} <ArrowUpRight />
            </span>
          </a>
          <button
            className="primary"
            onClick={check}
            disabled={status === "loading"}
          >
            {status === "loading"
              ? "Reading BSC…"
              : ok
                ? "Verify again"
                : "Verify on BSC"}{" "}
            <Search />
          </button>
          <details>
            <summary>How to reproduce the build check</summary>
            <p>
              Run npm ci, then run npm run judge with REQUIRE_RPC=1 in the
              source repository. Compare both creation transactions with the
              compiled bytecode and all nine grant settings.
            </p>
            {builds.map((id, i) => (
              <a
                key={id}
                className="line"
                href={explorer + "/tx/" + id}
                target="_blank"
                rel="noreferrer"
              >
                {i ? "Test credit" : "Grant"} deployment <ArrowUpRight />
              </a>
            ))}
          </details>
          <div aria-live="polite">
            {error && <p role="alert">{error}</p>}
            {ok && (
              <div className="success">
                <strong>Verified at block {status.block}</strong>
                {[
                  "Both deployment inputs match the builds",
                  "Campaign terms match",
                  "EIP-712 signer matches",
                  "Payment ID marked used",
                  "5 tUSD transfer confirmed",
                ].map((x) => (
                  <div key={x}>
                    <Check />
                    {x}
                  </div>
                ))}
                <button
                  className="link"
                  onClick={() => download(status, "shieldgrant-pilot.json")}
                >
                  Download evidence <Download />
                </button>
                <p className="small">
                  Check the file against fresh testnet data in a separate
                  checkout. After npm ci, run{" "}
                  <code>npm run evidence -- shieldgrant-pilot.json</code>. This
                  checks the payout and signed attestation. It contains no raw
                  mainnet transactions.
                </p>
              </div>
            )}
          </div>
          <p className="small">
            This check verifies the testnet receipt and token transfer. It
            cannot establish who donated or prove shielded funding.
          </p>
          <button className="link" onClick={offline}>
            Check saved signature offline
          </button>
          <small role="status">{archive}</small>
          {ok && <LocalCheck expected={status.paymentId} />}
        </article>
      </div>
      <Recovery />
      <Partners />
    </section>
  );
}
import { Round, prepareRound } from "./Round.jsx";
function Desk({ launch, list, update, open, stats, masked, mask }) {
  const [creating, toggle] = useState(false);
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!f.name.trim() || !f.desc.trim() || !f.author.trim()) return;
    update([
      {
        ...f,
        id: crypto.randomUUID(),
        goal: Number(f.goal),
        bonus: Number(f.bonus),
        status: "pending",
        version: "",
        detail:
          "A locally proposed open-source release. The bonus is paid in test credits once the goal is reached.",
      },
      ...list,
    ]);
    toggle(false);
  }
  return (
    <>
      <div className="intro">
        <Post preview={masked ? 0 : 100} variant="desk" />
        <div className="tag">
          <Boxes /> Local workspace
        </div>
        <h1>Sponsor desk</h1>
        <p>
          Write a release proposal, then take the sponsor’s seat. Approve the
          goal and set aside test credits in this browser.
        </p>
      </div>
      <button
        className="link"
        aria-pressed={masked}
        onClick={() => mask(!masked)}
      >
        {masked ? "Show sponsor details" : "Hide sponsor details"}
      </button>
      {masked ? (
        <section className="paper">
          <h2>Discreet mode</h2>
          <p>
            Proposal details and balances are hidden on this desk. Opening a
            campaign can reveal amounts.
          </p>
          {["pending", "open", "declined"].map((status, i) => (
            <div key={status} className="posting">
              {["Awaiting review", "Approved", "Declined"][i]}
              <b>{list.filter((x) => x.status === status).length}</b>
            </div>
          ))}
        </section>
      ) : (
        <>
          <Portfolio list={list} stats={stats} download={download} />
          <Round
            list={list}
            stats={stats}
            launch={launch}
            example={() =>
              update([
                {
                  id: crypto.randomUUID(),
                  author: "ShieldGrant",
                  name: "Receipt field guide",
                  desc: "A sample guide for checking the public payout.",
                  detail:
                    "Document the independent receipt checks for first-time maintainers.",
                  status: "open",
                  goal: 6,
                  bonus: 5,
                },
                ...list,
              ])
            }
          />
          <div className="paper">
            <div className="row">
              <h2>Release proposals</h2>
              <button className="primary fit" onClick={() => toggle(!creating)}>
                {creating ? <X /> : <Plus />}
                {creating ? "Cancel" : "New campaign"}
              </button>
            </div>
            {creating && (
              <form onSubmit={submit} className="form">
                <label>
                  Project name
                  <input
                    name="name"
                    maxLength="40"
                    required
                    placeholder="Example Wallet"
                  />
                </label>
                <label>
                  Maintainer
                  <input
                    name="author"
                    required
                    maxLength="32"
                    placeholder="Project team"
                  />
                </label>
                <label className="wide">
                  What will ship?
                  <textarea
                    name="desc"
                    maxLength="210"
                    required
                    placeholder="Describe the release and who benefits."
                  />
                </label>
                <label>
                  Goal in simulated USDT
                  <input
                    name="goal"
                    type="number"
                    min="1"
                    max="1000"
                    defaultValue="10"
                    required
                  />
                </label>
                <label>
                  Bonus in tUSD
                  <input
                    name="bonus"
                    type="number"
                    min="1"
                    max="1000"
                    defaultValue="5"
                    required
                  />
                </label>
                <button className="primary wide">
                  Submit for review <ArrowRight />
                </button>
              </form>
            )}
            {list.map((x) => (
              <div className="proposal" key={x.id}>
                <div>
                  <small>
                    {x.round && "Round " + x.round + " · "}
                    {x.author} ·{" "}
                    {x.status === "open"
                      ? stats[x.id]?.paid
                        ? "Match paid"
                        : "Approved"
                      : x.status === "pending"
                        ? "Awaiting review"
                        : "Declined"}
                  </small>
                  <h3>{x.name}</h3>
                  <p>{x.desc}</p>
                  <b>
                    {x.goal} USDT goal · {x.bonus} tUSD match
                  </b>
                </div>
                <div>
                  {x.status === "pending" ? (
                    <>
                      <button className="primary fit" onClick={() => open(x)}>
                        Approve & fund
                      </button>
                      <button
                        className="link"
                        onClick={() =>
                          update(
                            list.map((a) =>
                              a.id === x.id ? { ...a, status: "declined" } : a,
                            ),
                          )
                        }
                      >
                        Decline
                      </button>
                    </>
                  ) : x.status === "open" ? (
                    <button className="secondary" onClick={() => open(x)}>
                      View campaign <ArrowRight />
                    </button>
                  ) : (
                    <button
                      className="link"
                      onClick={() => update(list.filter((a) => a.id !== x.id))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
            <p className="small">
              Proposals stay in this browser. Refreshing rebuilds the sandbox
              with fresh test balances. Never enter secrets.
            </p>
          </div>
        </>
      )}
    </>
  );
}
const currentPage = () =>
  ["proof", "desk"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "campaign";
function App() {
  const [masked, mask] = useState(false);
  const [list, setList] = useState(saved),
    [page, go] = useState(currentPage),
    [project, select] = useState(first),
    [amount, change] = useState(() => initialAmount(location.hash)),
    [tx, show] = useState(null),
    [progress, step] = useState(-1),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [replayed, replay] = useState(false),
    [tab, setTab] = useState("Release"),
    [verified, mark] = useState(""),
    [stats, setStats] = useState({});
  const machines = useRef(new Map()),
    dialog = useRef();
  const update = (items) => {
    setList(items);
    try {
      localStorage.setItem("sg-projects", JSON.stringify(items));
    } catch {}
  };
  useEffect(() => {
    if (location.hash.startsWith("#demo="))
      history.replaceState(null, "", "#campaign");
    const back = () => {
      go(currentPage());
      fail("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", back);
    return () => window.removeEventListener("hashchange", back);
  }, []);
  const navigate = (name) => {
    if (name !== currentPage()) history.pushState(null, "", "#" + name);
    fail("");
    go(name);
    window.scrollTo(0, 0);
  };
  const machine = async (x) => {
    if (!machines.current.has(x.id)) {
      const m = await import("./engine.mjs").then((mod) => mod.engine(x));
      machines.current.set(x.id, m);
    }
    return machines.current.get(x.id);
  };
  const state = stats[project.id] || { total: 0, paid: false };
  const save = (x, value) => setStats((old) => ({ ...old, [x.id]: value }));
  async function run(action) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await action();
    } catch (e) {
      fail(e.message || "Unable to run the demo.");
      step(-1);
    } finally {
      wait(false);
    }
  }
  function launch(items) {
    run(async () => {
      const { engine } = await import("./engine.mjs");
      const created = await prepareRound(items, engine);
      const balances = {};
      for (const { item, m, state } of created) {
        machines.current.set(item.id, m);
        balances[item.id] = state;
      }
      setStats((old) => ({ ...old, ...balances }));
      update([...items, ...list]);
    });
  }
  function open(x) {
    run(async () => {
      const p = { ...x, status: "open" };
      const m = await machine(p);
      if (!stats[p.id]) save(p, await m.state());
      update(list.map((a) => (a.id === p.id ? p : a)));
      select(p);
      setTab("Release");
      change(remaining(x.goal, stats[x.id]));
      navigate("campaign");
    });
  }
  const zats = Math.round(Number(amount) * 1e8),
    valid =
      /^\d{1,3}(\.\d{1,8})?$/.test(amount) && zats > 0 && zats <= 125000000;
  const usd = (zats * 800) / 1e8,
    pct = Math.min(100, (state.total / project.goal) * 100);
  const preview = () => {
    step(-1);
    show(null);
    replay(false);
    mark("");
    fail("");
    dialog.current.showModal();
  };
  function donate() {
    run(async () => {
      step(0);
      const m = await machine(project);
      await pause(400);
      step(1);
      await pause(480);
      step(2);
      const next = await m.give(zats);
      step(3);
      await pause(370);
      save(project, next);
      show(next);
      step(4);
    });
  }
  async function checkFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 16000) throw Error();
      const parsed = JSON.parse(await file.text()),
        { data, signature } = parsed;
      const { verifyTypedData } = await import("viem");
      if (
        Object.keys(parsed).length !== 3 ||
        parsed.signer !== tx.signer ||
        data.domain.verifyingContract !== tx.match ||
        data.message.paymentId !== tx.id ||
        signature !== tx.receipt.signature ||
        JSON.stringify(data) !==
          JSON.stringify(tx.receipt.data, (_, v) =>
            typeof v === "bigint" ? String(v) : v,
          ) ||
        !(await verifyTypedData({
          ...tx.receipt.data,
          signature,
          address: tx.signer,
        }))
      )
        throw Error();
      mark("Valid signature for this payment");
    } catch {
      mark("Receipt rejected. File differs from this payment.");
    }
    e.target.value = "";
  }
  const portion =
    valid && !state.paid ? Math.min(100 - pct, (usd / project.goal) * 100) : 0;
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => navigate("campaign")}>
            <img src="./icon.svg" alt="" />
            ShieldGrant
          </button>
          <nav>
            {[
              ["campaign", "Campaign"],
              ["desk", "Sponsor desk"],
              ["proof", "Settlement proof"],
            ].map(([key, name]) => (
              <button
                key={key}
                aria-current={page === key ? "page" : undefined}
                onClick={() => navigate(key)}
              >
                {name}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <a
              className="watch"
              href="./pitch.mp4"
              target="_blank"
              rel="noreferrer"
            >
              <Play /> Pitch · 1:29
            </a>
            <a href={repo} className="source" target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight />
            </a>
          </div>
        </div>
      </header>
      <main>
        {error && !dialog.current?.open && <p role="alert">{error}</p>}
        {page === "desk" ? (
          <Desk
            masked={masked}
            mask={mask}
            stats={stats}
            list={list}
            update={update}
            launch={launch}
            open={open}
          />
        ) : page === "proof" ? (
          <Proof />
        ) : (
          <>
            <div className="pair spread">
              <div className="story">
                <div className="edition">
                  {project.round && "Round " + project.round + " / "}
                  {project.author} &nbsp; / &nbsp;{" "}
                  {project.version || "Open source"} &nbsp; / &nbsp; Release
                  fund
                </div>
                <h1>
                  {project.id === first.id ? (
                    <>
                      Zcash recovery <em>toolkit</em>
                    </>
                  ) : (
                    project.name
                  )}
                </h1>
                <p className="lead">
                  {project.id === first.id
                    ? "Our test payment arrived, but the swap provider left out the Zcash transaction ID. Help us release the tools to find it without asking anyone to pay twice."
                    : project.desc}
                </p>
                <Post funded={pct} preview={portion} />
                <div className="legend" aria-live="polite">
                  <strong>
                    {state.paid
                      ? "Goal reached"
                      : valid
                        ? "Your preview covers " + fmt(portion) + "%"
                        : "Enter an amount"}
                  </strong>
                  <span className={state.total ? "paid" : ""}>
                    {fmt(state.total)} funded so far
                  </span>
                  <span>{project.goal} USDT goal</span>
                </div>
                <div className="itinerary">
                  <span>Shielded ZEC</span>
                  <ArrowRight />
                  <span>NEAR Intents</span>
                  <ArrowRight />
                  <span>USDT on BNB Chain</span>
                </div>
              </div>
              <aside className="paper">
                <div className="row">
                  <h2>{state.paid ? "Match released" : "Donation slip"}</h2>
                  <span className="stamp">{state.paid ? "Paid" : "Demo"}</span>
                </div>
                {state.paid ? (
                  <>
                    <p>
                      The contract paid {state.payout} test credits. The
                      maintainer keeps the original contribution.
                    </p>
                  </>
                ) : (
                  <>
                    <label htmlFor="amount">You send from shielded Zcash</label>
                    <div className="entry">
                      <input
                        id="amount"
                        value={amount}
                        onChange={(e) => change(e.target.value)}
                        inputMode="decimal"
                        autoComplete="off"
                      />
                      <b>ZEC</b>
                    </div>
                    <div className="choices">
                      {[0.2, 0.4, 0.6, 1].map((x) => {
                        const n = remaining(project.goal, state, x * 100);
                        return (
                          <button
                            key={x}
                            aria-pressed={Number(n) === Number(amount)}
                            onClick={() => change(String(n))}
                          >
                            {x === 1
                              ? state.total
                                ? "Finish"
                                : "Full goal"
                              : n}
                          </button>
                        );
                      })}
                    </div>
                    <div className="row quote">
                      <span>Maintainer gets on BSC</span>
                      <strong>
                        {valid ? fmt(usd) + " USDT" : "Enter up to 1.25 ZEC"}
                      </strong>
                    </div>
                    <div className="row quote">
                      <span>Still needed after this gift</span>
                      <strong>
                        {fmt(
                          Math.max(
                            0,
                            project.goal - state.total - (valid ? usd : 0),
                          ),
                        )}{" "}
                        USDT
                      </strong>
                    </div>
                    <div className="row quote">
                      <span>Sponsor adds at goal</span>
                      <strong>{project.bonus} test credits</strong>
                    </div>
                    <button
                      disabled={!valid || busy}
                      className="primary"
                      onClick={preview}
                    >
                      Preview donation <ArrowRight />
                    </button>
                    <small className="center">
                      <ShieldCheck /> Simulation only. No wallet or funds
                      needed.
                    </small>
                  </>
                )}
                {state.receipt && (
                  <button
                    className="secondary full"
                    onClick={() => {
                      show(state);
                      step(4);
                      replay(false);
                      mark("");
                      dialog.current.showModal();
                    }}
                  >
                    View latest receipt <FileCheck2 />
                  </button>
                )}
                {state.paid && !project.round && (
                  <button
                    className="link full"
                    onClick={() => {
                      machines.current.delete(project.id);
                      save(project, undefined);
                      change(remaining(project.goal));
                    }}
                  >
                    <RotateCcw /> Reset local campaign
                  </button>
                )}
                {state.entries?.length > 0 && (
                  <Books state={state} download={download} />
                )}
              </aside>
            </div>
            <button className="pilot" onClick={() => navigate("proof")}>
              <strong>Real pilot payment</strong>
              <span>
                0.0015 ZEC sent from Noir Wallet <ArrowRight /> 1.166633 USDT
                received on BNB Smart Chain
              </span>
              <b>
                Verify receipt <ArrowUpRight />
              </b>
            </button>
            <section className="pair notes">
              <div>
                <div className="tabs">
                  {["Release", "Privacy", "How it works"].map((x) => (
                    <button
                      key={x}
                      aria-pressed={x === tab}
                      onClick={() => setTab(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {tab === "Release" ? (
                  <>
                    <h3>
                      {project.id === first.id
                        ? "Why we built this"
                        : "What the release adds"}
                    </h3>
                    <p>{project.detail} Funding is simulated.</p>
                    {project.id === first.id && (
                      <div className="sources">
                        <a
                          href={repo + "/blob/main/guides/RECOVERY.md"}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Release plan <ArrowUpRight />
                        </a>
                        <a
                          href={repo + "/blob/main/scripts/zcash.test.mjs"}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Recovery tests <ArrowUpRight />
                        </a>
                      </div>
                    )}
                  </>
                ) : tab === "Privacy" ? (
                  <>
                    <h3>What stays private?</h3>
                    <p>
                      <b>Public observers</b> can see the transparent ZEC
                      deposit and the maintainer’s USDT payment. Spending from
                      Shield hides the funding address, but timing and amounts
                      may link the two payments.
                    </p>
                    <p>
                      <b>NEAR Intents</b> sees the route. The pilot used a
                      public swap. Confidential quotes were tested separately.
                    </p>
                    <p>
                      <b>Sponsors</b> see the credited amount and payment ID.
                      They trust a verifier. A unique payment proves neither a
                      unique donor nor independent funding.
                    </p>
                  </>
                ) : (
                  <>
                    <h3>From shielded ZEC to a sponsor match</h3>
                    <p>
                      Noir sends native ZEC to a transparent NEAR Intents
                      deposit. A worker checks finalized USDT on BSC, recovers
                      missing Zcash hashes and signs an EIP-712 receipt. The
                      contract rejects duplicate payment IDs.
                    </p>
                  </>
                )}
                <button className="link" onClick={() => navigate("proof")}>
                  Inspect the real pilot <ArrowRight />
                </button>
              </div>
              <div className="byline">
                <b>
                  {project.name} {project.version}
                </b>{" "}
                by {project.author}
                {project.id === first.id && valid && !state.paid && (
                  <Share key={zats} zats={zats} />
                )}
              </div>
            </section>
          </>
        )}
      </main>
      <footer>
        <span>ShieldGrant · BNB Privacy Hackathon</span>
        <a
          href={repo + "/issues/new?template=review.md"}
          target="_blank"
          rel="noreferrer"
        >
          Leave public feedback <ArrowUpRight />
        </a>
        <a href="./pitch.mp4" target="_blank" rel="noreferrer">
          <Play /> Watch pitch
        </a>
        <button onClick={() => navigate("proof")}>
          Verify pilot <ArrowUpRight />
        </button>
      </footer>
      {page === "campaign" && (
        <dialog
          ref={dialog}
          onCancel={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <div className="row">
            <span className="tag">
              <Boxes /> Local browser EVM
            </span>
            <button
              aria-label="Close"
              disabled={busy}
              onClick={() => dialog.current.close()}
            >
              <X />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {progress === -1 ? (
            <>
              <h2>Review donation</h2>
              <p>
                Try the real contract with a simulated payment. This demo uses a
                fixed rate of 800 USDT per ZEC.
              </p>
              <div className="line">
                Simulated payment <b>{amount} ZEC</b>
              </div>
              <div className="line">
                To {project.name}
                <b>{fmt(usd)} USDT</b>
              </div>
              <div className="line">
                Sponsor bonus
                <b>
                  {state.total + usd >= project.goal
                    ? project.bonus + " tUSD"
                    : "Still locked"}
                </b>
              </div>
              <button className="primary" onClick={donate} disabled={busy}>
                Run demo donation <Play />
              </button>
            </>
          ) : progress < 4 ? (
            <div aria-live="polite">
              <h2>Processing demo</h2>
              {phases.map((t, i) => (
                <div key={t} className="line">
                  {t}
                  {i < progress ? (
                    <Check />
                  ) : i === progress ? (
                    "Running"
                  ) : (
                    "Waiting"
                  )}
                </div>
              ))}
            </div>
          ) : (
            tx && (
              <>
                <h2>{tx.paid ? "Match released" : "Donation credited"}</h2>
                <p>
                  {tx.amount} simulated USDT credited.{" "}
                  {tx.paid
                    ? tx.payout + " tUSD paid once."
                    : "The bonus stays in escrow until the goal is met."}
                </p>
                {!tx.paid && (
                  <button
                    className="secondary"
                    onClick={() => {
                      change(remaining(project.goal, state));
                      dialog.current.close();
                      document.getElementById("amount")?.focus();
                    }}
                  >
                    Fill the remaining {fmt(project.goal - state.total)} USDT{" "}
                    <ArrowRight />
                  </button>
                )}
                <div className="success">
                  {[
                    "Receipt signature verified",
                    "Payment ID recorded",
                    tx.paid ? "Escrow paid" : "Escrow funded",
                  ].map((t) => (
                    <div key={t}>
                      <Check />
                      {t}
                    </div>
                  ))}
                </div>
                <div className="line">
                  Payment ID <code>{short(tx.id)}</code>
                </div>
                <button
                  className="primary"
                  disabled={busy || replayed}
                  onClick={() =>
                    run(async () => {
                      await machines.current.get(project.id).replay();
                      replay(true);
                    })
                  }
                >
                  {replayed
                    ? "Replay rejected · Balance unchanged"
                    : "Try duplicate receipt"}{" "}
                  <RotateCcw />
                </button>
                <div className="row actions">
                  <button className="link" onClick={() => download(tx.receipt)}>
                    Save receipt <Download />
                  </button>
                  <label className="link">
                    Check receipt <FileCheck2 />
                    <input type="file" accept=".json" onChange={checkFile} />
                  </label>
                </div>
                <small role="status">{verified}</small>
              </>
            )
          )}
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
