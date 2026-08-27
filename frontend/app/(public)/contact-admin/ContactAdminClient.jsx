"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, CircleHelp, FileImage, Loader2, MessageSquare, Send, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import Footer from "@/components/layout/Footer";
import { useAuth } from "@/contexts/AuthContext";
import contactAdminService from "@/lib/services/contactAdminService";

const categories = [
  ["order_issue", "Order Issue"], ["payment_issue", "Payment Issue"], ["delivery", "Delivery"],
  ["account", "Account"], ["product_inquiry", "Product Inquiry"], ["technical_problem", "Technical Problem"], ["other", "Other"],
];
const statusLabels = { open: "Open", in_progress: "In Progress", waiting_for_customer: "Waiting for Customer", resolved: "Resolved", closed: "Closed" };
const statusClasses = { open: "bg-slate-100 text-slate-700", in_progress: "bg-blue-50 text-blue-700", waiting_for_customer: "bg-amber-50 text-amber-700", resolved: "bg-emerald-50 text-emerald-700", closed: "bg-zinc-100 text-zinc-600" };
const formatDate = (value) => value ? new Intl.DateTimeFormat("en-NP", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";
const normalizeTicket = (ticket) => ({
  ...ticket,
  _id: ticket._id || ticket.id,
  messages: ticket.messages?.map((message) => ({
    ...message,
    _id: message._id || message.id,
    attachments: message.attachments?.map((attachment) => ({
      ...attachment,
      _id: attachment._id || attachment.id,
    })),
  })),
});

function StatusBadge({ status }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClasses[status] || statusClasses.open}`}>{statusLabels[status] || status}</span>;
}

function ContactAdminPage() {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", category: "order_issue", message: "" });
  const [errors, setErrors] = useState({});
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [filters, setFilters] = useState({ search: "", status: "", category: "", sortOrder: "desc", page: 1 });
  const [expanded, setExpanded] = useState({});
  const [details, setDetails] = useState({});
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replying, setReplying] = useState({});

  useEffect(() => {
    setForm((current) => ({ ...current, name: user?.name || "", email: user?.email || "", phone: user?.phone || "" }));
  }, [user]);

  const loadTickets = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingTickets(true);
    try {
      const response = await contactAdminService.getContactAdminRequests(filters);
      setTickets((response.data || []).map(normalizeTicket));
      setPagination(response.pagination || null);
    } catch {
      toast.error("Unable to load your support requests.");
    } finally { setLoadingTickets(false); }
  }, [filters, isAuthenticated]);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const setField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };
  const validate = () => {
    const next = {};
    if (!form.subject.trim()) next.subject = "Tell us briefly what you need help with.";
    if (!form.category) next.category = "Choose a category.";
    if (!form.message.trim()) next.message = "Please describe the issue.";
    if (form.message.length > 4000) next.message = "Message must be 4,000 characters or fewer.";
    setErrors(next); return !Object.keys(next).length;
  };
  const submit = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) return openAuthModal("login");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const attachments = attachment ? [await contactAdminService.uploadAttachment(attachment)] : [];
      await contactAdminService.createContactAdmin({ subject: form.subject, category: form.category, message: form.message, phone: form.phone, attachments });
      toast.success("Your support request has been submitted successfully.");
      setForm((current) => ({ ...current, subject: "", category: "order_issue", message: "" }));
      setAttachment(null);
      setFilters((current) => ({ ...current, page: 1, sortOrder: "desc" }));
      await loadTickets();
    } catch (error) { toast.error(error.response?.data?.error?.message || "Unable to submit your request."); }
    finally { setSubmitting(false); }
  };
  const toggleTicket = async (id) => {
    const isOpen = expanded[id];
    setExpanded((current) => ({ ...current, [id]: !isOpen }));
    if (!isOpen && !details[id]) {
      try { const response = await contactAdminService.getContactAdminById(id); setDetails((current) => ({ ...current, [id]: normalizeTicket(response.data) })); }
      catch { toast.error("Unable to load this conversation."); }
    }
  };
  const sendReply = async (ticket) => {
    const ticketId = ticket.id || ticket._id;
    if (!ticketId) return toast.error("This support request could not be identified.");
    const message = replyDrafts[ticketId]?.trim();
    if (!message) return;
    setReplying((current) => ({ ...current, [ticketId]: true }));
    try {
      const response = await contactAdminService.replyToTicket(ticketId, { message });
      setDetails((current) => ({ ...current, [ticketId]: normalizeTicket(response.data) }));
      setReplyDrafts((current) => ({ ...current, [ticketId]: "" }));
      await loadTickets();
    } catch (error) { toast.error(error.response?.data?.error?.message || "Unable to send reply."); }
    finally { setReplying((current) => ({ ...current, [ticketId]: false })); }
  };
  const requestCount = useMemo(() => pagination?.totalRecords || 0, [pagination]);

  return <div className="min-h-screen bg-slate-50 text-slate-900"><ProductDetailHeader mobileBottomNavOnly />
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <section className="mb-8 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div><p className="mb-1 text-sm font-medium text-slate-500">Nasa E-Commerse Support</p><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Contact Support</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Need help with an order, payment or account? Send us a message and our support team will get back to you.</p></div>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 sm:h-14 sm:w-14 sm:rounded-2xl"><CircleHelp aria-hidden="true" className="h-6 w-6 sm:h-7 sm:w-7" /></div>
      </section>
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-slate-700" /><h2 className="font-semibold">Before you send a request</h2></div><ul className="mt-5 space-y-3 text-sm leading-6 text-slate-600"><li>Include an order number in your message when it is relevant.</li><li>Do not send passwords, card details, or OTP codes.</li><li>We will update the request here when there is a response.</li></ul></aside>
        <form noValidate onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="mb-6"><h2 className="text-xl font-semibold">Send a support request</h2><p className="mt-1 text-sm text-slate-500">Fields marked <span aria-hidden="true">*</span> are required.</p></div>
          <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Name<input value={form.name} readOnly className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-600" /></label><label className="text-sm font-medium text-slate-700">Email<input value={form.email} readOnly className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-600" /></label></div>
          <label className="mt-4 block text-sm font-medium text-slate-700">Phone <span className="font-normal text-slate-400">(optional)</span><input name="phone" value={form.phone} onChange={setField} inputMode="tel" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200" /></label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Subject <span className="text-rose-600">*</span><input name="subject" value={form.subject} onChange={setField} maxLength={180} aria-invalid={Boolean(errors.subject)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200" placeholder="What can we help with?" />{errors.subject && <span className="mt-1 block text-xs text-rose-700">{errors.subject}</span>}</label><label className="text-sm font-medium text-slate-700">Category <span className="text-rose-600">*</span><select name="category" value={form.category} onChange={setField} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200">{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
          <label className="mt-4 block text-sm font-medium text-slate-700">Message <span className="text-rose-600">*</span><textarea name="message" value={form.message} onChange={setField} rows={7} maxLength={4000} aria-invalid={Boolean(errors.message)} className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200" placeholder="Tell us what happened and how we can help." /> <span className="mt-1 flex justify-between text-xs text-slate-500"><span>{errors.message || ""}</span><span>{form.message.length}/4000</span></span></label>
          <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-600 hover:border-slate-500"><FileImage className="h-5 w-5" /><span>{attachment ? attachment.name : "Attach image (optional)"}</span><input type="file" accept="image/*" className="sr-only" onChange={(event) => setAttachment(event.target.files?.[0] || null)} /></label>
          <button type="submit" disabled={submitting} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">{submitting && <Loader2 className="h-4 w-4 animate-spin" />}{submitting ? "Submitting request…" : "Submit support request"}</button>
        </form>
      </section>
      <section className="mt-10" aria-labelledby="support-requests"><div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between"><div><h2 id="support-requests" className="text-2xl font-semibold">My Support Requests</h2><p className="mt-1 text-sm text-slate-500">{requestCount ? `${requestCount} request${requestCount === 1 ? "" : "s"} submitted` : "Track replies and updates from support."}</p></div><div className="grid gap-2 sm:grid-cols-3"><input value={filters.search} onChange={(e) => setFilters((c) => ({ ...c, search: e.target.value, page: 1 }))} placeholder="Search requests" aria-label="Search support requests" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /><select value={filters.status} onChange={(e) => setFilters((c) => ({ ...c, status: e.target.value, page: 1 }))} aria-label="Filter by status" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="">All statuses</option>{Object.entries(statusLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select><select value={filters.sortOrder} onChange={(e) => setFilters((c) => ({ ...c, sortOrder: e.target.value, page: 1 }))} aria-label="Sort support requests" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="desc">Newest</option><option value="asc">Oldest</option></select></div></div>
        {!isAuthenticated ? <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center"><MessageSquare className="mx-auto h-8 w-8 text-slate-400" /><p className="mt-3 text-sm text-slate-600">Sign in to submit and track support requests.</p><button onClick={() => openAuthModal("login")} className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">Sign in</button></div> : loadingTickets ? <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-slate-500" /></div> : tickets.length === 0 ? <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><MessageSquare className="mx-auto h-9 w-9 text-slate-400" /><h3 className="mt-3 font-medium">You haven&apos;t contacted support yet.</h3><p className="mt-1 text-sm text-slate-500">Create your first support request using the form above.</p></div> : <div className="mt-6 space-y-3">{tickets.map((ticket) => { const detail = details[ticket._id]; const canReply = ["open", "waiting_for_customer"].includes(ticket.status); return <article key={ticket._id} className="rounded-xl border border-slate-200 bg-white shadow-sm"><button type="button" onClick={() => toggleTicket(ticket._id)} aria-expanded={Boolean(expanded[ticket._id])} className="flex w-full items-start gap-4 p-5 text-left"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-slate-500">{ticket.ticketNumber}</span><StatusBadge status={ticket.status} /></div><h3 className="mt-2 truncate font-semibold text-slate-900">{ticket.subject}</h3><p className="mt-1 text-sm text-slate-500">{categories.find(([key]) => key === ticket.category)?.[1] || ticket.category} · Submitted {formatDate(ticket.createdAt)}</p></div><div className="hidden text-right text-xs text-slate-500 sm:block"><p>{ticket.adminReplyCount || 0} admin repl{ticket.adminReplyCount === 1 ? "y" : "ies"}</p><p className="mt-1">Updated {formatDate(ticket.updatedAt)}</p></div><ChevronDown className={`mt-1 h-5 w-5 shrink-0 text-slate-400 transition ${expanded[ticket._id] ? "rotate-180" : ""}`} /></button>{expanded[ticket._id] && <div className="border-t border-slate-100 p-5">{!detail ? <Loader2 className="h-5 w-5 animate-spin text-slate-500" /> : <><div className="space-y-4">{detail.messages?.filter((message) => !message.internal).map((message) => <div key={message._id} className={`max-w-3xl rounded-xl px-4 py-3 text-sm ${message.authorRole === "admin" ? "bg-slate-100" : "ml-auto bg-slate-900 text-white"}`}><div className="mb-1 text-xs font-medium opacity-70">{message.authorRole === "admin" ? "Support team" : "You"} · {formatDate(message.createdAt)}</div><p className="whitespace-pre-wrap">{message.body}</p>{message.attachments?.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{message.attachments.map((file) => <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="text-xs underline">{file.name}</a>)}</div>}</div>)}</div><div className="mt-5 grid gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:grid-cols-3"><span>Created {formatDate(detail.createdAt)}</span><span>Updated {formatDate(detail.updatedAt)}</span><span>Resolved {formatDate(detail.resolvedAt)}</span></div>{canReply ? <div className="mt-5"><label className="sr-only" htmlFor={`reply-${ticket._id}`}>Reply to {ticket.ticketNumber}</label><textarea id={`reply-${ticket._id}`} value={replyDrafts[ticket._id] || ""} onChange={(e) => setReplyDrafts((c) => ({ ...c, [ticket._id]: e.target.value }))} rows={3} maxLength={4000} placeholder="Add a reply" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /><button disabled={replying[ticket._id]} onClick={() => sendReply(ticket)} className="mt-2 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"><Send className="h-4 w-4" />{replying[ticket._id] ? "Sending…" : "Send reply"}</button></div> : <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Replies are unavailable while this ticket is {statusLabels[ticket.status]?.toLowerCase()}.</p>}</>}</div>}</article>; })}</div>}</section>
    </main><Footer /></div>;
}

export default ContactAdminPage;
