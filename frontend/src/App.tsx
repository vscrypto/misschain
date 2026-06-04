import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "payable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "duration", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "join", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "complete", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "winner", type: "address" }], outputs: [] },
  { name: "getChallenge", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "prize", type: "uint256" }, { name: "endAt", type: "uint256" }, { name: "winner", type: "address" }, { name: "completed", type: "bool" }] },
  { name: "totalChallenges", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getMyCreated", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: "#f43f5e" },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? "#f43f5e" : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: "#f43f5e", color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};
function ChalCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getChallenge", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const [winner, setWinner] = useState("");
  if (!data) return null;
  const [creator, title, description, prize, endAt, cWinner, completed] = data as [string, string, string, bigint, bigint, string, boolean];
  const ended = Date.now() / 1000 >= Number(endAt);
  const isCreator = creator.toLowerCase() === address?.toLowerCase();
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>⚔️ {title}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: completed ? "#1e2533" : ended ? "#f43f5e22" : "#15803d22", color: completed ? "#64748b" : ended ? "#f43f5e" : "#4ade80" }}>{completed ? "Done" : ended ? "Ended" : "Open"}</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{description}</div>
      <div style={{ color: "#f43f5e", fontWeight: 700, marginBottom: 8 }}>Prize: {formatEther(prize)} ETH</div>
      {completed && cWinner !== "0x0000000000000000000000000000000000000000" && <div style={{ fontSize: 12, color: "#4ade80" }}>Winner: {cWinner.slice(0, 16)}...</div>}
      {!completed && !ended && <button style={{ ...s.btn, fontSize: 12, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "join", args: [id] })} disabled={isPending || isLoading}>Join</button>}
      {!completed && isCreator && <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input style={{ ...s.input, marginBottom: 0, flex: 1 }} value={winner} onChange={e => setWinner(e.target.value)} placeholder="Winner address 0x..." />
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "complete", args: [id, winner as `0x${string}`] })} disabled={isPending || isLoading}>Complete</button>
      </div>}
    </div>
  );
}
export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"browse" | "mine" | "create">("browse");
  const [form, setForm] = useState({ title: "", description: "", prize: "0.01", duration: "86400" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myCreated } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyCreated" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalChallenges" });
  const allIds = total ? Array.from({ length: Number(total) }, (_, i) => BigInt(i)) : [];
  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>⚔️ MissChain</div><div style={{ fontSize: 13, color: "#64748b" }}>On-chain challenges • {total?.toString() ?? 0} challenges</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to join or create</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "browse")} onClick={() => setTab("browse")}>Browse</button>
            <button style={s.tab(tab === "mine")} onClick={() => setTab("mine")}>Mine</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create</button>
          </div>
          {tab === "browse" && <div>{allIds.length ? [...allIds].reverse().map(id => <ChalCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No challenges yet</div>}</div>}
          {tab === "mine" && <div>{(myCreated as bigint[])?.length ? (myCreated as bigint[]).map(id => <ChalCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No challenges created</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create Challenge</div>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Code challenge, Design task..." />
              <label style={s.label}>Description</label>
              <input style={s.input} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Challenge details..." />
              <label style={s.label}>Prize (ETH)</label>
              <input type="number" style={s.input} value={form.prize} onChange={e => setForm({ ...form, prize: e.target.value })} step="0.001" />
              <label style={s.label}>Duration (seconds)</label>
              <input type="number" style={s.input} value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} />
              <button style={{ ...s.btn, opacity: isPending || confirming ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.title, form.description, BigInt(form.duration || "86400")], value: parseEther(form.prize || "0") })} disabled={isPending || confirming}>{isPending || confirming ? "Creating..." : "Create ⚔️"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
