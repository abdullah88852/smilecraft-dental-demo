"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CreditCard,
  Edit3,
  Eye,
  FileDown,
  History,
  IndianRupee,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { AdminDashboardSnapshot, DbPaymentRecord } from "./adminTypes";

const PAYMENT_STATUS_LABEL: Record<DbPaymentRecord["payment_status"], string> = {
  UNPAID: "Unpaid",
  PARTIAL: "Partially Paid",
  PAID: "Paid",
  REFUNDED: "Refunded",
};

const PAYMENT_STATUS_BADGE: Record<DbPaymentRecord["payment_status"], string> = {
  UNPAID: "bg-slate-100 text-slate-700 border-slate-200",
  PARTIAL: "bg-amber-50 text-amber-800 border-amber-200",
  PAID: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REFUNDED: "bg-rose-50 text-rose-800 border-rose-200",
};

export function AdminPaymentsModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const configuredFee = data.clinicConfig?.configured_consultation_fee;
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [apptId, setApptId] = useState(data.appointments[0]?.id || "");
  const [totalAmount, setTotalAmount] = useState(
    configuredFee !== null && configuredFee !== undefined
      ? String(configuredFee)
      : "0"
  );
  const [amountPaid, setAmountPaid] = useState("0");
  const [refundedAmount, setRefundedAmount] = useState("0");
  const [method, setMethod] = useState<"Cash" | "UPI" | "Card" | "Other">("UPI");
  const [status, setStatus] = useState<"UNPAID" | "PARTIAL" | "PAID" | "REFUNDED">("PAID");
  const [paymentDate, setPaymentDate] = useState(data.todayIst);
  const [receiptNumber, setReceiptNumber] = useState("");
  const [refNo, setRefNo] = useState("");
  const [notes, setNotes] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"records" | "reports" | "history">("records");

  const selectedAppt = data.appointments.find((a) => a.id === apptId);
  const numericTotal = Number(totalAmount || 0);
  const numericPaid = Number(amountPaid || 0);
  const computedBalance = Math.max(numericTotal - numericPaid, 0);

  const resetForm = () => {
    setEditingPaymentId(null);
    setTotalAmount(
      configuredFee !== null && configuredFee !== undefined
        ? String(configuredFee)
        : "0"
    );
    setAmountPaid("0");
    setRefundedAmount("0");
    setMethod("UPI");
    setStatus("PAID");
    setPaymentDate(data.todayIst);
    setReceiptNumber("");
    setRefNo("");
    setNotes("");
    setAdjustmentReason("");
  };

  const loadForAdjustment = (pay: DbPaymentRecord) => {
    setEditingPaymentId(pay.id);
    setApptId(pay.appointment_id);
    setTotalAmount(String(pay.total_amount));
    setAmountPaid(String(pay.amount_paid));
    setRefundedAmount(String(pay.refunded_amount ?? 0));
    setMethod((pay.payment_method as "Cash" | "UPI" | "Card" | "Other") || "UPI");
    setStatus(pay.payment_status);
    setPaymentDate(
      pay.payment_date ? pay.payment_date.slice(0, 10) : data.todayIst
    );
    setReceiptNumber(pay.receipt_number || "");
    setRefNo(pay.reference_number || "");
    setNotes(pay.notes || "");
    setAdjustmentReason("");
    setViewMode("records");
  };

  const handleSavePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!apptId || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: editingPaymentId || undefined,
          appointmentId: apptId,
          totalAmount: Number(totalAmount),
          amountPaid: Number(amountPaid),
          refundedAmount: Number(refundedAmount),
          paymentMethod: status === "UNPAID" ? null : method,
          paymentStatus: status,
          paymentDate: status === "UNPAID" ? null : paymentDate,
          receiptNumber: receiptNumber.trim(),
          referenceNumber: refNo.trim(),
          notes: notes.trim(),
          isAdjustment: Boolean(editingPaymentId),
          adjustmentReason: adjustmentReason.trim(),
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        onNotify(j.error || "Failed to save payment record.", true);
        return;
      }
      onNotify(
        editingPaymentId
          ? `Audited adjustment saved (${j.payment?.receipt_number || "Updated"}).`
          : `Pay-at-Clinic record saved (${j.payment?.receipt_number || j.payment?.payment_status}).`
      );
      resetForm();
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const filteredPayments = data.payments.filter((p) => {
    if (statusFilter !== "ALL" && p.payment_status !== statusFilter) return false;
    if (methodFilter !== "ALL" && (p.payment_method || "NONE") !== methodFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${p.appointment?.booking_ref || ""} ${p.patient?.full_name || ""} ${
        p.patient?.mobile_e164 || ""
      } ${p.receipt_number || ""} ${p.reference_number || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const rep = data.paymentReports;

  return (
    <div className="space-y-5">
      {/* Pay at Clinic Independence Rule Notice */}
      <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 text-xs text-teal-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CreditCard className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
          <span>
            <strong>PAY AT CLINIC ONLY:</strong> Online checkout / Razorpay is{" "}
            <strong>disabled</strong>. Appointment confirmation and payment status remain
            strictly independent. Consultation fee:{" "}
            <strong>
              {configuredFee !== null && configuredFee !== undefined
                ? `INR ${Number(configuredFee).toFixed(2)} (Clinic Configured)`
                : "Not pre-configured (set in Clinic Settings or enter at reception)"}
            </strong>
            .
          </span>
        </div>

        <div className="flex gap-1.5 shrink-0">
          {(
            [
              { id: "records", label: "Records & Receipts" },
              { id: "reports", label: "Financial Reports" },
              { id: "history", label: `Audit History (${(data.paymentHistory ?? []).length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setViewMode(t.id)}
              className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition-colors ${
                viewMode === t.id
                  ? "bg-navy-900 text-white"
                  : "bg-white border border-teal-200 text-navy-900 hover:bg-teal-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live DB KPI Summary Strip */}
      {rep && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Collected Today (IST)
            </p>
            <p className="text-xl font-extrabold text-emerald-700 mt-1">
              ₹{rep.collectedToday.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Outstanding Balances
            </p>
            <p className="text-xl font-extrabold text-amber-700 mt-1">
              ₹{rep.outstandingTotal.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Paid Visits
            </p>
            <p className="text-xl font-extrabold text-navy-900 mt-1">
              {rep.paidCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Unpaid / Partial
            </p>
            <p className="text-xl font-extrabold text-navy-900 mt-1">
              {rep.unpaidCount} / {rep.partialCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Net Collected
            </p>
            <p className="text-xl font-extrabold text-teal-700 mt-1">
              ₹{rep.totalNetCollected.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* VIEW 1: Record / Adjust Payment & Receipt Table */}
      {viewMode === "records" && (
        <>
          <form
            onSubmit={handleSavePayment}
            className={`rounded-2xl bg-white border p-5 space-y-4 text-xs ${
              editingPaymentId ? "border-amber-400 ring-2 ring-amber-100" : "border-slate-200"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy-900 flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-teal-600" />
                <span>
                  {editingPaymentId
                    ? "Authorised Payment Adjustment (Audit Logged)"
                    : "Record Pay-at-Clinic Consultation Payment"}
                </span>
              </h2>
              {editingPaymentId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                >
                  Cancel Adjustment
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="lg:col-span-2">
                <label className="block font-bold text-navy-900 mb-1">
                  Appointment &amp; Patient Reference *
                </label>
                <select
                  value={apptId}
                  onChange={(e) => setApptId(e.target.value)}
                  disabled={Boolean(editingPaymentId)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900"
                >
                  {data.appointments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.booking_ref} — {a.patient?.full_name} ({a.patient?.mobile_e164}) [{a.status}]
                    </option>
                  ))}
                </select>
                {selectedAppt && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Patient: <strong>{selectedAppt.patient?.full_name}</strong> • Appointment Status:{" "}
                    <strong>{selectedAppt.status}</strong> (independent of billing)
                  </p>
                )}
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Clinic Fee (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Amount Received (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <p className="text-[11px] font-semibold text-amber-800 mt-1">
                  Outstanding Balance: ₹{computedBalance.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Payment Status *
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED")
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  <option value="UNPAID">Unpaid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="PAID">Paid</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Payment Method
                </label>
                <select
                  value={method}
                  disabled={status === "UNPAID"}
                  onChange={(e) =>
                    setMethod(e.target.value as "Cash" | "UPI" | "Card" | "Other")
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Other">Other Authorised Method</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Payment Date (IST)
                </label>
                <input
                  type="date"
                  disabled={status === "UNPAID"}
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Receipt # (Auto if blank)
                </label>
                <input
                  type="text"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  placeholder="RCPT-2026-..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">
                  Txn / Desk Ref (Optional)
                </label>
                <input
                  type="text"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  placeholder="UPI/Card/Desk ref"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            {status === "REFUNDED" && (
              <div className="max-w-xs">
                <label className="block font-bold text-rose-800 mb-1">
                  Refunded Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={refundedAmount}
                  onChange={(e) => setRefundedAmount(e.target.value)}
                  className="w-full rounded-xl border border-rose-300 px-3 py-2"
                />
              </div>
            )}

            {editingPaymentId ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1.5">
                <label className="block font-bold text-amber-950">
                  Authorised Adjustment Audit Reason (Required) *
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="Explain fee correction, partial settlement, or refund reason..."
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-navy-900"
                />
              </div>
            ) : (
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional desk billing note (never enter card numbers or UPI PINs)..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? "Saving..."
                : editingPaymentId
                ? "Commit Audited Adjustment"
                : "Record Pay-at-Clinic Payment"}
            </button>
          </form>

          {/* Search & Filters */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row gap-2.5 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search receipt #, booking ref, patient name, +91 mobile..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            >
              <option value="ALL">Status: All</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIAL">Partially Paid</option>
              <option value="PAID">Paid</option>
              <option value="REFUNDED">Refunded</option>
            </select>
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            >
              <option value="ALL">Method: All</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
              <option value="Other">Other</option>
              <option value="NONE">Pending</option>
            </select>
          </div>

          {/* Payment Records & Receipts List */}
          <div className="space-y-2.5">
            {filteredPayments.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                No payment records match the current filters.
              </div>
            ) : (
              filteredPayments.map((pay) => {
                const canIssueReceipt =
                  pay.payment_status !== "UNPAID" || Number(pay.amount_paid) > 0;
                return (
                  <div
                    key={pay.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold px-2 py-0.5 rounded bg-navy-900 text-white text-[11px]">
                          {pay.receipt_number || "No Receipt Yet"}
                        </span>
                        <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-navy-900 text-[11px]">
                          {pay.appointment?.booking_ref || "Visit"}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold border text-[11px] ${PAYMENT_STATUS_BADGE[pay.payment_status]}`}
                        >
                          {PAYMENT_STATUS_LABEL[pay.payment_status]}
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold">
                          Appt Status: {pay.appointment?.status || "-"}
                        </span>
                      </div>
                      <p className="font-extrabold text-navy-900 text-sm">
                        {pay.patient?.full_name} ({pay.patient?.mobile_e164})
                      </p>
                      <p className="text-slate-600">
                        Fee: <strong>₹{Number(pay.total_amount).toFixed(2)}</strong> • Paid:{" "}
                        <strong className="text-emerald-700">
                          ₹{Number(pay.amount_paid).toFixed(2)}
                        </strong>{" "}
                        • Balance:{" "}
                        <strong className="text-amber-800">
                          ₹{Number(pay.outstanding_balance ?? 0).toFixed(2)}
                        </strong>
                        {Number(pay.refunded_amount) > 0 && (
                          <span className="text-rose-700">
                            {" "}
                            • Refunded: ₹{Number(pay.refunded_amount).toFixed(2)}
                          </span>
                        )}{" "}
                        • Method: <strong>{pay.payment_method || "Pending"}</strong>
                        {pay.payment_date
                          ? ` • Date: ${pay.payment_date.slice(0, 10)}`
                          : ""}
                      </p>
                      {pay.adjustment_reason && (
                        <p className="text-[11px] text-amber-800 font-semibold">
                          Audit Adjustment Note: {pay.adjustment_reason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadForAdjustment(pay)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 font-bold text-navy-900 hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-teal-600" />
                        <span>Adjust Payment</span>
                      </button>
                      {canIssueReceipt ? (
                        <>
                          <a
                            href={`/api/admin/payments/${pay.id}/receipt?view=1`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 font-bold text-teal-900 hover:bg-teal-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Receipt</span>
                          </a>
                          <a
                            href={`/api/admin/payments/${pay.id}/receipt`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700"
                          >
                            <FileDown className="w-3.5 h-3.5 text-teal-300" />
                            <span>Download Receipt PDF</span>
                          </a>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 font-semibold">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Receipt after payment</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* VIEW 2: Database-Calculated Payment Reports */}
      {viewMode === "reports" && rep && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-navy-900">
              Payment-Method Breakdown (Computed from DB)
            </h3>
            <div className="space-y-2">
              {rep.methodBreakdown.map((m) => (
                <div
                  key={m.method}
                  className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5"
                >
                  <div>
                    <p className="font-bold text-navy-900">{m.method}</p>
                    <p className="text-[11px] text-slate-500">{m.count} transactions</p>
                  </div>
                  <strong className="text-sm text-teal-800">
                    ₹{m.amount.toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-navy-900">
              Date-Wise Collection Report (Asia/Kolkata)
            </h3>
            {rep.dailyReport.length === 0 ? (
              <p className="text-slate-500 py-8 text-center">
                No collected payments recorded yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {rep.dailyReport.map((day) => (
                  <div
                    key={day.dateIso}
                    className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-bold text-navy-900">{day.dateIso}</p>
                      <p className="text-[11px] text-slate-500">
                        {day.count} receipt{day.count === 1 ? "" : "s"}
                        {day.refunded > 0 ? ` • Refunded: ₹${day.refunded.toFixed(2)}` : ""}
                      </p>
                    </div>
                    <strong className="text-sm text-emerald-700">
                      ₹{day.collected.toFixed(2)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: Audited Payment History Ledger */}
      {viewMode === "history" && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-extrabold text-navy-900">
              Audited Payment History &amp; Adjustment Ledger
            </h3>
          </div>
          {(data.paymentHistory ?? []).length === 0 ? (
            <p className="text-slate-500 py-8 text-center">
              No payment history entries recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-[30rem] overflow-y-auto">
              {(data.paymentHistory ?? []).map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-navy-900">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                      {h.action_type} • {h.receipt_number || "No Receipt"}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {new Date(h.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-700">
                    Status: {h.previous_status || "-"} → <strong>{h.new_status}</strong> • Paid: ₹
                    {Number(h.previous_amount_paid ?? 0).toFixed(2)} →{" "}
                    <strong>₹{Number(h.new_amount_paid ?? 0).toFixed(2)}</strong>
                    {h.payment_method ? ` (${h.payment_method})` : ""}
                  </p>
                  {h.reason && (
                    <p className="text-[11px] text-amber-900 font-semibold">
                      Note/Reason: {h.reason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
