import { WORKLOAD_PRESETS } from "@/config/cloudwise";
import { analyzeWorkload } from "@/lib/calculator";
import AdvisorDashboard from "@/components/AdvisorDashboard";

export default async function HomePage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const loadScenarioId =
    typeof resolvedSearchParams?.load === "string"
      ? resolvedSearchParams.load.trim()
      : null;

  const defaultPreset = WORKLOAD_PRESETS[0];
  const initialAnalysis = analyzeWorkload({
    name: defaultPreset.name,
    description: defaultPreset.tagline,
    users: defaultPreset.users,
    storageGb: defaultPreset.storageGb,
    dataOutGb: defaultPreset.dataOutGb,
    osControl: defaultPreset.osControl,
    dataOnCampus: defaultPreset.dataOnCampus,
    sharedCampusCommunity: Boolean(defaultPreset.sharedCampusCommunity),
    trafficCurve: defaultPreset.trafficCurve,
  });

  return (
    <AdvisorDashboard
      initialAnalysis={initialAnalysis}
      initialPresetId={defaultPreset.id}
      loadScenarioId={loadScenarioId}
    />
  );
}
