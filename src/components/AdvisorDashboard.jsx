"use client";

import { useCallback, useEffect, useState } from "react";
import { CLOUDWISE_CONFIG, WORKLOAD_PRESETS } from "@/config/cloudwise";
import WorkloadForm from "@/components/WorkloadForm";
import RecommendationCard from "@/components/RecommendationCard";
import CostComparisonSection from "@/components/CostComparisonSection";
import ElasticitySimulator from "@/components/ElasticitySimulator";
import BonusOptimizationSection from "@/components/BonusOptimizationSection";
import SavedScenariosSection from "@/components/SavedScenariosSection";

function presetToWorkload(preset) {
  return {
    name: preset.name,
    description: preset.tagline || "",
    users: preset.users,
    storageGb: preset.storageGb,
    dataOutGb: preset.dataOutGb,
    osControl: preset.osControl,
    dataOnCampus: preset.dataOnCampus,
    sharedCampusCommunity: Boolean(preset.sharedCampusCommunity),
    trafficCurve: [...preset.trafficCurve],
  };
}

export default function AdvisorDashboard({ initialAnalysis, initialPresetId, loadScenarioId }) {
  const defaultPreset =
    WORKLOAD_PRESETS.find((p) => p.id === initialPresetId) || WORKLOAD_PRESETS[0];

  const [workload, setWorkload] = useState(() =>
    initialAnalysis?.workload
      ? { ...initialAnalysis.workload, trafficCurve: [...initialAnalysis.workload.trafficCurve] }
      : presetToWorkload(defaultPreset)
  );
  const [activePresetId, setActivePresetId] = useState(defaultPreset.id);
  const [analysis, setAnalysis] = useState(initialAnalysis);

  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [saveFeedback, setSaveFeedback] = useState(null);
  const [copiedShareUrl, setCopiedShareUrl] = useState("");

  const [scenarios, setScenarios] = useState([]);
  const [loadingScenarios, setLoadingScenarios] = useState(false);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [scenariosError, setScenariosError] = useState("");

  const applyScenariosResponse = useCallback((res, data) => {
    if (res.status === 503 && data?.code === "DB_NOT_CONFIGURED") {
      setDbConfigured(false);
      setScenariosError("");
      setScenarios([]);
    } else if (!res.ok) {
      setDbConfigured(true);
      setScenariosError(data?.error || "Unable to fetch saved scenarios.");
    } else {
      setDbConfigured(true);
      setScenariosError("");
      setScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
    }
  }, []);

  const fetchScenarios = useCallback(async () => {
    setLoadingScenarios(true);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      applyScenariosResponse(res, data);
    } catch {
      setScenariosError("Network error while reaching /api/scenarios.");
    } finally {
      setLoadingScenarios(false);
    }
  }, [applyScenariosResponse]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/scenarios", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!cancelled) applyScenariosResponse(res, data);
      })
      .catch(() => {
        if (!cancelled) {
          setScenariosError("Network error while reaching /api/scenarios.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [applyScenariosResponse]);

  // Support "Load into Advisor" CTA from /scenario/[id] via ?load=<id>
  useEffect(() => {
    if (!loadScenarioId) return;
    let cancelled = false;
    async function loadExisting() {
      try {
        const res = await fetch(`/api/scenarios/${encodeURIComponent(loadScenarioId)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        const saved = data?.scenario;
        if (!cancelled && saved?.workload_json && saved?.result_json) {
          setWorkload({
            ...saved.workload_json,
            trafficCurve: [...saved.workload_json.trafficCurve],
          });
          setAnalysis(saved.result_json);
          setActivePresetId(null);
          setSaveFeedback({
            type: "success",
            message: `Loaded saved scenario "${saved.name}" (${saved.id}) into the advisor.`,
            shareUrl: saved.shareUrl,
          });
        }
      } catch {
        // Silently ignore missing optional preload
      }
    }
    loadExisting();
    return () => {
      cancelled = true;
    };
  }, [loadScenarioId]);

  async function runEstimate(payload) {
    setAnalyzing(true);
    setValidationErrors([]);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const details = Array.isArray(data?.details) && data.details.length > 0
          ? data.details
          : [data?.error || "Invalid workload inputs."];
        setValidationErrors(details);
        return false;
      }
      setAnalysis(data);
      return true;
    } catch {
      setValidationErrors(["Network error while contacting /api/estimate."]);
      return false;
    } finally {
      setAnalyzing(false);
    }
  }

  function handleWorkloadChange(nextWorkload) {
    setWorkload(nextWorkload);
    setActivePresetId(null);
    setSaveFeedback(null);
  }

  async function handleApplyPreset(preset) {
    const next = presetToWorkload(preset);
    setWorkload(next);
    setActivePresetId(preset.id);
    setSaveFeedback(null);
    await runEstimate(next);
  }

  async function handleAnalyze() {
    setSaveFeedback(null);
    await runEstimate(workload);
  }

  async function handleSave() {
    setSaving(true);
    setValidationErrors([]);
    setSaveFeedback(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (res.status === 400) {
        const details = Array.isArray(data?.details) && data.details.length > 0
          ? data.details
          : [data?.error || "Please fix invalid workload fields before saving."];
        setValidationErrors(details);
        return;
      }
      if (res.status === 503) {
        setDbConfigured(false);
        setSaveFeedback({
          type: "error",
          message:
            data?.error ||
            "DATABASE_URL is not configured yet. Add your PostgreSQL URL to .env.local to save scenarios.",
        });
        return;
      }
      if (!res.ok) {
        setSaveFeedback({
          type: "error",
          message: data?.error || "Failed to save scenario.",
        });
        return;
      }

      if (data?.scenario?.result_json) {
        setAnalysis(data.scenario.result_json);
      }
      setDbConfigured(true);
      setSaveFeedback({
        type: "success",
        message: `Saved "${data.scenario.name}" (ID: ${data.id}) to PostgreSQL!`,
        shareUrl: data.shareUrl,
      });
      fetchScenarios();
    } catch {
      setSaveFeedback({
        type: "error",
        message: "Network error while saving scenario.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      const res = await fetch(`/api/scenarios/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
      }
    } catch {
      setScenariosError("Unable to delete scenario.");
    }
  }

  async function handleCopyShareLink(shareUrl) {
    try {
      const fullUrl = `${window.location.origin}${shareUrl}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedShareUrl(shareUrl);
      setTimeout(() => setCopiedShareUrl(""), 2000);
    } catch {
      // Fallback ignored if clipboard permissions blocked
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Compact Hero / Report Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Cloud Service-Model &amp; Cost Advisor
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Model your 24-hour request curve to choose the right service &amp; deployment model, compare INR monthly totals, simulate 1-hour scale-up delay, and optimize reserved capacity.
          </p>
        </div>
        <div className="print-only text-right text-xs text-slate-600">
          <p className="font-bold text-slate-900">
            {CLOUDWISE_CONFIG.meta.projectName} Report
          </p>
          <p>
            {CLOUDWISE_CONFIG.meta.studentName} · {CLOUDWISE_CONFIG.meta.rollNo}
          </p>
        </div>
      </header>

      {/* Interactive Workload Form */}
      <WorkloadForm
        workload={workload}
        onChange={handleWorkloadChange}
        onApplyPreset={handleApplyPreset}
        onAnalyze={handleAnalyze}
        onSave={handleSave}
        analyzing={analyzing}
        saving={saving}
        validationErrors={validationErrors}
        activePresetId={activePresetId}
        saveFeedback={saveFeedback}
        onCopyShareLink={handleCopyShareLink}
        copiedShareUrl={copiedShareUrl}
      />

      {/* Full Analytical Report */}
      {analysis && (
        <div className="space-y-6 sm:space-y-8">
          <RecommendationCard analysis={analysis} />
          <CostComparisonSection analysis={analysis} />
          <ElasticitySimulator analysis={analysis} />
          <BonusOptimizationSection analysis={analysis} />
        </div>
      )}

      {/* Saved Scenarios & Side-by-Side Comparison */}
      <SavedScenariosSection
        scenarios={scenarios}
        loading={loadingScenarios}
        dbConfigured={dbConfigured}
        errorMessage={scenariosError}
        onRefresh={fetchScenarios}
        onDelete={handleDelete}
        onCopyShareLink={handleCopyShareLink}
        copiedShareUrl={copiedShareUrl}
      />
    </div>
  );
}
