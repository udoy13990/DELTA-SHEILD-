import type {
  DistrictRecord,
  ImpactNetEdge,
  ImpactNetGraph,
  ImpactNetNode,
} from '../src/types';
import { getDistrictDetails64 } from '../src/data/districtProfiles64';

export function buildImpactNetSimulation(
  district: DistrictRecord,
  severityMode: 'moderate' | 'severe' | 'extreme' = 'severe'
): ImpactNetGraph {
  const details = getDistrictDetails64(district.id, district.nameBn);
  const mult = severityMode === 'extreme' ? 1.25 : severityMode === 'severe' ? 1.0 : 0.65;

  const baseRisk =
    district.riskClassification === 'high'
      ? 72
      : district.riskClassification === 'moderate'
        ? 54
        : 38;

  const clampPct = (v: number) => Math.max(12, Math.min(96, Math.round(v * mult)));

  const statusFromPct = (pct: number): ImpactNetNode['status'] =>
    pct >= 70 ? 'disrupted' : pct >= 45 ? 'strained' : 'operational';

  const riverRisk = clampPct(baseRisk + 10);
  const roadRisk = clampPct(baseRisk + 4);
  const bridgeRisk = clampPct(baseRisk - 6);
  const powerRisk = clampPct(baseRisk - 10);
  const waterRisk = clampPct(baseRisk + 2);
  const hospitalRisk = clampPct((roadRisk + powerRisk) * 0.48);
  const shelterRisk = clampPct((roadRisk + waterRisk) * 0.52);

  const nodes: ImpactNetNode[] = [
    {
      id: 'river',
      labelBn: `${details.riversBn.split(',')[0]} প্রবাহ`,
      category: 'river',
      x: 110,
      y: 160,
      status: statusFromPct(riverRisk),
      impactScorePct: riverRisk,
      reasonBn: 'মূল নদ-নদীর বিপদসীমা অতিক্রম চাপ',
    },
    {
      id: 'road',
      labelBn: 'উপজেলা সংযোগ সড়ক',
      category: 'road',
      x: 290,
      y: 80,
      status: statusFromPct(roadRisk),
      impactScorePct: roadRisk,
      reasonBn: 'নিচু সড়কে জলাবদ্ধতা ও যোগাযোগ বিঘ্ন',
    },
    {
      id: 'bridge',
      labelBn: 'সেতু ও কালভার্ট',
      category: 'bridge',
      x: 290,
      y: 240,
      status: statusFromPct(bridgeRisk),
      impactScorePct: bridgeRisk,
      reasonBn: 'স্রোতের চাপে সংযোগ সেতুর ঝুঁকি',
    },
    {
      id: 'power',
      labelBn: 'বিদ্যুৎ উপকেন্দ্র',
      category: 'power',
      x: 470,
      y: 240,
      status: statusFromPct(powerRisk),
      impactScorePct: powerRisk,
      reasonBn: 'বৈদ্যুতিক লাইন ও সাব-স্টেশন সুরক্ষা',
    },
    {
      id: 'water',
      labelBn: 'বিশুদ্ধ পানির উৎস',
      category: 'water',
      x: 470,
      y: 80,
      status: statusFromPct(waterRisk),
      impactScorePct: waterRisk,
      reasonBn: 'টিউবওয়েল তলিয়ে যাওয়ার ঝুঁকি',
    },
    {
      id: 'hospital',
      labelBn: `${district.nameBn} স্বাস্থ্যকেন্দ্র`,
      category: 'hospital',
      x: 650,
      y: 230,
      status: statusFromPct(hospitalRisk),
      impactScorePct: hospitalRisk,
      reasonBn: 'সড়ক বিঘ্ন ও বিদ্যুৎ বিচ্ছিন্নতায় ক্যাসকেডিং প্রভাব',
    },
    {
      id: 'shelter',
      labelBn: `${details.upazilas[0] ?? district.nameBn} আশ্রয়কেন্দ্র`,
      category: 'shelter',
      x: 650,
      y: 90,
      status: statusFromPct(shelterRisk),
      impactScorePct: shelterRisk,
      reasonBn: 'পানীয় জল ও যাতায়াত পথে চাপ',
    },
  ];

  const edges: ImpactNetEdge[] = [
    {
      from: 'river',
      to: 'road',
      relationBn: 'পানি উপচে সড়ক প্লাবন',
      propagatedRiskPct: roadRisk,
    },
    {
      from: 'river',
      to: 'bridge',
      relationBn: 'স্রোতের তীব্র চাপ',
      propagatedRiskPct: bridgeRisk,
    },
    {
      from: 'road',
      to: 'shelter',
      relationBn: 'আশ্রয়কেন্দ্রে পৌঁছাতে বাধা',
      propagatedRiskPct: shelterRisk,
    },
    {
      from: 'road',
      to: 'water',
      relationBn: 'বিশুদ্ধ পানি পরিবহন ব্যাহত',
      propagatedRiskPct: waterRisk,
    },
    {
      from: 'bridge',
      to: 'power',
      relationBn: 'মেরামত ও গ্রিড সংযোগ বিঘ্ন',
      propagatedRiskPct: powerRisk,
    },
    {
      from: 'power',
      to: 'hospital',
      relationBn: 'জরুরি বিদ্যুৎ নির্ভরতা',
      propagatedRiskPct: hospitalRisk,
    },
    {
      from: 'water',
      to: 'shelter',
      relationBn: 'নিরাপদ পানীয় জলের চাপ',
      propagatedRiskPct: shelterRisk,
    },
  ];

  const disruptedNodesCount = nodes.filter((n) => n.status === 'disrupted').length;
  const hospitalsAtRisk = nodes.filter(
    (n) => n.category === 'hospital' && n.status !== 'operational'
  ).length;
  const isolatedShelters = nodes.filter(
    (n) => n.category === 'shelter' && n.status === 'disrupted'
  ).length;

  const severityLabelMap = {
    moderate: 'মাঝারি প্লাবন সিমুলেশন',
    severe: 'তীব্র বন্যা ক্যাসকেড সিমুলেশন',
    extreme: 'অতি-জরুরি বিপর্যয় সিমুলেশন',
  };

  return {
    districtId: district.id,
    districtNameBn: district.nameBn,
    generatedAt: new Date().toISOString(),
    dataStatus: 'SIMULATION',
    severityMode,
    floodSeverityLabelBn: severityLabelMap[severityMode],
    nodes,
    edges,
    summaryMetrics: {
      disruptedNodesCount,
      hospitalsAtRisk,
      isolatedShelters,
      cascadeDepth: 3,
      recommendationBn:
        disruptedNodesCount >= 3
          ? `${district.nameBn}-এ সড়ক ও সেতু বিচ্ছিন্ন হওয়ার আগে নৌযান-ভিত্তিক বিকল্প সরবরাহ ও স্বাস্থ্যকেন্দ্রে ব্যাকআপ জেনারেটর নিশ্চিত করা জরুরি (সিমুলেশন)।`
          : `প্রধান সংযোগ সড়ক সচল থাকায় আগাম খাদ্য ও পানি মজুত দ্রুত আশ্রয়কেন্দ্রে পৌঁছে দেওয়া সম্ভব (সিমুলেশন)।`,
    },
  };
}
