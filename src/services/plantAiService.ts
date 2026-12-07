import { BOTANICAL_IMAGES } from '../data/botanicalData';
import {
  ChatMessage,
  DoctorDiagnosisRequest,
  DoctorDiagnosisResult,
  ScanReport,
} from '../types/plant';

/**
 * Plant Care AI Service Adapter
 * ------------------------------------------------------------
 * Structured for future FastAPI backend integration:
 *   POST ${API_BASE_URL}/api/v1/scanner/analyze
 *   POST ${API_BASE_URL}/api/v1/doctor/diagnose
 *   POST ${API_BASE_URL}/api/v1/assistant/chat
 *
 * Currently runs in transparent Demo Analysis Mode with clearly
 * labeled simulated outputs so zero fake backend promises are made.
 */

export const PLANT_AI_API_CONFIG = {
  baseUrl: import.meta.env.VITE_FASTAPI_BASE_URL || '',
  mode: 'gemini' as 'demo' | 'fastapi' | 'gemini',
};

async function imageUrlToBase64(
  imageUrl: string
): Promise<{ base64: string; mimeType: string }> {
  if (imageUrl.startsWith('data:')) {
    const match = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      throw new Error('Invalid image data format.');
    }
    return {
      mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
      base64: match[2],
    };
  }

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error('Could not load selected plant image.');
  }
  const blob = await response.blob();
  const mimeType =
    blob.type === 'image/png' || blob.type === 'image/webp' ? blob.type : 'image/jpeg';

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode image.'));
    reader.readAsDataURL(blob);
  });

  return { base64, mimeType };
}

export async function analyzePlantScan(
  imagePreviewUrl: string,
  hintName?: string
): Promise<ScanReport> {
  const { base64, mimeType } = await imageUrlToBase64(imagePreviewUrl);
  const res = await fetch('/api/scanner/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType,
      hintName,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Plant scanner could not analyze this photo right now.'
    );
  }

  return {
    id: `scan-${Date.now()}`,
    isDemo: false,
    timestamp: new Date().toISOString(),
    imagePreviewUrl,
    plantName: String(data.plantName || 'Houseplant Specimen'),
    scientificName: String(data.scientificName || 'Botanical cultivar'),
    healthScore: Number(data.healthScore) || 85,
    healthStatus:
      data.healthStatus === 'Critical' || data.healthStatus === 'Needs Attention'
        ? data.healthStatus
        : 'Healthy',
    detectedIssue: String(data.detectedIssue || 'Foliar inspection complete'),
    confidenceScore: Number(data.confidenceScore) || 90,
    symptomsDetected: Array.isArray(data.symptomsDetected) ? data.symptomsDetected.map(String) : [],
    possibleCauses: Array.isArray(data.possibleCauses) ? data.possibleCauses.map(String) : [],
    treatmentRecommendations: Array.isArray(data.treatmentRecommendations)
      ? data.treatmentRecommendations.map(String)
      : [],
    preventionTips: Array.isArray(data.preventionTips) ? data.preventionTips.map(String) : [],
    recommendedWateringDays: Number(data.recommendedWateringDays) || 7,
    recommendedSunlight: String(data.recommendedSunlight || 'Bright indirect light'),
  };
}

export async function diagnosePlantSymptoms(
  req: DoctorDiagnosisRequest
): Promise<DoctorDiagnosisResult> {
  let imagePayload: { imageBase64?: string; mimeType?: string } = {};
  if (req.imagePreviewUrl) {
    const encoded = await imageUrlToBase64(req.imagePreviewUrl);
    imagePayload = { imageBase64: encoded.base64, mimeType: encoded.mimeType };
  }

  const res = await fetch('/api/doctor/diagnose', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      plantName: req.plantName,
      symptoms: req.symptoms,
      description: req.description,
      ...imagePayload,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Plant Doctor could not complete the diagnosis right now.'
    );
  }

  return {
    id: `diag-${Date.now()}`,
    isDemo: false,
    timestamp: new Date().toISOString(),
    summaryTitle: String(data.summaryTitle || `Care Triage (${req.plantName})`),
    severity:
      data.severity === 'Critical' || data.severity === 'Healthy'
        ? data.severity
        : 'Needs Attention',
    possibleCauses: Array.isArray(data.possibleCauses)
      ? (data.possibleCauses as DoctorDiagnosisResult['possibleCauses'])
      : [],
    immediateTreatments: Array.isArray(data.immediateTreatments)
      ? data.immediateTreatments.map(String)
      : [],
    environmentAdjustments: Array.isArray(data.environmentAdjustments)
      ? data.environmentAdjustments.map(String)
      : [],
    preventiveCare: Array.isArray(data.preventiveCare) ? data.preventiveCare.map(String) : [],
    suggestedReminder: (data.suggestedReminder as DoctorDiagnosisResult['suggestedReminder']) || {
      type: 'Watering',
      notes: `Follow-up check for ${req.plantName}`,
      daysFromNow: 3,
    },
  };
}

export async function askPlantAssistant(
  prompt: string,
  history: ChatMessage[],
  collectionSummary?: string
): Promise<string> {
  const res = await fetch('/api/assistant/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      history: history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      collectionSummary,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || typeof data.reply !== 'string') {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Botanical Assistant could not respond right now.'
    );
  }

  return data.reply;
}

const DEMO_SCAN_PROFILES: Omit<ScanReport, 'id' | 'timestamp' | 'imagePreviewUrl' | 'isDemo'>[] = [
  {
    plantName: 'Golden Pothos',
    scientificName: 'Epipremnum aureum',
    healthScore: 61,
    healthStatus: 'Needs Attention',
    detectedIssue: 'Early Nitrogen Chlorosis & Dry Tip Stress',
    confidenceScore: 92,
    symptomsDetected: [
      'Interveinal yellowing along outer leaf margins',
      'Dry necrotic crispness at the apical leaf tip',
      'Slight loss of deep chlorophyll saturation',
    ],
    possibleCauses: [
      'Irregular moisture cycles alternating between saturated and bone-dry soil',
      'Mineral salt accumulation from unfiltered tap water',
      'Depleted potting substrate nitrogen after 8+ months without feeding',
    ],
    treatmentRecommendations: [
      'Flush potting medium thoroughly with room-temperature filtered water to leach excess mineral salts.',
      'Prune severely browned tips cleanly with sterilized shears just above healthy tissue.',
      'Apply a half-strength balanced liquid fertilizer (10-10-10) on the next scheduled watering.',
      'Check drainage holes to ensure excess water escapes freely within 60 seconds.',
    ],
    preventionTips: [
      'Water only when the top 2 inches of soil feel dry to the touch.',
      'Maintain ambient humidity between 45% and 60% away from heating vents.',
      'Refresh top 2 inches of potting compost every spring.',
    ],
    recommendedWateringDays: 7,
    recommendedSunlight: 'Medium to bright indirect light',
  },
  {
    plantName: 'Swiss Cheese Plant',
    scientificName: 'Monstera deliciosa',
    healthScore: 95,
    healthStatus: 'Healthy',
    detectedIssue: 'Vigorous Foliar Growth — No Active Pathology',
    confidenceScore: 96,
    symptomsDetected: [
      'Uniform deep emerald chlorophyll density',
      'Clean margin integrity with natural fenestrations',
      'Firm turgid petioles and upright leaf posture',
    ],
    possibleCauses: [
      'Optimal photosynthetic balance from bright indirect window exposure',
      'Well-aerated chunky aroid substrate supporting healthy root oxygenation',
    ],
    treatmentRecommendations: [
      'Continue current 7-day watering cadence once top 2 inches dry.',
      'Wipe broad leaf surfaces bi-weekly with a damp microfiber cloth to maximize light capture.',
      'Guide new aerial roots gently toward a damp sphagnum moss pole.',
    ],
    preventionTips: [
      'Rotate container 90 degrees every 10 days for balanced stem posture.',
      'Avoid moving into direct midday glare which can scorch juvenile leaves.',
    ],
    recommendedWateringDays: 7,
    recommendedSunlight: 'Bright indirect light',
  },
  {
    plantName: 'Fiddle Leaf Fig',
    scientificName: 'Ficus lyrata',
    healthScore: 74,
    healthStatus: 'Needs Attention',
    detectedIssue: 'Mild Hydration Stress & Light Acclimation',
    confidenceScore: 89,
    symptomsDetected: [
      'Slight downward curl on lower canopy leaves',
      'Minor dry edge speckling along older mid-canopy foliage',
    ],
    possibleCauses: [
      'Draft exposure near window glass or HVAC supply registers',
      'Rootball drying slightly too deeply between watering intervals',
    ],
    treatmentRecommendations: [
      'Soak rootball evenly with 20°C water until 10% drains into the saucer, then empty saucer.',
      'Relocate at least 3 feet away from cold drafts or direct radiator airflow.',
      'Hold off fertilizing for 3 weeks while turgor stabilizes.',
    ],
    preventionTips: [
      'Keep indoor temperature steady between 19°C and 25°C.',
      'Use a wooden moisture dowel before each watering session.',
    ],
    recommendedWateringDays: 9,
    recommendedSunlight: 'Bright filtered sun',
  },
  {
    plantName: 'Orbifolia Prayer Plant',
    scientificName: 'Goeppertia orbifolia',
    healthScore: 88,
    healthStatus: 'Healthy',
    detectedIssue: 'Healthy Canopy · Monitor Ambient Humidity',
    confidenceScore: 91,
    symptomsDetected: [
      'Crisp silver-green foliar striping across broad blades',
      'Minor marginal dryness on one outer leaf',
    ],
    possibleCauses: [
      'Ambient room humidity dipping below 50% during dry afternoons',
      'Trace chlorine sensitivity in municipal tap water',
    ],
    treatmentRecommendations: [
      'Use distilled, rainwater, or rested filtered water for all future irrigations.',
      'Group near other tropical foliage or place near a cool-mist humidifier.',
    ],
    preventionTips: [
      'Keep out of direct sunbeams that bleach the silver leaf bands.',
      'Inspect leaf undersides weekly for early signs of spider mites.',
    ],
    recommendedWateringDays: 5,
    recommendedSunlight: 'Medium indirect shade',
  },
];

export async function analyzePlantScanDemo(
  imagePreviewUrl: string,
  hintName?: string
): Promise<ScanReport> {
  // Future FastAPI hook:
  // if (PLANT_AI_API_CONFIG.mode === 'fastapi') { ...fetch(`${PLANT_AI_API_CONFIG.baseUrl}/api/v1/scanner/analyze`) }
  await new Promise((resolve) => setTimeout(resolve, 1800));

  let chosen = DEMO_SCAN_PROFILES[1];
  const lower = `${hintName || ''} ${imagePreviewUrl}`.toLowerCase();

  if (
    imagePreviewUrl === BOTANICAL_IMAGES.leafDiagnostics ||
    lower.includes('diag') ||
    lower.includes('yellow') ||
    lower.includes('pothos') ||
    lower.includes('spot')
  ) {
    chosen = DEMO_SCAN_PROFILES[0];
  } else if (lower.includes('fiddle') || lower.includes('ficus')) {
    chosen = DEMO_SCAN_PROFILES[2];
  } else if (lower.includes('calathea') || lower.includes('orbifolia')) {
    chosen = DEMO_SCAN_PROFILES[3];
  } else if (lower.includes('monstera')) {
    chosen = DEMO_SCAN_PROFILES[1];
  } else if (imagePreviewUrl.startsWith('data:')) {
    // Deterministic selection for uploaded photos in demo mode
    const idx = imagePreviewUrl.length % DEMO_SCAN_PROFILES.length;
    chosen = DEMO_SCAN_PROFILES[idx];
  }

  return {
    id: `scan-${Date.now()}`,
    isDemo: true,
    timestamp: new Date().toISOString(),
    imagePreviewUrl,
    ...chosen,
  };
}

export async function diagnosePlantSymptomsDemo(
  req: DoctorDiagnosisRequest
): Promise<DoctorDiagnosisResult> {
  await new Promise((resolve) => setTimeout(resolve, 1100));

  const symptoms = req.symptoms;
  const text = req.description.toLowerCase();

  const hasYellow = symptoms.includes('Yellow leaves') || text.includes('yellow');
  const hasBrownTips = symptoms.includes('Brown leaf tips') || text.includes('brown');
  const hasWilting = symptoms.includes('Wilting') || text.includes('wilt') || text.includes('droop');
  const hasSpots = symptoms.includes('Leaf spots') || text.includes('spot') || text.includes('fung');
  const hasRoot = symptoms.includes('Root problems') || text.includes('rot') || text.includes('mush');

  if (hasSpots) {
    return {
      id: `diag-${Date.now()}`,
      isDemo: true,
      timestamp: new Date().toISOString(),
      summaryTitle: `Foliar Spotting & Moisture Imbalance (${req.plantName || 'Indoor Specimen'})`,
      severity: 'Critical',
      possibleCauses: [
        {
          cause: 'Fungal or Bacterial Leaf Spot',
          likelihoodLabel: 'High Match',
          likelihoodPercent: 86,
          explanation:
            'Dark lesions with pale yellow halos typically form when droplets sit on leaves overnight in stagnant airflow.',
        },
        {
          cause: 'Overhead Misting in Low Ventilation',
          likelihoodLabel: 'Moderate Match',
          likelihoodPercent: 64,
          explanation:
            'Surface moisture lingering on leaf cuticles creates a microclimate for spore germination.',
        },
        {
          cause: 'Cold Water Shock',
          likelihoodLabel: 'Secondary Factor',
          likelihoodPercent: 32,
          explanation:
            'Watering tropical foliage with chilled tap water can rupture epidermal leaf cells.',
        },
      ],
      immediateTreatments: [
        'Isolate the plant from neighboring specimens to prevent cross-leaf spore transfer.',
        'Remove heavily spotted leaves using alcohol-wiped pruning snips.',
        'Stop all foliar misting immediately; water exclusively at the soil line.',
        'Apply a gentle copper soap or neem botanical spray in the evening.',
      ],
      environmentAdjustments: [
        'Increase gentle room air circulation with an oscillating fan set on low.',
        'Shift to morning watering so excess surface moisture evaporates quickly.',
      ],
      preventiveCare: [
        'Sanitize pruning shears between cuts with 70% isopropyl alcohol.',
        'Space pots 15–20 cm apart so foliage never stays damp against neighbors.',
      ],
      suggestedReminder: {
        type: 'Pruning',
        notes: `Re-inspect ${req.plantName || 'plant'} foliage for new spots and clean shears.`,
        daysFromNow: 3,
      },
    };
  }

  if (hasRoot || (hasYellow && hasWilting)) {
    return {
      id: `diag-${Date.now()}`,
      isDemo: true,
      timestamp: new Date().toISOString(),
      summaryTitle: `Root Oxygenation Deficit & Over-Saturation (${req.plantName || 'Indoor Specimen'})`,
      severity: 'Critical',
      possibleCauses: [
        {
          cause: 'Compacted Soil & Early Root Rot',
          likelihoodLabel: 'High Match',
          likelihoodPercent: 88,
          explanation:
            'Simultaneous yellowing and wilting while soil remains damp indicates impaired root water uptake.',
        },
        {
          cause: 'Blocked Drainage Saucer',
          likelihoodLabel: 'Moderate Match',
          likelihoodPercent: 70,
          explanation:
            'Standing water in cachepots starves fine feeder roots of dissolved oxygen within 48 hours.',
        },
      ],
      immediateTreatments: [
        'Slide the rootball gently out of the pot and inspect roots; healthy roots are firm and cream-tan, not black or slimy.',
        'Trim any mushy, foul-smelling roots cleanly and dust cuts with cinnamon or activated charcoal.',
        'Repot into fresh, chunky airy mix (30% perlite/bark) in a pot with open bottom drainage.',
      ],
      environmentAdjustments: [
        'Place in bright indirect warmth to accelerate healthy transpiration recovery.',
        'Withhold watering for 5–7 days after repotting until top 2 inches dry.',
      ],
      preventiveCare: [
        'Always empty decorative outer cover pots 15 minutes after watering.',
        'Use moisture depth checks rather than a fixed calendar date alone.',
      ],
      suggestedReminder: {
        type: 'Repotting',
        notes: `Check root recovery & substrate moisture for ${req.plantName || 'plant'}.`,
        daysFromNow: 4,
      },
    };
  }

  return {
    id: `diag-${Date.now()}`,
    isDemo: true,
    timestamp: new Date().toISOString(),
    summaryTitle: hasBrownTips
      ? `Low Ambient Humidity & Mineral Salt Stress (${req.plantName || 'Indoor Specimen'})`
      : `Hydration & Nutrient Balance Review (${req.plantName || 'Indoor Specimen'})`,
    severity: 'Needs Attention',
    possibleCauses: [
      {
        cause: hasBrownTips ? 'Dry Indoor Air & Tap Mineral Accumulation' : 'Inconsistent Soil Moisture Rhythm',
        likelihoodLabel: 'High Match',
        likelihoodPercent: 84,
        explanation:
          'Leaf tips are the final transpiration endpoint, accumulating dissolved salts and showing crispness first when air is dry.',
      },
      {
        cause: 'Seasonal Light Shift',
        likelihoodLabel: 'Moderate Match',
        likelihoodPercent: 58,
        explanation:
          'Lower ambient light slows photosynthesis, reducing water demand and stressing older basal leaves.',
      },
    ],
    immediateTreatments: [
      'Leach soil pot with 2x pot-volume of filtered water to rinse accumulated mineral salts.',
      'Trim browned margins neatly following the natural contour of the leaf.',
      'Check top 2–3 inches of soil before resuming regular hydration.',
    ],
    environmentAdjustments: [
      'Target 45–60% relative humidity away from direct heater or AC vents.',
      'Move closer to an unobstructed east or bright filtered south window.',
    ],
    preventiveCare: [
      'Switch to filtered, rain, or rested water for sensitive tropical foliage.',
      'Feed lightly only during active spring/summer growth flushes.',
    ],
    suggestedReminder: {
      type: 'Watering',
      notes: `Flush & inspect leaf tips on ${req.plantName || 'plant'}.`,
      daysFromNow: 5,
    },
  };
}

export async function askPlantAssistantDemo(
  prompt: string,
  _history: ChatMessage[]
): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 650));

  const q = prompt.toLowerCase();

  if (q.includes('yellow')) {
    return 'Yellow leaves most commonly point to moisture imbalance—usually soil staying wet too long around the roots. Before watering again, press a finger 2 inches into the mix: if it feels cool and damp, wait 2–3 days and ensure the decorative outer pot has zero standing water. If only the lowest single leaf is yellowing while new leaves look strong, that is often normal natural leaf retirement.';
  }
  if (q.includes('water') || q.includes('often')) {
    return 'Rather than watering on a strict calendar day, pair a reminder schedule with a quick soil check. Most tropical foliage (Monstera, Pothos, Philodendron) prefers the top 2 inches to dry out (~7 days indoors), Calathea prefers lightly damp soil (~5 days), and Snake Plants or ZZ Plants prefer drying almost completely (~14 days). Water thoroughly until it drains out the bottom, then discard excess tray water.';
  }
  if (q.includes('sunlight') || q.includes('light')) {
    return 'Most houseplants thrive in bright indirect light—meaning the plant can see a wide patch of sky through a window without harsh midday sunbeams hitting the leaves directly. East-facing windows give gentle morning sun ideal for almost every tropical plant, while south or west windows benefit from a sheer curtain or placing plants 3–5 feet back.';
  }
  if (q.includes('fung') || q.includes('spot') || q.includes('mold') || q.includes('infect')) {
    return 'To treat fungal leaf spots cleanly: 1) Isolate the plant temporarily, 2) Snip off heavily spotted leaves with alcohol-cleaned shears, 3) Stop misting the foliage and water only at the soil surface in the morning, and 4) Improve air circulation. For active spread, apply a gentle potassium bicarbonate or diluted neem oil spray onto dry leaves out of direct sun.';
  }
  if (q.includes('fertiliz') || q.includes('feed') || q.includes('grow')) {
    return 'Feed actively growing houseplants every 3–4 weeks during spring and summer using a balanced liquid fertilizer diluted to half the bottle strength. Pause fertilizing in late autumn and winter when daylight shortens, and never fertilize bone-dry or stressed rootballs—water plainly first.';
  }

  return `Great botanical question! In Demo Assistant Mode, here is a general care check for "${prompt}": inspect soil moisture at 2 inches deep, confirm your container has clear drainage holes, verify bright indirect sky view, and check leaf undersides for pests. Connect a FastAPI backend endpoint anytime for plant-specific vision & LLM guidance.`;
}
