import { GoogleGenAI, Type, type GenerateContentResponse } from '@google/genai';
import type {
  AiStructuredAnalysis,
  DistrictRecord,
  FloodEventRecord,
  Language,
  LiveTelemetrySummary,
  SatelliteObservation,
} from '../src/types';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

export interface FloodAiQueryContext {
  question: string;
  language: Language;
  selectedDistrict?: DistrictRecord | null;
  allDistricts: DistrictRecord[];
  events: FloodEventRecord[];
  observations: SatelliteObservation[];
  activeMode: 'DEMO' | 'LIVE';
  liveTelemetry?: LiveTelemetrySummary | null;
}

export async function generateGroundedFloodAnalysis(
  ctx: FloodAiQueryContext
): Promise<AiStructuredAnalysis> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets to run Gemini AI analysis.'
    );
  }

  const monitoredDistricts = ctx.allDistricts.filter((d) => d.monitored);
  const unassessedCount = ctx.allDistricts.length - monitoredDistricts.length;

  const groundedContext = {
    dataMode: ctx.activeMode,
    dataModeDisclosure:
      ctx.activeMode === 'DEMO'
        ? 'DEMO MODE: The underlying metrics and Sentinel-1 records are seeded demonstration reference data, NOT live satellite feeds.'
        : 'LIVE MODE: Connected satellite/database telemetry.',
    selectedDistrict: ctx.selectedDistrict
      ? {
          id: ctx.selectedDistrict.id,
          nameEn: ctx.selectedDistrict.nameEn,
          nameBn: ctx.selectedDistrict.nameBn,
          divisionEn: ctx.selectedDistrict.divisionEn,
          areaKm2: ctx.selectedDistrict.areaKm2,
          populationRef: ctx.selectedDistrict.populationRef,
          populationSource: ctx.selectedDistrict.populationSource,
          monitored: ctx.selectedDistrict.monitored,
          latestObservationDate: ctx.selectedDistrict.latestObservationDate,
          detectedFloodExtentKm2: ctx.selectedDistrict.detectedFloodExtentKm2,
          affectedPercent: ctx.selectedDistrict.affectedPercent,
          potentiallyExposedPop: ctx.selectedDistrict.potentiallyExposedPop,
          riskClassification: ctx.selectedDistrict.riskClassification,
          dataConfidence: ctx.selectedDistrict.dataConfidence,
          dataSourceLabel: ctx.selectedDistrict.dataSourceLabel,
          historicalPeakKm2: ctx.selectedDistrict.historicalPeakKm2,
          historicalPeakYear: ctx.selectedDistrict.historicalPeakYear,
        }
      : null,
    assessedDistrictsSummary: monitoredDistricts.map((d) => ({
      nameEn: d.nameEn,
      nameBn: d.nameBn,
      division: d.divisionEn,
      latestObservationDate: d.latestObservationDate,
      detectedFloodExtentKm2: d.detectedFloodExtentKm2,
      affectedPercent: d.affectedPercent,
      riskClassification: d.riskClassification,
      historicalPeakKm2: d.historicalPeakKm2,
      historicalPeakYear: d.historicalPeakYear,
    })),
    unassessedDistrictsCount: unassessedCount,
    historicalEvents: ctx.events.map((e) => ({
      nameEn: e.nameEn,
      startDate: e.startDate,
      endDate: e.endDate,
      peakDate: e.peakDate,
      affectedDistrictIds: e.affectedDistrictIds,
      estimatedExtentKm2: e.estimatedExtentKm2,
      satelliteSensor: e.satelliteSensor,
      sourceReference: e.sourceReference,
    })),
    recentSatelliteObservations: ctx.observations.map((o) => ({
      mission: o.mission,
      productType: o.productType,
      acquisitionDate: o.acquisitionDate,
      polarization: o.polarization,
      orbitDirection: o.orbitDirection,
      districtIds: o.districtIds,
      status: o.status,
    })),
    liveOpenTelemetry: ctx.liveTelemetry
      ? {
          fetchedAt: ctx.liveTelemetry.fetchedAt,
          sources: 'Open-Meteo GloFAS v4 River Discharge, Open-Meteo Precipitation, Microsoft Planetary Computer Sentinel-1 STAC',
          upstreamMeghalayaRain24hMm: ctx.liveTelemetry.upstreamMeghalayaRain24hMm,
          upstreamMeghalayaRain72hMm: ctx.liveTelemetry.upstreamMeghalayaRain72hMm,
          liveRiverStations: ctx.liveTelemetry.stations.map((s) => ({
            riverName: s.riverName,
            districtId: s.districtId,
            currentDischargeM3s: s.currentDischargeM3s,
            sevenDayPeakM3s: s.sevenDayPeakM3s,
            signalLevel: s.signalLevel,
            rain24hMm: s.rain24hMm,
            rain72hMm: s.rain72hMm,
          })),
          latestRealSentinel1Scenes: ctx.liveTelemetry.sentinel1Scenes.slice(0, 3).map((sc) => ({
            id: sc.id,
            datetime: sc.datetime,
            orbitState: sc.orbitState,
          })),
        }
      : null,
  };

  const targetLanguageLabel =
    ctx.language === 'bn'
      ? 'Bengali (বাংলা) — use natural, clear, idiomatic Bangla suitable for farmers and disaster coordinators, while keeping scientific terms accurate.'
      : 'English — crisp, scientific, humanitarian-grade clarity.';

  const systemInstruction = `You are DeltaShield's Geospatial Flood Intelligence Analyst for Bangladesh.
STRICT SCIENTIFIC & HONESTY RULES:
1. Ground EVERY fact strictly in the JSON context provided below.
2. Distinguish clearly between LIVE real-time open telemetry (liveOpenTelemetry: GloFAS river discharge, rainfall, and recent Sentinel-1 STAC scene timestamps) vs. DEMO Reference SAR flood extent polygons (2024 historical extent profiles).
3. NEVER invent missing district flood extent km² or gauge readings not in the JSON context. If a district has no published SAR extent polygon, say so explicitly while referencing any available liveOpenTelemetry station data.
4. Always refer to satellite-detected water anomalies as "potential flood exposure" — never claim confirmed crop loss or damage from SAR water detection alone.
5. Respond in: ${targetLanguageLabel}
6. Never present your output as an official government warning.`;

  const prompt = `User Question: ${ctx.question}

Grounded Platform Context (JSON):
${JSON.stringify(groundedContext, null, 2)}

Provide a structured scientific response separating observed satellite evidence, calculated statistics, AI interpretation, human verification recommendations, and explicit data gaps/limitations.`;

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          observedEvidence: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Direct satellite observation facts present in the context (missions, dates, orbits, basins).',
          },
          calculatedStatistics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Calculated area, percentage, and population exposure figures from the provided records.',
          },
          aiInterpretation: {
            type: Type.STRING,
            description: 'Clear, synthesized explanation answering the user question based solely on the grounded context.',
          },
          humanVerificationRecommendations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Concrete next steps requiring human field verification or local authority coordination.',
          },
          dataGapsAndLimitations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Missing data, unassessed districts, radar limitations (double-bounce vegetation, shadow), or demo-mode disclosures.',
          },
        },
        required: [
          'observedEvidence',
          'calculatedStatistics',
          'aiInterpretation',
          'humanVerificationRecommendations',
          'dataGapsAndLimitations',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Omit<
    AiStructuredAnalysis,
    'disclaimer' | 'modelUsed' | 'generatedAt' | 'language'
  >;

  return {
    observedEvidence: parsed.observedEvidence ?? [],
    calculatedStatistics: parsed.calculatedStatistics ?? [],
    aiInterpretation: parsed.aiInterpretation ?? '',
    humanVerificationRecommendations: parsed.humanVerificationRecommendations ?? [],
    dataGapsAndLimitations: parsed.dataGapsAndLimitations ?? [],
    disclaimer:
      ctx.language === 'bn'
        ? 'এআই-প্রস্তুত বিশ্লেষণ — এটি সরকারি জরুরি সতর্কবার্তা নয় এবং মাঠ পর্যায়ের মানব যাচাই প্রয়োজন।'
        : 'AI-generated insight — requires human verification and is not an official government warning.',
    modelUsed: 'gemini-4-hydrogen',
    generatedAt: new Date().toISOString(),
    language: ctx.language,
  };
}

export interface DeltaAiAssistantReply {
  answerBn: string;
  followUpSuggestionsBn: string[];
  dataModeNoteBn: string;
  isDemoFallback: boolean;
  modelUsed: string;
}

export async function generateDeltaAiReply(params: {
  message: string;
  selectedDistrict?: DistrictRecord | null;
  pageContext?: string;
  liveTelemetry?: LiveTelemetrySummary | null;
  demoRiskSummaryBn?: string;
  predictSummaryBn?: string;
}): Promise<DeltaAiAssistantReply> {
  const ai = getGeminiClient();
  const distName = params.selectedDistrict?.nameBn ?? 'বাংলাদেশ';

  if (ai) {
    try {
      const systemInstruction = `আপনি "Delta AI" — বাংলাদেশের নাগরিক, কৃষক ও দুর্যোগ প্রস্তুতির জন্য তৈরি ডেল্টাশিল্ডের (DeltaShield · Climate Shield AI) এআই সহকারী।
গুরুত্বপূর্ণ নিয়ম:
১. সবসময় সহজ, স্পষ্ট, বিনয়ী ও প্রাকৃতিক বাংলায় উত্তর দিন।
২. ডেল্টাশিল্ডে বাস্তব উন্মুক্ত আবহাওয়া/নদীর তথ্য (REAL: Open-Meteo, ERA5, NOAA GFS, GloFAS, Sentinel STAC), মেশিন লার্নিং পূর্বাভাস (MODEL OUTPUT: Predict AI 24h/48h/72h) এবং ডেমো/সিমুলেশন স্পষ্টভাবে আলাদা করে বলুন। কখনোই আপনার উত্তরকে সরকারি দুর্যোগ সতর্কবার্তা হিসেবে দাবি করবেন না।
৩. জরুরি বিপদে মানুষকে সরকারি হেল্পলাইন ৯৯৯ বা দুর্যোগ বার্তা ১০৯০-এ যোগাযোগ করার পরামর্শ দিন।
৪. সংক্ষিপ্ত, কাজের ও ধাপে ধাপে পরামর্শ দিন।`;

      const contextPayload = {
        currentDistrictBn: distName,
        pageContext: params.pageContext ?? 'general',
        demoRiskSummaryBn: params.demoRiskSummaryBn ?? '',
        predictAiSummaryBn: params.predictSummaryBn ?? '',
        liveStationsCount: params.liveTelemetry?.stations?.length ?? 0,
        upstreamRain24hMm: params.liveTelemetry?.upstreamMeghalayaRain24hMm ?? null,
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `ব্যবহারকারীর প্রশ্ন: ${params.message}\n\nপ্রাসঙ্গিক তথ্য: ${JSON.stringify(contextPayload)}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answerBn: { type: Type.STRING },
              followUpSuggestionsBn: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['answerBn', 'followUpSuggestionsBn'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        answerBn?: string;
        followUpSuggestionsBn?: string[];
      };
      if (parsed.answerBn) {
        return {
          answerBn: parsed.answerBn,
          followUpSuggestionsBn: parsed.followUpSuggestionsBn?.slice(0, 3) ?? [
            'আশ্রয়কেন্দ্রে যাওয়ার আগে কী নেব?',
            'বন্যার পর ফসলের যত্ন কীভাবে নেব?',
          ],
          dataModeNoteBn:
            'AI বিশ্লেষণ (Gemini) — ডেল্টাশিল্ডের ডেমো ও উন্মুক্ত নদী তথ্যের ভিত্তিতে সহায়ক পরামর্শ।',
          isDemoFallback: false,
          modelUsed: 'gemini-4-hydrogen',
        };
      }
    } catch {
      // Fall back gracefully to grounded Bangla guidance below
    }
  }

  const q = params.message.toLowerCase();
  let answerBn = `${distName} ও বাংলাদেশের বন্যা পরিস্থিতি সম্পর্কে ডেল্টাশিল্ডের ডেমো বিশ্লেষণ অনুযায়ী নিয়মিত উজানের বৃষ্টিপাত ও নদীর পানি নজরে রাখার পরামর্শ দেওয়া হচ্ছে। বন্যার ঝুঁকি বাড়লে জরুরি কাগজপত্র পানি-নিরোধক ব্যাগে রাখুন এবং ৯৯৯ বা ১০৯০ নম্বরে প্রয়োজনীয় সহায়তা নিন।`;
  let followUps = [
    'বন্যার সময় সবচেয়ে জরুরি কী করতে হবে?',
    'আমার এলাকার আশ্রয়কেন্দ্র ও জরুরি সহায়তা কোথায়?',
    'বন্যার আগে জমি ও ফসল কীভাবে রক্ষা করব?',
  ];

  if (q.includes('ডুবে') || q.includes('আসলে') || q.includes('এলাকায়') || q.includes('করব')) {
    answerBn = `এলাকায় পানি ঢুকতে শুরু করলে শান্ত থাকুন এবং নিচের পদক্ষেপগুলো নিন:\n১) প্রথমেই ঘরের মূল বৈদ্যুতিক সুইচ (মেইন সুইচ) বন্ধ করুন।\n২) জাতীয় পরিচয়পত্র, জমির দলিল, ওষুধ, শুকনো খাবার ও টর্চলাইট উঁচু স্থানে বা সাথে নিন।\n৩) শিশু, বয়স্ক ও অসুস্থ ব্যক্তিদের নিরাপদ উঁচু আশ্রয়কেন্দ্রে নিয়ে যান।\n৪) জরুরি প্রয়োজনে 'জরুরি সহায়তা' পাতায় অনুরোধ পাঠান অথবা জাতীয় জরুরি সেবা ৯৯৯-এ কল করুন।`;
    followUps = ['জরুরি আশ্রয়কেন্দ্র দেখুন', 'নিরাপদ পানি বিশুদ্ধ করার উপায়', 'জরুরি সহায়তা অনুরোধ পাঠান'];
  } else if (q.includes('আশ্রয়') || q.includes('খুঁজ') || q.includes('কোথায়')) {
    answerBn = `নিকটস্থ আশ্রয়কেন্দ্র দেখতে ডেল্টাশিল্ডের 'জরুরি সহায়তা' অথবা 'ফ্লাড ম্যাপ' পাতায় যান। সাধারণত এলাকার সরকারি প্রাথমিক/উচ্চ বিদ্যালয়, মাদ্রাসা ও সাইক্লোন/বন্যা আশ্রয়কেন্দ্রগুলো দুর্যোগে খোলা থাকে। ডেমো তালিকায় কিছু নমুনা আশ্রয়কেন্দ্র দেওয়া আছে; বাস্তব তথ্যের জন্য ইউনিয়ন পরিষদ বা ১০৯০-এ যোগাযোগ করুন।`;
    followUps = ['জরুরি সহায়তা কেন্দ্রে যান', 'বন্যার আগে কী কী সাথে নেব?'];
  } else if (q.includes('ফসল') || q.includes('কৃষি') || q.includes('ধান') || q.includes('সবজি')) {
    answerBn = `বন্যার আগে ও পরে কৃষি সুরক্ষায় করণীয়:\n১) ধানের পাকা অংশ ৮০% পেকে গেলে বৃষ্টির আগেই দ্রুত কেটে উঁচু স্থানে রাখুন।\n২) জমির পানি নিষ্কাশন নালা পরিষ্কার রাখুন এবং বীজতলা উঁচু স্থানে তৈরি করুন।\n৩) পানি নেমে যাওয়ার পর পচা অংশ সরিয়ে উপযুক্ত স্বল্পমেয়াদী সবজি বা নাবী আমনের চারা রোপণ করুন।\n৪) বিস্তারিত জানতে 'কৃষি শিল্ড' পাতায় আপনার জমির ছবি ও তথ্য পরীক্ষা করুন।`;
    followUps = ['কৃষি শিল্ড পাতায় যান', 'ক্ষতিগ্রস্ত ফসলের ছবি বিশ্লেষণ'];
  } else if (q.includes('পানি') || q.includes('রোগ') || q.includes('চিকিৎসা')) {
    answerBn = `বন্যার সময় বিশুদ্ধ পানি ও স্বাস্থ্য সুরক্ষা খুবই জরুরি:\n১) টিউবওয়েলের মুখ বন্যার পানির ওপরে না থাকলে পানি অন্তত ১০-১৫ মিনিট ফুটিয়ে পান করুন বা পানি বিশুদ্ধকরণ ট্যাবলেট ব্যবহার করুন।\n২) ডায়রিয়া হলে দ্রুত ওরস্যালাইন খাওয়ান এবং নিকটস্থ স্বাস্থ্যকেন্দ্রে যান।\n৩) বাসি বা পানিতে ভেজা খাবার খাবেন না।`;
    followUps = ['প্রস্তুতি গাইড পড়ুন', 'জরুরি চিকিৎসা সহায়তা দেখুন'];
  } else if (q.includes('সাহায্য') || q.includes('রিপোর্ট') || q.includes('অনুদান')) {
    answerBn = `আপনার এলাকার পরিস্থিতি জানাতে 'কমিউনিটি রিপোর্ট' পাতায় ছবি ও বিবরণ জমা দিতে পারেন। সাহায্যের প্রয়োজনে 'জরুরি সহায়তা' ফর্ম পূরণ করুন, অথবা বন্যার্তদের পাশে দাঁড়াতে 'অনুদান' পাতায় ডেমো সহায়তা কার্যক্রমগুলো দেখুন।`;
    followUps = ['কমিউনিটি রিপোর্ট পাঠান', 'অনুদান কার্যক্রম দেখুন'];
  }

  return {
    answerBn,
    followUpSuggestionsBn: followUps,
    dataModeNoteBn:
      'AI বিশ্লেষণ — ডেমো ডেটা (বাস্তব সময়ের সরকারি নির্দেশনা নয়; জরুরি প্রয়োজনে ৯৯৯ বা ১০৯০ ব্যবহার করুন)',
    isDemoFallback: true,
    modelUsed: 'deltashield-bn-demo-assistant',
  };
}

export interface CropVisionResult {
  conditionBn: string;
  confidenceLabelBn: string;
  severityBn: 'উচ্চ সতর্কতা' | 'মাঝারি পর্যবেক্ষণ' | 'স্বাভাবিক লক্ষণ';
  adviceStepsBn: string[];
  disclaimerBn: string;
  isDemoData: boolean;
}

export async function analyzeCropPhotoServer(params: {
  cropType: string;
  note?: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<CropVisionResult> {
  const ai = getGeminiClient();

  if (ai && params.imageBase64 && params.mimeType) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            inlineData: {
              data: params.imageBase64,
              mimeType: params.mimeType,
            },
          },
          {
            text: `ফসলের ধরন: ${params.cropType}। কৃষকের নোট: ${params.note || 'বন্যার পানির প্রভাব'}। ছবিটি দেখে বাংলায় সংক্ষিপ্ত প্রাথমিক পর্যবেক্ষণ, রোগ/জলাবদ্ধতা সন্দেহের লক্ষণ এবং ৩টি করণীয় পরামর্শ দিন। এটি কৃষি অফিসারের চূড়ান্ত রোগ নির্ণয় নয় তা স্পষ্ট করুন।`,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              conditionBn: { type: Type.STRING },
              confidenceLabelBn: { type: Type.STRING },
              severityBn: { type: Type.STRING },
              adviceStepsBn: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['conditionBn', 'confidenceLabelBn', 'adviceStepsBn'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        conditionBn?: string;
        confidenceLabelBn?: string;
        severityBn?: string;
        adviceStepsBn?: string[];
      };
      if (parsed.conditionBn) {
        return {
          conditionBn: parsed.conditionBn,
          confidenceLabelBn: parsed.confidenceLabelBn || 'AI প্রাথমিক পর্যবেক্ষণ (Gemini)',
          severityBn:
            parsed.severityBn === 'উচ্চ সতর্কতা' || parsed.severityBn === 'স্বাভাবিক লক্ষণ'
              ? parsed.severityBn
              : 'মাঝারি পর্যবেক্ষণ',
          adviceStepsBn: parsed.adviceStepsBn?.slice(0, 4) ?? [],
          disclaimerBn:
            'এটি AI-ভিত্তিক প্রাথমিক পর্যবেক্ষণ মাত্র। চূড়ান্ত রোগ নির্ণয় ও সার-ওষুধের মাত্রার জন্য উপজেলা কৃষি অফিসের সাথে পরামর্শ করুন।',
          isDemoData: false,
        };
      }
    } catch {
      // Fallback to honest demo inspection result below
    }
  }

  return {
    conditionBn: `${params.cropType} ফসলে অতিরিক্ত আর্দ্রতা বা বন্যার পানির কারণে পাতা হলুদ হওয়া ও গোড়া দুর্বল হওয়ার প্রাথমিক ঝুঁকি চিহ্নিত হয়েছে (ডেমো বিশ্লেষণ)।`,
    confidenceLabelBn: 'AI বিশ্লেষণ — ডেমো ডেটা (প্রাথমিক পর্যবেক্ষণ)',
    severityBn: 'মাঝারি পর্যবেক্ষণ',
    adviceStepsBn: [
      'জমি থেকে জমে থাকা অতিরিক্ত পানি দ্রুত নালা কেটে বের করার ব্যবস্থা করুন।',
      'পানি নেমে যাওয়ার পর পচা বা পাতায় দাগযুক্ত অংশ সরিয়ে ফেলুন এবং ইউরিয়া সার প্রয়োগ সাময়িকভাবে স্থগিত রাখুন।',
      'আক্রান্ত ফসলের ছবি ও অবস্থানসহ নিকটস্থ উপ-সহকারী কৃষি কর্মকর্তার পরামর্শ নিন অথবা কৃষি সহায়তা বিভাগে আবেদন করুন।',
    ],
    disclaimerBn:
      'সতর্কতা: এটি ডেমো প্রদর্শনের জন্য AI প্রাথমিক মূল্যায়ন। এটি নিশ্চিত পরীক্ষাগার বা কৃষি কর্মকর্তার রোগ নির্ণয় নয়।',
    isDemoData: true,
  };
}

