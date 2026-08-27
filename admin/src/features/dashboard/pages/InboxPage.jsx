import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Mail,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  UserRound,
} from "lucide-react";
import contactAdminService from "@/services/contactAdminService";
import { Button } from "@/components/ui/button";

const STATUS_OPTIONS = [
  ["open", "Open"],
  ["in_progress", "In progress"],
  ["waiting_for_customer", "Waiting for customer"],
  ["resolved", "Resolved"],
  ["closed", "Closed"],
];

const CATEGORY_OPTIONS = [
  ["order_issue", "Order issue"],
  ["payment_issue", "Payment issue"],
  ["delivery", "Delivery"],
  ["account", "Account"],
  ["product_inquiry", "Product inquiry"],
  ["technical_problem", "Technical problem"],
  ["other", "Other"],
];
const EMPTY_TICKETS = [];

const labelFor = (values, value) => values.find(([id]) => id === value)?.[1] || value?.replaceAll("_", " ") || "—";
const formatDate = (value, withTime = false) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(new Date(value));
};

const statusClass = (status) => ({
  open: "border-sky-200 bg-sky-50 text-sky-800",
  in_progress: "border-amber-200 bg-amber-50 text-amber-800",
  waiting_for_customer: "border-violet-200 bg-violet-50 text-violet-800",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  closed: "border-slate-200 bg-slate-100 text-slate-700",
}[status] || "border-slate-200 bg-slate-100 text-slate-700");

const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}>
    {labelFor(STATUS_OPTIONS, status)}
  </span>
);

const TicketListItem = ({ ticket, selected, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className={`w-full border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900 ${selected ? "bg-slate-50 shadow-[inset_3px_0_0_0_#0f172a]" : "bg-white"}`}
    aria-pressed={selected}
  >
    <div className="mb-2 flex items-start justify-between gap-3">
      <span className="font-mono text-xs font-semibold text-slate-500">{ticket.ticketNumber || "Support request"}</span>
      <span className="shrink-0 text-xs text-slate-500">{formatDate(ticket.lastMessageAt || ticket.updatedAt)}</span>
    </div>
    <div className="flex items-start gap-2">
      {["open", "in_progress"].includes(ticket.status) && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-900" aria-label="Needs attention" />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{ticket.subject}</p>
        <p className="mt-1 truncate text-sm text-slate-600">{ticket.customerSnapshot?.name || "Customer"} · {labelFor(CATEGORY_OPTIONS, ticket.category)}</p>
      </div>
    </div>
  </button>
);

const InboxPage = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc");
  const [selectedId, setSelectedId] = useState(null);
  const [reply, setReply] = useState("");
  const [internal, setInternal] = useState(false);

  const ticketQuery = useQuery({
    queryKey: ["admin-support-tickets", page, search, status, category, sortOrder],
    queryFn: async () => {
      const response = await contactAdminService.getContactAdminRequests({
        page,
        size: 15,
        search,
        status: status === "all" ? "" : status,
        category: category === "all" ? "" : category,
        sortOrder,
      });
      return { tickets: response.data || [], pagination: response.pagination || {} };
    },
    staleTime: 30_000,
  });

  const detailQuery = useQuery({
    queryKey: ["admin-support-ticket", selectedId],
    queryFn: async () => (await contactAdminService.getContactAdminById(selectedId)).data,
    enabled: Boolean(selectedId),
  });

  const assigneesQuery = useQuery({
    queryKey: ["support-assignees"],
    queryFn: async () => (await contactAdminService.getAssignees()).data || [],
    staleTime: 300_000,
  });

  const refreshTickets = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-support-tickets"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-support-ticket", selectedId] }),
    ]);
  };

  const replyMutation = useMutation({
    mutationFn: () => contactAdminService.replyToTicket(selectedId, reply.trim(), { internal }),
    onSuccess: async () => {
      setReply("");
      setInternal(false);
      toast.success(internal ? "Internal note added" : "Reply sent to customer");
      await refreshTickets();
    },
    onError: () => toast.error("Could not send the reply. Please try again."),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, payload }) => contactAdminService.updateContactAdminStatus(id, payload),
    onSuccess: async () => {
      toast.success("Ticket updated");
      await refreshTickets();
    },
    onError: () => toast.error("Could not update this ticket."),
  });

  const tickets = ticketQuery.data?.tickets || EMPTY_TICKETS;
  const pagination = ticketQuery.data?.pagination || {};
  const selectedTicket = detailQuery.data;
  const isReplying = replyMutation.isPending || replyMutation.isLoading;
  const isUpdating = statusMutation.isPending || statusMutation.isLoading;
  const statusCounts = useMemo(() => {
    const counts = { open: 0, in_progress: 0, waiting_for_customer: 0, resolved: 0 };
    tickets.forEach((ticket) => { if (ticket.status in counts) counts[ticket.status] += 1; });
    return counts;
  }, [tickets]);

  const resetPage = (update) => {
    update();
    setPage(1);
  };

  return (
    <main className="mx-auto max-w-[1600px] space-y-6 p-4 md:p-6">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">Customer support</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Support requests</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Review customer conversations, respond with context, and keep every request moving to resolution.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Tickets on this page">
          {[["Open", statusCounts.open], ["In progress", statusCounts.in_progress], ["Waiting", statusCounts.waiting_for_customer], ["Resolved", statusCounts.resolved]].map(([name, count]) => (
            <div key={name} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-center shadow-sm">
              <p className="text-lg font-semibold text-slate-950">{count}</p><p className="text-xs text-slate-500">{name}</p>
            </div>
          ))}
        </div>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 lg:grid-cols-[minmax(250px,1fr)_180px_180px_150px]">
          <label className="relative block"><span className="sr-only">Search support requests</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => resetPage(() => setSearch(event.target.value))} className="h-10 w-full rounded-md border border-slate-300 pl-9 pr-3 text-sm outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200" placeholder="Search ticket, customer or subject" /></label>
          <label><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => resetPage(() => setStatus(event.target.value))} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200"><option value="all">All statuses</option>{STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label><span className="sr-only">Filter by category</span><select value={category} onChange={(event) => resetPage(() => setCategory(event.target.value))} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200"><option value="all">All categories</option>{CATEGORY_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label><span className="sr-only">Sort requests</span><select value={sortOrder} onChange={(event) => resetPage(() => setSortOrder(event.target.value))} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200"><option value="desc">Newest first</option><option value="asc">Oldest first</option></select></label>
        </div>

        <div className="grid min-h-[620px] lg:grid-cols-[380px_minmax(0,1fr)]">
          <aside className="max-h-[720px] overflow-y-auto border-b border-slate-200 lg:border-b-0 lg:border-r">
            {ticketQuery.isLoading ? <p className="p-6 text-sm text-slate-500">Loading support requests…</p> : null}
            {ticketQuery.isError ? <p className="p-6 text-sm text-red-700">Unable to load tickets. Refresh and try again.</p> : null}
            {!ticketQuery.isLoading && !tickets.length ? <div className="p-8 text-center"><MessageSquare className="mx-auto h-7 w-7 text-slate-400" /><p className="mt-3 text-sm font-medium text-slate-700">No support requests found</p><p className="mt-1 text-sm text-slate-500">Try clearing or changing the filters.</p></div> : null}
            {tickets.map((ticket) => <TicketListItem key={ticket.id} ticket={ticket} selected={selectedId === ticket.id} onOpen={() => setSelectedId(ticket.id)} />)}
            {pagination.totalPages > 1 && <div className="flex items-center justify-between border-t border-slate-200 p-3"><span className="text-xs text-slate-500">Page {pagination.page || page} of {pagination.totalPages}</span><div className="flex gap-1"><Button type="button" size="icon" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button><Button type="button" size="icon" variant="outline" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button></div></div>}
          </aside>

          {!selectedId ? <div className="flex min-h-[460px] flex-col items-center justify-center p-8 text-center"><MessageSquare className="h-10 w-10 text-slate-300" /><h2 className="mt-4 text-base font-semibold text-slate-800">Select a support request</h2><p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">Choose a request to view the full conversation and take action.</p></div> : null}
          {selectedId && detailQuery.isLoading ? <div className="flex items-center justify-center text-sm text-slate-500">Loading conversation…</div> : null}
          {selectedId && detailQuery.isError ? <div className="p-8 text-sm text-red-700">Unable to load this support request.</div> : null}
          {selectedTicket ? <section className="flex min-w-0 flex-col">
            <div className="border-b border-slate-200 p-5">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div><div className="mb-2 flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-semibold text-slate-500">{selectedTicket.ticketNumber}</span><StatusBadge status={selectedTicket.status} /><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{labelFor(CATEGORY_OPTIONS, selectedTicket.category)}</span></div><h2 className="text-lg font-semibold text-slate-950">{selectedTicket.subject}</h2><p className="mt-1 text-sm text-slate-600">Created {formatDate(selectedTicket.createdAt, true)} · Last activity {formatDate(selectedTicket.lastMessageAt || selectedTicket.updatedAt, true)}</p></div>
                <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => statusMutation.mutate({ id: selectedTicket.id, payload: { status: "resolved" } })} disabled={isUpdating || selectedTicket.status === "resolved"}><CheckCircle2 className="mr-2 h-4 w-4" />Resolve</Button><Button type="button" variant="outline" onClick={() => statusMutation.mutate({ id: selectedTicket.id, payload: { status: "closed" } })} disabled={isUpdating || selectedTicket.status === "closed"}>Close</Button></div>
              </div>
              <div className="mt-5 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2 xl:grid-cols-4"><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Customer</p><p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800"><UserRound className="h-3.5 w-3.5" />{selectedTicket.customerSnapshot?.name || "—"}</p></div><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Contact</p><p className="mt-1 break-all text-sm text-slate-700">{selectedTicket.customerSnapshot?.email || "—"}</p><p className="mt-0.5 text-sm text-slate-700">{selectedTicket.customerSnapshot?.phone || "No phone"}</p></div><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Assigned staff</p><select value={selectedTicket.assignedAdmin?.id || ""} onChange={(event) => statusMutation.mutate({ id: selectedTicket.id, payload: { assignedAdmin: event.target.value || null } })} disabled={isUpdating} className="mt-1 h-8 w-full rounded border border-slate-300 bg-white px-2 text-sm"><option value="">Unassigned</option>{(assigneesQuery.data || []).map((admin) => <option key={admin.id} value={admin.id}>{admin.name || admin.email}</option>)}</select></div><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Internal priority</p><p className="mt-1 text-sm font-medium capitalize text-slate-700">{selectedTicket.priority || "Normal"}</p><p className="mt-0.5 text-xs text-slate-500">No customer visibility</p></div></div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-5">
              {[...(selectedTicket.messages || [])].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map((message) => <article key={message.id} className={`max-w-3xl rounded-lg border p-4 shadow-sm ${message.internal ? "border-amber-200 bg-amber-50" : message.authorRole === "admin" ? "ml-auto border-slate-200 bg-white" : "border-slate-200 bg-white"}`}><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-800">{message.internal ? "Internal note" : message.authorRole === "admin" ? "Support team" : selectedTicket.customerSnapshot?.name || "Customer"}</span><span className="flex items-center gap-1 text-xs text-slate-500"><Clock3 className="h-3.5 w-3.5" />{formatDate(message.createdAt, true)}</span></div><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{message.body}</p>{message.attachments?.length ? <div className="mt-3 flex flex-wrap gap-2">{message.attachments.map((file) => <a key={file.id || file.url} href={file.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"><Paperclip className="h-3.5 w-3.5" />{file.name}</a>)}</div> : null}</article>)}
              {selectedTicket.resolvedAt || selectedTicket.closedAt ? <div className="flex items-center gap-2 py-1 text-xs text-slate-500"><span className="h-px flex-1 bg-slate-200" />{selectedTicket.closedAt ? `Closed ${formatDate(selectedTicket.closedAt, true)}` : `Resolved ${formatDate(selectedTicket.resolvedAt, true)}`}<span className="h-px flex-1 bg-slate-200" /></div> : null}
            </div>

            <form onSubmit={(event) => { event.preventDefault(); if (reply.trim()) replyMutation.mutate(); }} className="border-t border-slate-200 bg-white p-5"><label htmlFor="support-reply" className="mb-2 block text-sm font-semibold text-slate-800">Reply to customer</label><textarea id="support-reply" value={reply} onChange={(event) => setReply(event.target.value)} maxLength={4000} rows={4} className="w-full resize-y rounded-lg border border-slate-300 p-3 text-sm outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200" placeholder={selectedTicket.status === "closed" ? "You can add an internal note, but this request is closed." : "Write a clear, helpful reply…"} /><div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />Internal note (not visible to customer)</label><Button type="submit" disabled={!reply.trim() || isReplying}>{isReplying ? "Sending…" : <><Send className="mr-2 h-4 w-4" />{internal ? "Add internal note" : "Send reply"}</>}</Button></div></form>
          </section> : null}
        </div>
      </section>
    </main>
  );
};

export default InboxPage;
