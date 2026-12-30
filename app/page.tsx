"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Gift,
  ChevronRight,
  Check,
  RefreshCw,
  LockKeyhole,
  Copy,
  X,
  FlaskConical,
  Clock3,
  FileCheck2,
  Info,
  Wallet,
  ChevronDown,
} from "lucide-react";
import { capacity } from "../lib/capacity.mjs";
import Weave from "../showcase/Route";
import { NoirZcashWalletAdapter } from "@rhea-finance/zcash-wallet-adapter/noir-wallet";
type Summary = {
  mode: "public" | "basic" | "advanced";
  live: boolean;
  pilot: boolean;
  paid: boolean;
  total: string;
  goal: string;
  bonus: string;
  address: string;
  beneficiary: string;
  deadline: number;
};
type Job = {
  mode: "public" | "basic" | "advanced";
  id: string;
  state: string;
  net: string;
  minimum: string;
  zec: string;
  deposit?: string;
  reason?: string;
  refund?: string;
  expiry: number;
  tx?: string;
  relay?: string;
  proof?: string;
  withdrawFee?: string;
  refundFee?: string;
};
const money = (v: string) =>
  Number(v).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 5,
  });
async function api<T>(action: string, data: object = {}): Promise<T> {
  const r = await fetch("/api/grant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data }),
  });
  const json = await r.json();
  if (!r.ok) throw Error(json.error || "Request failed. Please retry.");
  return json;
}
const sections = ["The release", "Privacy", "Verification"];
export default function Home() {
  const [s, set] = useState<Summary>(),
    [j, job] = useState<Job>(),
    [amount, change] = useState("0.0125"),
    [tab, choose] = useState(0),
    [busy, wait] = useState(false),
    [err, error] = useState(""),
    [copied, copy] = useState(false),
    [replayed, replay] = useState(false),
    [sent, mark] = useState(false);
  const [fee, setFee] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    wallet = useRef<NoirZcashWalletAdapter | null>(null);
  const refresh = async () => set(await api<Summary>("summary"));
  const message = (e: unknown) =>
    error(e instanceof Error ? e.message : "Check your connection and retry.");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    wait(true);
    error("");
    try {
      await action();
    } catch (e) {
      message(e);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    refresh().catch(message);
    const id = location.hash.slice(1);
    if (/^[a-f0-9]{48}$/.test(id)) {
      mark(true);
      api<Job>("status", { id }).then(job).catch(message);
    }
  }, []);
  useEffect(() => {
    if (!j || !["Pending", "Verified"].includes(j.state)) return;
    const timer = setInterval(
      () =>
        api<Job>("status", { id: j.id })
          .then((data) => {
            job(data);
            refresh().catch(message);
          })
          .catch(message),
      8000,
    );
    return () => clearInterval(timer);
  }, [j]);
  async function review() {
    if (!s) return;
    let refund = "";
    if (s.live) {
      const w =
        wallet.current ??
        new NoirZcashWalletAdapter({
          network: "mainnet",
          detectionTimeout: 4000,
        });
      const installed = await w.detect();
      if (!installed && location.hostname === "127.0.0.1") {
        location.replace("http://localhost:" + location.port + "/");
        return;
      }
      if (!installed)
        throw Error(
          "Noir is unavailable on this page. Allow Noir Wallet to access localhost in your browser's extension settings, then refresh.",
        );
      const account = (await w.getAccounts()) ?? (await w.connect());
      if (
        !account?.transparent?.startsWith("t1") ||
        !account.shielded?.startsWith("u1")
      )
        throw Error(
          "Select a Zcash mainnet account in Noir with a Legacy t1 refund address and a shielded u1 address.",
        );
      wallet.current = w;
      refund = account.transparent;
    }
    const order = await api<Job>("quote", {
      zec: s.pilot ? "0.0015" : amount,
      refund,
    });
    setFee("");
    job(order);
    mark(false);
    replay(false);
  }
  async function send() {
    if (!j || !s) return;
    if (!s.live && j.expiry < Date.now() + 30000)
      throw Error("Quote expired. Request another quote.");
    if (s.live) {
      if (!wallet.current || !j.deposit || sent)
        throw Error("Verify your wallet history before continuing.");
      const w = wallet.current;
      if ((await w.getAccounts())?.transparent !== j.refund)
        throw Error("The connected account changed. Request a fresh quote.");
      await capacity(w, j);
      await api("check", { id: j.id });
      mark(true);
      history.replaceState(null, "", "#" + j.id);
      job({ ...j, state: "Pending" });
      try {
        await w.signAndSendTransaction({
          to: j.deposit,
          amount: j.zec,
          fundingSource: "shielded",
        });
      } catch {
        throw Error(
          "Wallet confirmation unavailable. Check your wallet and receipt before sending again.",
        );
      }
    }
    history.replaceState(null, "", "#" + j.id);
    job(await api<Job>("start", { id: j.id }));
    await refresh();
  }
  function reset() {
    history.replaceState(null, "", location.pathname);
    job(undefined);
    mark(false);
    error("");
    replay(false);
    copy(false);
  }
  const progress = s
    ? Math.min(100, (Number(s.total) / Number(s.goal)) * 100)
    : 0;
  const estimate = j
    ? j.state === "Quoted" && !sent
      ? Number(j.net)
      : 0
    : s && !s.live && /^\d{1,4}(\.\d{1,8})?$/.test(amount)
      ? Number(amount) * 800
      : 0;
  const projected =
    s && estimate > 0
      ? Math.min(100 - progress, (estimate / Number(s.goal)) * 100)
      : 0;
  const complete = j?.state === "Credited";
  return (
    <>
      <header>
        <div className="bar">
          <a className="brand" href="/">
            <img alt="" src="/icon.svg" width="34" height="34" />
            ShieldGrant
          </a>
          <div className="nav">
            <button
              aria-label="How it works"
              onClick={() => dialog.current?.showModal()}
            >
              How it works <Info size={16} />
            </button>
            <span className="mode">
              <FlaskConical size={15} />
              {!s ? "Connecting" : s.live ? "Mainnet + testnet" : "Local demo"}
            </span>
          </div>
        </div>
      </header>
      <main>
        <div className="crumb">
          <span>Open-source grants</span>
          <ChevronRight size={14} />
          ShieldGrant
        </div>
        <div className="layout">
          <article>
            <div className="details">
              <h1>
                Fund the Zcash
                <br />
                recovery toolkit
              </h1>
              <p className="lead">
                Help maintainers verify donations when a swap provider leaves
                out the transaction ID.
              </p>
              <Weave funded={progress} preview={projected} />
              <p className="author">
                ShieldGrant v1.1 by sidg2hp · {Math.floor(progress)}% funded{" "}
                {projected > 0 && (
                  <>· {Number(projected.toFixed(2))}% preview</>
                )}
              </p>
              <nav>
                {sections.map((x, i) => (
                  <button
                    key={x}
                    className={tab === i ? "on" : ""}
                    onClick={() => choose(i)}
                  >
                    {x}
                  </button>
                ))}
              </nav>
              {tab === 0 ? (
                <>
                  <h2>What your donation funds</h2>
                  <p>
                    The proposed release adds reusable outage fixtures and a
                    recovery guide. The earlier self-funded pilot is separate.
                  </p>
                  <p>
                    The prototype demonstrates a one-time bonus when the
                    campaign reaches its goal. The bonus uses test tokens with
                    no monetary value.
                  </p>
                </>
              ) : tab === 1 ? (
                <>
                  <h2>What stays private</h2>
                  <p>
                    The campaign never displays your wallet or refund address. A
                    live swap uses a transparent Zcash deposit. The provider
                    sees routing details, and public amounts and timing can link
                    transfers. Use only dedicated demo wallets.
                  </p>
                </>
              ) : (
                <>
                  <h2>How funds are verified</h2>
                  <p>
                    {s?.live
                      ? "A verifier checks the finalized BSC transfer and signs a receipt for the testnet matching contract."
                      : "The local demo simulates the swap and submits a real signed receipt to a disposable local EVM."}{" "}
                    Each payment ID counts once. The verifier is trusted and
                    cannot rule out self-funding.
                  </p>
                  {s && (
                    <>
                      <small>
                        Beneficiary · {s.live ? "BNB mainnet" : "local example"}
                      </small>
                      <code>{s.beneficiary}</code>
                      <small>
                        Matching contract ·{" "}
                        {s.live ? "BNB testnet" : "local EVM"}
                      </small>
                      <code>{s.address}</code>
                    </>
                  )}
                </>
              )}
            </div>
          </article>
          <aside>
            <section>
              <div className="row">
                <span className="active">
                  <i />
                  {s?.paid
                    ? "Goal reached"
                    : s && s.deadline * 1000 < Date.now()
                      ? "Closed"
                      : "Funding open"}
                </span>
                <span className="time">
                  <Clock3 size={15} />
                  {s
                    ? Math.max(
                        0,
                        Math.ceil((s.deadline * 1000 - Date.now()) / 86400000),
                      ) + " days left"
                    : "Loading"}
                </span>
              </div>
              <div className="raised">
                <strong>{s ? "$" + money(s.total) : "…"}</strong> of $
                {s?.goal ?? "…"} goal
              </div>
              <div
                className="track"
                role="progressbar"
                aria-label="Funding progress"
                aria-valuenow={progress}
              >
                <div style={{ width: progress + "%" }} />
              </div>
              <div className="row sub">
                <span>{s?.live ? "Verified USDT" : "Simulated USDT"}</span>
                <b>{Math.floor(progress)}% funded</b>
              </div>
              <div className="bonus">
                <Gift size={23} />
                <div>
                  <b>{s?.bonus ?? "–"} tUSD sponsor bonus</b>
                  <small>
                    {s?.paid
                      ? "Released once · test tokens"
                      : "Unlocks at 100% · test tokens"}
                  </small>
                </div>
                {s?.paid ? <Check size={17} /> : <LockKeyhole size={16} />}
              </div>
              <hr />
              {!j ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(review);
                  }}
                >
                  <label htmlFor="amount">Your donation</label>
                  <div className="input">
                    <input
                      id="amount"
                      inputMode="decimal"
                      pattern="[0-9]{1,4}([.][0-9]{1,8})?"
                      required
                      readOnly={s?.pilot}
                      value={s?.pilot ? "0.0015" : amount}
                      onChange={(e) => change(e.target.value)}
                    />
                    <b>
                      <span className="coin">Z</span>ZEC
                    </b>
                  </div>
                  {s?.live && (
                    <p>
                      NEAR route · {s.mode}. The Zcash deposit and BSC payout
                      remain public.
                    </p>
                  )}
                  {s?.pilot ? (
                    <p>Pilot limit · 0.0015 ZEC plus wallet fees</p>
                  ) : (
                    <div className="amounts">
                      {["0.005", "0.01", "0.0125", "0.025"].map((a) => (
                        <button
                          type="button"
                          key={a}
                          className={a === amount ? "selected" : ""}
                          onClick={() => change(a)}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    disabled={
                      !s ||
                      s.paid ||
                      busy ||
                      s.deadline * 1000 < Date.now() ||
                      !(Number(amount) > 0)
                    }
                    className="primary"
                  >
                    {busy
                      ? "Checking route…"
                      : s?.live
                        ? "Connect NoirWallet"
                        : "Preview donation"}
                    <ArrowRight size={18} />
                  </button>
                  <div className="note">
                    <ShieldCheck size={16} />
                    {s?.live
                      ? "Real funds · review before sending"
                      : "Demo only · no real funds move"}
                  </div>
                </form>
              ) : j.state === "Quoted" && !sent ? (
                <>
                  <h2>Review donation</h2>
                  <p>
                    {j.zec} ZEC → {money(j.net)} USDT
                  </p>
                  <small>
                    {s?.live
                      ? "Minimum " + j.minimum + " USDT. Network fees apply."
                      : "Fixed example rate · 800 USDT per ZEC"}
                  </small>
                  {s?.live && (
                    <>
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            setFee("");
                            setFee(await capacity(wallet.current, j));
                          })
                        }
                      >
                        Check shielded capacity
                      </button>
                      {fee && (
                        <small>
                          Synced · Shielded funds cover this payment. Send-max
                          fee {fee} ZEC. Check the actual fee in Noir.
                        </small>
                      )}
                      <small>
                        NEAR route · {j.mode}
                        {j.mode !== "public"
                          ? " · Confidential swap requested. Only the intermediate swap is private."
                          : ""}
                      </small>
                      <small>Mainnet beneficiary</small>
                      <code>{s.beneficiary}</code>
                      <p>
                        Transparent deposit. Anyone may correlate amounts and
                        timing. Check fees in Noir before signing.
                      </p>
                      <small>Deposit</small>
                      <code>{j.deposit}</code>
                      <small>Refund address</small>
                      <code>{j.refund}</code>
                      <small>
                        Withdrawal fee (USDT base units){" "}
                        {j.withdrawFee ?? "unavailable"} · Refund fee (zatoshi){" "}
                        {j.refundFee ?? "unavailable"}
                      </small>
                    </>
                  )}
                  <small>Expires {new Date(j.expiry).toUTCString()}</small>
                  <button
                    className="primary"
                    disabled={busy || Boolean(s?.live && !fee)}
                    onClick={() => run(send)}
                  >
                    {s?.live ? "Approve in NoirWallet" : "Run demo donation"}
                    <Wallet size={18} />
                  </button>
                  <button className="secondary" disabled={busy} onClick={reset}>
                    Edit amount
                  </button>
                </>
              ) : (
                <>
                  <h2>
                    <FileCheck2 size={21} />
                    {complete
                      ? "Donation verified"
                      : j.state === "Quoted"
                        ? "Check wallet"
                        : j.state}
                  </h2>
                  <p>
                    {j.zec} ZEC · {money(j.net)} USDT{" "}
                    {complete ? "credited" : "quoted"}
                  </p>
                  {complete ? (
                    <small>
                      {s?.paid
                        ? "Sponsor bonus released."
                        : "Your payment counted toward the goal."}{" "}
                      {s?.live ? "Testnet match" : "Local EVM receipt"}
                    </small>
                  ) : (
                    <small>
                      {j.state === "Refunded"
                        ? "Swap refunded. Check your refund address. No match credit was issued."
                        : j.state === "Review"
                          ? (j.reason || "Manual review required") +
                            ". Keep this receipt and do not resend."
                          : j.state === "Verified"
                            ? "Payment confirmed. Waiting for the testnet receipt."
                            : "Waiting for confirmation. Save this private link and avoid sending twice."}
                    </small>
                  )}
                  {j.tx && (
                    <a
                      href={"https://bscscan.com/tx/" + j.tx}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Mainnet payment <ArrowUpRight size={14} />
                    </a>
                  )}
                  {j.relay && s?.live && (
                    <a
                      href={"https://testnet.bscscan.com/tx/" + j.relay}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Testnet receipt <ArrowUpRight size={14} />
                    </a>
                  )}
                  {j.proof && <code>{j.proof}</code>}
                  {complete && !s?.live && (
                    <button
                      className="secondary"
                      disabled={busy || replayed}
                      onClick={() =>
                        run(async () => {
                          replay(
                            (
                              await api<{ rejected: boolean }>("replay", {
                                id: j.id,
                              })
                            ).rejected,
                          );
                          await refresh();
                        })
                      }
                    >
                      <RefreshCw size={15} />
                      {replayed
                        ? "Replay rejected · total unchanged"
                        : "Test duplicate receipt"}
                    </button>
                  )}
                  <button
                    className="secondary"
                    onClick={() =>
                      run(async () => {
                        await navigator.clipboard.writeText(location.href);
                        copy(true);
                      })
                    }
                  >
                    <Copy size={15} />
                    {copied ? "Link copied" : "Copy private receipt link"}
                  </button>
                  <button className="primary" disabled={busy} onClick={reset}>
                    Back to campaign
                  </button>
                </>
              )}
              {err && (
                <div role="alert">
                  {err}
                  <button onClick={() => location.reload()}>Refresh</button>
                </div>
              )}
            </section>
            <button
              className="more"
              onClick={() => dialog.current?.showModal()}
            >
              <Info size={16} />
              How matching works <ChevronDown size={16} />
            </button>
          </aside>
        </div>
      </main>
      <dialog ref={dialog}>
        <div className="row">
          <h2>How ShieldGrant works</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X size={22} />
          </button>
        </div>
        <p>
          {s?.live
            ? "Your wallet sends real ZEC to a transparent swap address. The maintainer receives USDT on BNB Chain. Failed swaps may incur refund fees."
            : "This sandbox simulates the ZEC swap. It uses a local blockchain for signed receipts and matching. Restarting the sandbox resets it."}
        </p>
        <p>
          Once the funding goal is reached, a separate contract releases the
          sponsor’s bonus in test tokens. Each verified payment counts once.
        </p>
        <button className="primary" onClick={() => dialog.current?.close()}>
          Got it <Check size={17} />
        </button>
      </dialog>
    </>
  );
}
