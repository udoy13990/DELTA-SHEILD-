import { allocateBudget, finite } from './predictionMath';
import type {
  DistrictRecord,
  LiveDistrictTelemetry,
  RescueOptimizerDistrictPlan,
  RescueOptimizerResult,
} from '../src/types';

export function simulateRescueOptimization(params: {
  districts: DistrictRecord[];
  liveDistricts?: LiveDistrictTelemetry[];
  totalTeams: number;
  totalBoats: number;
  totalFoodKits: number;
  totalMedicalKits: number;
  priorityFocus?: 'balanced' | 'lives-first' | 'remote-haor';
}): RescueOptimizerResult {
  const budget = (value: number, maximum: number) => {
    if (!finite(value) || !Number.isSafeInteger(value) || value < 0 || value > maximum) throw new Error('Resource budget is outside the allowed range');
    return value;
  };
  const teams = budget(params.totalTeams, 500), boats = budget(params.totalBoats, 800);
  const foodKits = budget(params.totalFoodKits, 50000), medicalKits = budget(params.totalMedicalKits, 20000);

  const liveMap = new Map((params.liveDistricts ?? []).map((l) => [l.districtId, l]));

  // Select top 6 representative flood-sensitive districts weighted by live discharge + SAR risk
  const candidates = params.districts
    .map((d) => {
      const live = liveMap.get(d.id);
      const rainBoost = Math.min(25, (live?.rain72hMm ?? 0) * 0.35);
      const dischBoost =
        live?.signalLevel === 'High Watch'
          ? 28
          : live?.signalLevel === 'Elevated'
            ? 18
            : 6;
      const baseRisk =
        d.riskClassification === 'high'
          ? 52
          : d.riskClassification === 'moderate'
            ? 34
            : 18;
      const haorBonus =
        params.priorityFocus === 'remote-haor' &&
        ['sunamganj', 'sylhet', 'habiganj', 'netrokona', 'kishoreganj'].includes(d.id)
          ? 18
          : 0;
      const riskScore = Math.min(97, Math.round(baseRisk + rainBoost + dischBoost + haorBonus));
      const exposedPopThousands = Math.max(
        18,
        Math.round((d.potentiallyExposedPop ?? d.populationRef * 0.08) / 1000)
      );
      return {
        district: d,
        riskScore,
        exposedPopThousands,
      };
    })
    .sort((a, b) => b.riskScore * b.exposedPopThousands - a.riskScore * a.exposedPopThousands)
    .slice(0, 6);

  const basicWeights = candidates.map(c => c.exposedPopThousands);
  const riskWeights = candidates.map(c => Math.pow(c.riskScore / 20, params.priorityFocus === 'lives-first' ? 1.85 : 1.5) * Math.sqrt(c.exposedPopThousands));
  const basicTeamAllocations = allocateBudget(teams, basicWeights), teamAllocations = allocateBudget(teams, riskWeights);
  const boatAllocations = allocateBudget(boats, riskWeights), foodAllocations = allocateBudget(foodKits, riskWeights), medicalAllocations = allocateBudget(medicalKits, riskWeights);
  const allocationsByDistrict: RescueOptimizerDistrictPlan[] = candidates.map((c, index) => ({
    districtId: c.district.id, districtNameBn: c.district.nameBn, riskScore0to100: c.riskScore,
    exposedPopThousands: c.exposedPopThousands, basicTeams: basicTeamAllocations[index], aiTeams: teamAllocations[index],
    aiBoats: boatAllocations[index], aiFoodKits: foodAllocations[index], aiMedicalKits: medicalAllocations[index],
    estimatedCoverageGainPct: basicTeamAllocations[index] ? Math.round(100 * (teamAllocations[index] - basicTeamAllocations[index]) / basicTeamAllocations[index]) : 0,
  }));

  const basicPeople = Math.round(
    allocationsByDistrict.reduce(
      (s, a) => s + Math.min(a.exposedPopThousands * 1000, a.basicTeams * 520),
      0
    )
  );
  const aiPeople = Math.round(
    allocationsByDistrict.reduce(
      (s, a) => s + Math.min(a.exposedPopThousands * 1000, a.aiTeams * 520),
      0
    )
  );

  const coverage = (riskBased: boolean) => {
    const high = allocationsByDistrict.filter(row => row.riskScore0to100 >= 70);
    const population = high.reduce((sum, row) => sum + row.exposedPopThousands * 1000, 0);
    const served = high.reduce((sum, row) => sum + Math.min(row.exposedPopThousands * 1000, (riskBased ? row.aiTeams : row.basicTeams) * 520), 0);
    return population ? Math.round(100 * served / population) : 0;
  };

  const scenarioLabelMap = {
    balanced: 'ভারসাম্যপূর্ণ বহু-জেলা বণ্টন (Balanced)',
    'lives-first': 'সর্বোচ্চ ঝুঁকি ও জীবন সুরক্ষা অগ্রাধিকার (Lives First)',
    'remote-haor': 'দুর্গম হাওর ও চরাঞ্চল অগ্রাধিকার (Haor & Char)',
  };

  return {
    generatedAt: new Date().toISOString(),
    dataStatus: 'SIMULATION',
    scenarioLabelBn: scenarioLabelMap[params.priorityFocus ?? 'balanced'],
    totalTeams: teams,
    totalBoats: boats,
    totalFoodKits: foodKits,
    totalMedicalKits: medicalKits,
    basicAllocation: {
      estimatedPeopleReached: basicPeople,
      highRiskCoveragePct: coverage(false),
      avgResponseHours: null,
    },
    aiOptimizedAllocation: {
      estimatedPeopleReached: aiPeople,
      highRiskCoveragePct: coverage(true),
      avgResponseHours: null,
    },
    allocationsByDistrict,
    keyInsightsBn: [
      'এটি নির্দিষ্ট সূত্রে সম্পদ বণ্টনের সিমুলেশন; প্রশিক্ষিত AI মডেল বা বাস্তব উদ্ধার দক্ষতার প্রমাণ নয়।',
      'প্রতিটি সম্পদের মোট বণ্টন ইনপুট বাজেটের সমান। শূন্য বাজেটকে স্বয়ংক্রিয়ভাবে বাড়ানো হয়নি।',
      'তুলনায় উভয় পদ্ধতির প্রতি দলে একই ৫২০ জনের অনুমান ব্যবহৃত হয়েছে। যাতায়াত, সময় ও প্রকৃত সক্ষমতার তথ্য ছাড়া সাড়া দেওয়ার সময় দেখানো হয়নি।',
      'ঝুঁকি ও জনসংখ্যার এক্সপোজার ডেমো অনুমান; বাস্তব মাঠপর্যায়ের পরিকল্পনার বিকল্প নয়।',
    ],
  };
}
