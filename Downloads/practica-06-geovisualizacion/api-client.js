/**
 * PhytoAtlas — Módulo ES Cliente 100% Frontend
 * Proporciona catálogo de especies, geocodificación (Open-Meteo),
 * clima y radiación (Open-Meteo + NASA POWER), suelo (SoilGrids),
 * ocurrencias botánicas (GBIF) y persistencia local en localStorage.
 */

const STORAGE_KEYS = {
  HISTORY: 'phytoatlas_history_v1',
  REPORTS: 'phytoatlas_reports_v1',
  CACHE: 'phytoatlas_geo_cache_v1'
};

export const SPECIES_CATALOG = [
  {
    id: 1,
    nombre: 'Maíz',
    nombre_cientifico: 'Zea mays',
    categoria: 'Cereal',
    temp_min: 18,
    temp_max: 32,
    temp_opt: 25,
    agua_opt: 78,
    luz_opt: 82,
    nutrientes_opt: 70,
    co2_opt: 450,
    precip_opt_mm_year: 800,
    solar_opt_kwh_m2_day: 5.5,
    ph_opt: 6.5,
    soil_pref: 'franco profundo',
    color_hex: '#69a65f',
    descripcion: 'Cereal de crecimiento rápido con alta demanda hídrica y térmica.'
  },
  {
    id: 2,
    nombre: 'Frijol',
    nombre_cientifico: 'Phaseolus vulgaris',
    categoria: 'Leguminosa',
    temp_min: 16,
    temp_max: 30,
    temp_opt: 24,
    agua_opt: 72,
    luz_opt: 70,
    nutrientes_opt: 62,
    co2_opt: 430,
    precip_opt_mm_year: 700,
    solar_opt_kwh_m2_day: 5.0,
    ph_opt: 6.3,
    soil_pref: 'franco bien drenado',
    color_hex: '#70ad74',
    descripcion: 'Leguminosa fijadora de nitrógeno adaptada a climas cálidos templados.'
  },
  {
    id: 3,
    nombre: 'Tomate',
    nombre_cientifico: 'Solanum lycopersicum',
    categoria: 'Hortaliza',
    temp_min: 17,
    temp_max: 30,
    temp_opt: 23,
    agua_opt: 75,
    luz_opt: 76,
    nutrientes_opt: 78,
    co2_opt: 450,
    precip_opt_mm_year: 650,
    solar_opt_kwh_m2_day: 5.2,
    ph_opt: 6.2,
    soil_pref: 'franco con materia orgánica',
    color_hex: '#4b9b65',
    descripcion: 'Hortaliza sensible a heladas con demanda de agua regular.'
  },
  {
    id: 4,
    nombre: 'Arabidopsis thaliana',
    nombre_cientifico: 'Arabidopsis thaliana',
    categoria: 'Planta modelo',
    temp_min: 16,
    temp_max: 27,
    temp_opt: 22,
    agua_opt: 58,
    luz_opt: 66,
    nutrientes_opt: 55,
    co2_opt: 420,
    precip_opt_mm_year: 600,
    solar_opt_kwh_m2_day: 4.5,
    ph_opt: 6.5,
    soil_pref: 'franco con buen drenaje',
    color_hex: '#82b96e',
    descripcion: 'Planta modelo de ciclo corto para estudios de genética vegetal.'
  },
  {
    id: 5,
    nombre: 'Girasol',
    nombre_cientifico: 'Helianthus annuus',
    categoria: 'Oleaginosa',
    temp_min: 18,
    temp_max: 34,
    temp_opt: 26,
    agua_opt: 66,
    luz_opt: 88,
    nutrientes_opt: 68,
    co2_opt: 440,
    precip_opt_mm_year: 550,
    solar_opt_kwh_m2_day: 6.0,
    ph_opt: 6.5,
    soil_pref: 'franco bien drenado',
    color_hex: '#69a85f',
    descripcion: 'Especie heliófila con alta demanda de radiación solar.'
  },
  {
    id: 6,
    nombre: 'Lavanda',
    nombre_cientifico: 'Lavandula angustifolia',
    categoria: 'Aromática',
    temp_min: 12,
    temp_max: 30,
    temp_opt: 21,
    agua_opt: 38,
    luz_opt: 80,
    nutrientes_opt: 45,
    co2_opt: 420,
    precip_opt_mm_year: 550,
    solar_opt_kwh_m2_day: 5.8,
    ph_opt: 6.8,
    soil_pref: 'ligero y bien drenado',
    color_hex: '#65986c',
    descripcion: 'Aromática mediterránea tolerante a sequía en suelos bien drenados.'
  },
  {
    id: 7,
    nombre: 'Agave azul',
    nombre_cientifico: 'Agave tequilana',
    categoria: 'Suculenta',
    temp_min: 15,
    temp_max: 34,
    temp_opt: 24,
    agua_opt: 40,
    luz_opt: 90,
    nutrientes_opt: 50,
    co2_opt: 420,
    precip_opt_mm_year: 750,
    solar_opt_kwh_m2_day: 6.2,
    ph_opt: 6.7,
    soil_pref: 'volcánico franco-arenoso',
    color_hex: '#4f9a8f',
    descripcion: 'Metabolismo CAM adaptado a alta insolación y baja humedad.'
  },
  {
    id: 8,
    nombre: 'Cafeto arábica',
    nombre_cientifico: 'Coffea arabica',
    categoria: 'Arbusto tropical',
    temp_min: 15,
    temp_max: 25,
    temp_opt: 20,
    agua_opt: 82,
    luz_opt: 60,
    nutrientes_opt: 76,
    co2_opt: 440,
    precip_opt_mm_year: 1500,
    solar_opt_kwh_m2_day: 4.6,
    ph_opt: 5.8,
    soil_pref: 'volcánico rico en humus',
    color_hex: '#3d8b5e',
    descripcion: 'Cultivo de montaña que requiere sombra parcial y suelos ligeramente ácidos.'
  }
];

// --- Utilidades internas ---
function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn('[PhytoAtlas] Error guardando en localStorage:', err);
  }
}

async function fetchJson(url, timeoutMs = 9000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// --- 1. Búsqueda de lugares / geocodificación (Open-Meteo Geocoding) ---
export async function searchPlaces(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=es&format=json`;
    const data = await fetchJson(url, 8000);
    return (data.results || []).map((item) => ({
      id: item.id,
      name: item.name,
      nombre: item.name,
      country: item.country || '',
      pais: item.country || '',
      admin1: item.admin1 || '',
      lat: item.latitude,
      lon: item.longitude,
      latitude: item.latitude,
      longitude: item.longitude,
      elevation: item.elevation ?? 0,
      label: [item.name, item.admin1, item.country].filter(Boolean).join(', ')
    }));
  } catch {
    return [];
  }
}

// --- 2. Ocurrencias globales GBIF ---
export async function getGlobalOccurrences(speciesOrParams = {}) {
  let scientificName = '';
  let lat = null;
  let lon = null;
  let limit = 40;

  if (typeof speciesOrParams === 'string') {
    scientificName = speciesOrParams;
  } else if (speciesOrParams && typeof speciesOrParams === 'object') {
    scientificName = speciesOrParams.scientificName || speciesOrParams.nombre_cientifico || speciesOrParams.species || '';
    lat = speciesOrParams.lat ?? null;
    lon = speciesOrParams.lon ?? null;
    limit = speciesOrParams.limit ?? 40;
  }

  try {
    const params = new URLSearchParams({
      kingdomKey: '6',
      hasCoordinate: 'true',
      limit: String(limit)
    });

    if (scientificName) {
      params.set('scientificName', scientificName);
    }
    if (typeof lat === 'number' && typeof lon === 'number') {
      const delta = 2.5;
      params.set('decimalLatitude', `${(lat - delta).toFixed(2)},${(lat + delta).toFixed(2)}`);
      params.set('decimalLongitude', `${(lon - delta).toFixed(2)},${(lon + delta).toFixed(2)}`);
    }

    const url = `https://api.gbif.org/v1/occurrence/search?${params.toString()}`;
    const data = await fetchJson(url, 9500);
    const results = (data.results || [])
      .filter((r) => typeof r.decimalLatitude === 'number' && typeof r.decimalLongitude === 'number')
      .map((r) => ({
        key: r.key,
        scientificName: r.species || r.scientificName || 'Plantae',
        species: r.species || r.scientificName || 'Plantae',
        family: r.family || 'Plantae',
        lat: r.decimalLatitude,
        lon: r.decimalLongitude,
        latitude: r.decimalLatitude,
        longitude: r.decimalLongitude,
        country: r.country || '',
        year: r.year || null
      }));

    return {
      ok: true,
      count: data.count ?? results.length,
      occurrences: results,
      results
    };
  } catch {
    return { ok: false, count: 0, occurrences: [], results: [] };
  }
}

// --- 3. Análisis geoespacial y ecológico en vivo ---
export async function runLiveGeoAnalysis(paramsOrLat, maybeLon, maybeSpecies) {
  let lat = 19.4326;
  let lon = -99.1332;
  let targetSpecies = null;
  let placeName = '';

  if (paramsOrLat && typeof paramsOrLat === 'object') {
    lat = Number(paramsOrLat.lat ?? paramsOrLat.latitude ?? lat);
    lon = Number(paramsOrLat.lon ?? paramsOrLat.longitude ?? lon);
    targetSpecies = paramsOrLat.species || paramsOrLat.especie || null;
    placeName = paramsOrLat.placeName || paramsOrLat.lugar || '';
  } else {
    lat = Number(paramsOrLat ?? lat);
    lon = Number(maybeLon ?? lon);
    targetSpecies = maybeSpecies || null;
  }

  const [meteoRes, nasaRes, soilRes, gbifRes] = await Promise.allSettled([
    fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=precipitation_sum&timezone=auto&forecast_days=7`, 9000),
    fetchJson(`https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN,T2M,PRECTOTCORR&community=AG&longitude=${lon.toFixed(4)}&latitude=${lat.toFixed(4)}&format=JSON`, 10000),
    fetchJson(`https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lon.toFixed(4)}&lat=${lat.toFixed(4)}&property=phh2o&property=soc&depth=0-5cm&value=mean`, 9000),
    getGlobalOccurrences({ lat, lon, scientificName: targetSpecies?.nombre_cientifico || '', limit: 25 })
  ]);

  // Open-Meteo
  let tempCurrent = 21;
  let humidity = 58;
  let windSpeed = 9;
  let elevation = 0;
  let precipAnnualEst = 750;

  if (meteoRes.status === 'fulfilled' && meteoRes.value) {
    const m = meteoRes.value;
    elevation = m.elevation ?? 0;
    tempCurrent = m.current?.temperature_2m ?? tempCurrent;
    humidity = m.current?.relative_humidity_2m ?? humidity;
    windSpeed = m.current?.wind_speed_10m ?? windSpeed;
    const sum7d = (m.daily?.precipitation_sum || []).reduce((a, b) => a + (b || 0), 0);
    if (sum7d > 0) precipAnnualEst = Math.round(sum7d * 52);
  }

  // NASA POWER
  let solarKwh = 5.2;
  let tempAnnual = tempCurrent;
  let precipAnnual = precipAnnualEst;

  if (nasaRes.status === 'fulfilled' && nasaRes.value?.properties?.parameter) {
    const p = nasaRes.value.properties.parameter;
    if (typeof p.ALLSKY_SFC_SW_DWN?.ANN === 'number' && p.ALLSKY_SFC_SW_DWN.ANN > 0) {
      solarKwh = Number(p.ALLSKY_SFC_SW_DWN.ANN.toFixed(2));
    }
    if (typeof p.T2M?.ANN === 'number' && p.T2M.ANN > -90) {
      tempAnnual = Number(p.T2M.ANN.toFixed(1));
    }
    if (typeof p.PRECTOTCORR?.ANN === 'number' && p.PRECTOTCORR.ANN >= 0) {
      precipAnnual = Math.round(p.PRECTOTCORR.ANN * 365);
    }
  }

  // SoilGrids
  let soilPh = 6.5;
  let soilSoc = 18.0;
  if (soilRes.status === 'fulfilled' && Array.isArray(soilRes.value?.properties?.layers)) {
    for (const layer of soilRes.value.properties.layers) {
      const meanVal = layer?.depths?.[0]?.values?.mean;
      if (layer.name === 'phh2o' && typeof meanVal === 'number') soilPh = Number((meanVal / 10).toFixed(1));
      if (layer.name === 'soc' && typeof meanVal === 'number') soilSoc = Number((meanVal / 10).toFixed(1));
    }
  }

  const gbifData = gbifRes.status === 'fulfilled'
    ? gbifRes.value
    : { ok: false, count: 0, occurrences: [], results: [] };

  const liveSources = [meteoRes, nasaRes, soilRes, gbifRes].filter((r) => r.status === 'fulfilled').length;

  const env = {
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    latitude: Number(lat.toFixed(4)),
    longitude: Number(lon.toFixed(4)),
    placeName: placeName || `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`,
    elevation,
    temperature: tempAnnual,
    temp_c: tempAnnual,
    current_temp_c: tempCurrent,
    humidity,
    humidity_pct: humidity,
    wind_speed_kmh: windSpeed,
    precip_mm_year: precipAnnual,
    solar_kwh_m2_day: solarKwh,
    ph: soilPh,
    soil_ph: soilPh,
    soil_soc: soilSoc,
    co2_ppm: 424
  };

  // Evaluación ecológica para todas las especies del catálogo
  const evaluations = SPECIES_CATALOG.map((sp) => {
    const tempDiff = Math.abs(env.temperature - sp.temp_opt);
    const tempScore = clamp(100 - tempDiff * 7, 0, 100);

    const precipDiff = Math.abs(env.precip_mm_year - sp.precip_opt_mm_year);
    const precipScore = clamp(100 - (precipDiff / Math.max(sp.precip_opt_mm_year, 300)) * 100, 0, 100);

    const solarDiff = Math.abs(env.solar_kwh_m2_day - sp.solar_opt_kwh_m2_day);
    const solarScore = clamp(100 - solarDiff * 18, 0, 100);

    const phDiff = Math.abs(env.soil_ph - sp.ph_opt);
    const phScore = clamp(100 - phDiff * 35, 0, 100);

    const score = Math.round(tempScore * 0.35 + precipScore * 0.30 + solarScore * 0.15 + phScore * 0.20);

    return {
      ...sp,
      species_id: sp.id,
      score,
      suitability: score,
      status: score >= 80 ? 'Óptima' : score >= 60 ? 'Moderada' : score >= 40 ? 'Marginal' : 'Baja',
      factors: {
        tempScore: Math.round(tempScore),
        precipScore: Math.round(precipScore),
        solarScore: Math.round(solarScore),
        phScore: Math.round(phScore)
      }
    };
  }).sort((a, b) => b.score - a.score);

  const selectedEval = targetSpecies
    ? evaluations.find((e) => e.id === targetSpecies.id || e.nombre_cientifico === targetSpecies.nombre_cientifico) || evaluations[0]
    : evaluations[0];

  return {
    ok: true,
    mode: liveSources > 0 ? 'live' : 'fallback',
    liveSources,
    environment: env,
    climate: env,
    soil: { ph: soilPh, soc: soilSoc },
    gbif: gbifData,
    occurrences: gbifData.occurrences,
    evaluations,
    rankings: evaluations,
    recommended: selectedEval,
    timestamp: new Date().toISOString()
  };
}

// --- 4. Persistencia local (Historial y Reportes) ---
export function saveAnalysisLocally(analysisRecord) {
  const id = analysisRecord?.id || `ana_${Date.now()}`;
  const entry = {
    ...analysisRecord,
    id,
    savedAt: analysisRecord?.savedAt || new Date().toISOString()
  };

  const history = getLocalHistory();
  history.unshift(entry);
  writeJson(STORAGE_KEYS.HISTORY, history.slice(0, 50));

  const reports = getLocalReports();
  reports.unshift(entry);
  writeJson(STORAGE_KEYS.REPORTS, reports.slice(0, 50));

  return entry;
}

export function getSavedAnalysisById(id) {
  const history = getLocalHistory();
  return history.find((item) => String(item.id) === String(id)) || null;
}

export function getLocalHistory() {
  return readJson(STORAGE_KEYS.HISTORY, []);
}

export function getLocalReports() {
  return readJson(STORAGE_KEYS.REPORTS, []);
}