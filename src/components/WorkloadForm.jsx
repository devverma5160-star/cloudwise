"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Database,
  HardDrive,
  Loader2,
  Network,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import { CLOUDWISE_CONFIG, CURVE_TEMPLATES, WORKLOAD_PRESETS } from "@/config/cloudwise";
import { formatHour, formatNumber } from "@/lib/format";
import ChartFrame from "@/components/ChartFrame";
import PrintButton from "@/components/PrintButton";

export default function WorkloadForm({
  workload,
  onChange,
  onApplyPreset,
  onAnalyze,
  onSave,
  analyzing,
  saving,
  validationErrors = [],
  activePresetId,
  saveFeedback,
  onCopyShareLink,
  copiedShareUrl,
}) {
  const { limits } = CLOUDWISE_CONFIG;

  const peakRps = Math.max(0, ...workload.trafficCurve.map((v) => Number(v) || 0));
  const avgRps =
    workload.trafficCurve.reduce((sum, v) => sum + (Number(v) || 0), 0) / 24;

  const previewData = workload.trafficCurve.map((val, hour) => ({
    hour,
    label: formatHour(hour),
    rps: Number.isFinite(Number(val)) && Number(val) >= 0 ? Number(val) : 0,
  }));

  function updateField(field, value) {
    onChange({ ...workload, [field]: value });
  }

  function updateHourRps(hourIdx, rawValue) {
    const nextCurve = [...workload.trafficCurve];
    nextCurve[hourIdx] = rawValue === "" ? "" : Number(rawValue);
    onChange({ ...workload, trafficCurve: nextCurve });
  }

  function applyTemplate(templateKey) {
    const fn = CURVE_TEMPLATES[templateKey];
    if (!fn) return;
    onChange({ ...workload, trafficCurve: fn() });
  }

  return (
    <section
      aria-label="Workload configuration"
      className="no-print cw-card overflow-hidden"
    >
      {/* Header + Presets */}
      <div className="border-b border-slate-100 bg-slate-50/70 px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            Workload Profile
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Start from a realistic ABES Cloud preset or edit any metric and hourly RPS value below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
            Presets
          </span>
          {WORKLOAD_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                id={`preset-${preset.id}`}
                onClick={() => onApplyPreset(preset)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition border cursor-pointer ${
                  isActive
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* Top Row: Name + Core Numeric Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label
              htmlFor="workload-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Scenario Name
            </label>
            <input
              id="workload-name"
              type="text"
              maxLength={limits.maxNameLength}
              value={workload.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g., College ERP — End-Sem Exams"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="workload-users"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
            >
              <Users className="h-3.5 w-3.5 text-slate-400" />
              Users
            </label>
            <input
              id="workload-users"
              type="number"
              min="0"
              step="1"
              value={workload.users}
              onChange={(e) =>
                updateField(
                  "users",
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="workload-storage"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
            >
              <HardDrive className="h-3.5 w-3.5 text-slate-400" />
              Storage (GB)
            </label>
            <input
              id="workload-storage"
              type="number"
              min="0"
              step="1"
              value={workload.storageGb}
              onChange={(e) =>
                updateField(
                  "storageGb",
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="workload-dataout"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
            >
              <Network className="h-3.5 w-3.5 text-slate-400" />
              Data Transfer Out (GB/mo)
            </label>
            <input
              id="workload-dataout"
              type="number"
              min="0"
              step="1"
              value={workload.dataOutGb}
              onChange={(e) =>
                updateField(
                  "dataOutGb",
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Constraint Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <ToggleTile
            id="toggle-os-control"
            icon={Terminal}
            title="OS-level control needed?"
            description="Requires custom kernels, OS packages, or root VM access (selects IaaS)."
            checked={workload.osControl}
            onChange={(checked) => updateField("osControl", checked)}
          />
          <ToggleTile
            id="toggle-data-campus"
            icon={ShieldCheck}
            title="Data must stay on campus?"
            description="Residency constraint routes deployment to Private or Hybrid cloud."
            checked={workload.dataOnCampus}
            onChange={(checked) => updateField("dataOnCampus", checked)}
          />
          <ToggleTile
            id="toggle-community"
            icon={Database}
            title="Shared multi-institution cloud?"
            description="Optional Community flag when data is shared across partner colleges."
            checked={Boolean(workload.sharedCampusCommunity)}
            disabled={workload.dataOnCampus}
            onChange={(checked) => updateField("sharedCampusCommunity", checked)}
          />
        </div>

        {/* 24-Hour Traffic Curve Editor + Live Preview */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                24-Hour Traffic Curve (Requests / Second)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Peak: <strong className="text-slate-700 font-mono">{formatNumber(peakRps)} RPS</strong> · Avg:{" "}
                <strong className="text-slate-700 font-mono">{formatNumber(avgRps, 1)} RPS</strong> · Ratio:{" "}
                <strong className="text-slate-700 font-mono">
                  {avgRps > 0 ? (peakRps / avgRps).toFixed(2) : "1.00"}×
                </strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400 mr-1">
                Quick fill:
              </span>
              {[
                { key: "flat", label: "Flat" },
                { key: "dayPeak", label: "Day Peak" },
                { key: "nightPeak", label: "Night Peak" },
                { key: "zero", label: "All Zero" },
              ].map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => applyTemplate(tpl.key)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Mini Area Chart Preview */}
          <div className="rounded-lg border border-slate-200/70 bg-white px-2 pt-3 pb-1">
            <ChartFrame heightClass="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={previewData}
                  margin={{ top: 4, right: 8, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="rpsPreviewFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="hour"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    width={46}
                  />
                  <Tooltip
                    formatter={(val) => [`${val} RPS`, "Traffic"]}
                    labelFormatter={(h) => `Hour ${formatHour(h)}`}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rps"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#rpsPreviewFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartFrame>
          </div>

          {/* Compact 24-input responsive grid */}
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
            {workload.trafficCurve.map((val, hourIdx) => {
              const isInvalid =
                val === "" ||
                !Number.isFinite(Number(val)) ||
                Number(val) < 0 ||
                Number(val) > limits.maxRps;
              return (
                <div key={hourIdx} className="flex flex-col">
                  <label
                    htmlFor={`rps-hour-${hourIdx}`}
                    className="text-[10px] font-mono font-medium text-slate-500 mb-0.5 text-center"
                  >
                    {String(hourIdx).padStart(2, "0")}h
                  </label>
                  <input
                    id={`rps-hour-${hourIdx}`}
                    type="number"
                    min="0"
                    step="1"
                    value={val}
                    onChange={(e) => updateHourRps(hourIdx, e.target.value)}
                    className={`w-full rounded-md border px-1.5 py-1 text-xs font-mono tabular-nums text-center focus:outline-none focus:ring-2 ${
                      isInvalid
                        ? "border-rose-400 bg-rose-50 text-rose-800 focus:ring-rose-200"
                        : "border-slate-200 bg-white text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20"
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5"
          >
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Please fix the following inputs:</p>
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-xs">
                {validationErrors.slice(0, 5).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Save Feedback Banner */}
        {saveFeedback && (
          <div
            role={saveFeedback.type === "error" ? "alert" : "status"}
            className={`rounded-xl border px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              saveFeedback.type === "error"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
            }`}
          >
            <div className="flex items-start gap-2">
              {saveFeedback.type === "error" ? (
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <span className="text-xs sm:text-sm font-medium">
                {saveFeedback.message}
              </span>
            </div>
            {saveFeedback.shareUrl && (
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={saveFeedback.shareUrl}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                >
                  Open Report
                </a>
                <button
                  type="button"
                  onClick={() => onCopyShareLink(saveFeedback.shareUrl)}
                  className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                >
                  {copiedShareUrl === saveFeedback.shareUrl ? "Copied!" : "Copy Link"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              id="btn-analyze-workload"
              onClick={onAnalyze}
              disabled={analyzing}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              <span>{analyzing ? "Analyzing…" : "Analyze Workload"}</span>
            </button>

            <button
              type="button"
              id="btn-save-scenario"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BookmarkPlus className="h-4 w-4" />
              )}
              <span>{saving ? "Saving…" : "Save & Get Share Link"}</span>
            </button>
          </div>

          <PrintButton />
        </div>
      </div>
    </section>
  );
}

function ToggleTile({ id, icon: Icon, title, description, checked, disabled, onChange }) {
  return (
    <label
      htmlFor={id}
      className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition select-none ${
        disabled
          ? "border-slate-200 bg-slate-50 opacity-55 cursor-not-allowed"
          : checked
            ? "border-indigo-300 bg-indigo-50/60 cursor-pointer"
            : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div
          className={`mt-0.5 rounded-lg p-1.5 ${
            checked && !disabled
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0">
          <span className="block text-xs font-bold text-slate-900">{title}</span>
          <span className="block text-[11px] leading-snug text-slate-500 mt-0.5">
            {description}
          </span>
        </div>
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked && !disabled}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
      />
    </label>
  );
}
