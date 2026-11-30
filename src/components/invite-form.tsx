"use client";
import { FormEvent, useState } from "react";

export function InviteForm() {
  const [fullName,setFullName]=useState("");
  const [email,setEmail]=useState("");
  const [portfolioCode,setPortfolioCode]=useState("BD");
  const [message,setMessage]=useState("");
  const [setupLink,setSetupLink]=useState("");
  const [busy,setBusy]=useState(false);

  async function submit(e:FormEvent){
    e.preventDefault(); setBusy(true); setMessage(""); setSetupLink("");
    const res=await fetch("/api/admin/invite",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fullName,email,role:"vp",portfolioCode})});
    const data=await res.json();
    setMessage(data.message??data.error??"Something went wrong.");
    setSetupLink(data.setupLink??"");
    setBusy(false);
    if(res.ok&&!data.setupLink){setFullName("");setEmail("");}
  }

  return <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
    <label className="block text-sm font-semibold">Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"/></label>
    <label className="block text-sm font-semibold">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"/></label>
    <label className="block text-sm font-semibold">Portfolio<select value={portfolioCode} onChange={e=>setPortfolioCode(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal">{["oGV","iGV","oGTa","BD","MKT","PM"].map(x=><option key={x} value={x}>{x}</option>)}</select></label>
    <button disabled={busy} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy?"Creating invitation…":"Send invitation"}</button>
    {message&&<p role="status" className="text-sm text-slate-600">{message}</p>}
    {setupLink&&<div className="space-y-2"><label className="block text-sm font-semibold">Secure activation link<textarea readOnly value={setupLink} onFocus={e=>e.currentTarget.select()} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" rows={3}/></label><button type="button" onClick={()=>navigator.clipboard.writeText(setupLink)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Copy link</button></div>}
  </form>;
}
