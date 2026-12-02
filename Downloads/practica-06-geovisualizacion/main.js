import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  SPECIES_CATALOG,
  searchPlaces,
  getGlobalOccurrences,
  runLiveGeoAnalysis,
  saveAnalysisLocally,
  getSavedAnalysisById,
  getLocalHistory,
  getLocalReports
} from './api-client.js';
const $ = (id) => document.getElementById(id);
const API = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? '/api'
  : 'https://TU-SERVIDOR-BACKEND.com/api';

const FALLBACK_SPECIES = [
  {id:1,nombre:'Maíz',nombre_cientifico:'Zea mays',categoria:'Cereal',temp_min:18,temp_max:32,temp_opt:25,agua_opt:78,luz_opt:82,nutrientes_opt:70,co2_opt:450,precip_opt_mm_year:800,solar_opt_kwh_m2_day:5.5,ph_opt:6.5,soil_pref:'franco profundo',color_hex:'#69a65f',descripcion:'Cereal de crecimiento rápido.'},
  {id:2,nombre:'Frijol',nombre_cientifico:'Phaseolus vulgaris',categoria:'Leguminosa',temp_min:16,temp_max:30,temp_opt:24,agua_opt:72,luz_opt:70,nutrientes_opt:62,co2_opt:430,precip_opt_mm_year:700,solar_opt_kwh_m2_day:5,ph_opt:6.3,soil_pref:'franco bien drenado',color_hex:'#70ad74',descripcion:'Leguminosa de clima cálido templado.'},
  {id:3,nombre:'Tomate',nombre_cientifico:'Solanum lycopersicum',categoria:'Hortaliza',temp_min:17,temp_max:30,temp_opt:23,agua_opt:75,luz_opt:76,nutrientes_opt:78,co2_opt:450,precip_opt_mm_year:650,solar_opt_kwh_m2_day:5.2,ph_opt:6.2,soil_pref:'franco con materia orgánica',color_hex:'#4b9b65',descripcion:'Hortaliza con demanda de agua regular.'},
  {id:4,nombre:'Arabidopsis thaliana',nombre_cientifico:'Arabidopsis thaliana',categoria:'Planta modelo',temp_min:16,temp_max:27,temp_opt:22,agua_opt:58,luz_opt:66,nutrientes_opt:55,co2_opt:420,precip_opt_mm_year:600,solar_opt_kwh_m2_day:4.5,ph_opt:6.5,soil_pref:'franco con buen drenaje',color_hex:'#82b96e',descripcion:'Planta modelo para estudios de genética vegetal.'},
  {id:5,nombre:'Girasol',nombre_cientifico:'Helianthus annuus',categoria:'Oleaginosa',temp_min:18,temp_max:34,temp_opt:26,agua_opt:66,luz_opt:88,nutrientes_opt:68,co2_opt:440,precip_opt_mm_year:550,solar_opt_kwh_m2_day:6,ph_opt:6.5,soil_pref:'franco bien drenado',color_hex:'#69a85f',descripcion:'Especie con alta demanda de radiación solar.'},
  {id:6,nombre:'Lavanda',nombre_cientifico:'Lavandula angustifolia',categoria:'Aromática',temp_min:12,temp_max:30,temp_opt:21,agua_opt:38,luz_opt:80,nutrientes_opt:45,co2_opt:420,precip_opt_mm_year:550,solar_opt_kwh_m2_day:5.8,ph_opt:6.8,soil_pref:'ligero y bien drenado',color_hex:'#65986c',descripcion:'Aromática adaptada a suelos bien drenados.'}
];
const state = {
  apiOnline:false, demoMode:false, demoData:null, species:[...FALLBACK_SPECIES], speciesId:1,
  selected:{name:'Jutiapa, Guatemala',lat:14.291,lon:-89.895}, activeSlot:'A',
  locations:{A:{name:'Jutiapa, Guatemala',lat:14.291,lon:-89.895},B:{name:'Córdoba, España',lat:37.888,lon:-4.779}},
  analyses:{A:null,B:null}, currentAnalysis:null, gbifPoints:[], globe:null, chart:null
};
let toastTimer = null;

function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function fmt(value,digits=1){return value===null||value===undefined||value===''||!Number.isFinite(Number(value))?'—':Number(value).toLocaleString('es-MX',{maximumFractionDigits:digits,minimumFractionDigits:0});}
function notify(message,error=false){const n=$('toast');n.textContent=message;n.classList.toggle('error',error);n.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('show'),4200);}

async function api(path, options = {}) {
  const url = new URL(path, 'http://local.app');
  const pathname = url.pathname;
  const params = url.searchParams;

  if (pathname === '/health') {
    return { ok: true, database: 'connected' };
  }
  if (pathname === '/especies') {
    return { data: SPECIES_CATALOG };
  }
  if (pathname === '/geo/buscar') {
    return await searchPlaces(params.get('name') || '');
  }
  if (pathname === '/geo/ocurrencias') {
    return await getGlobalOccurrences(params.get('species_id'), params.get('limit') || 120);
  }
  if (pathname === '/geo/analisis' && (options.method || 'GET').toUpperCase() === 'GET') {
    return await runLiveGeoAnalysis(
      Number(params.get('lat')),
      Number(params.get('lon')),
      Number(params.get('species_id')),
      params.get('place') || ''
    );
  }
  if (pathname === '/geo/analisis' && (options.method || '').toUpperCase() === 'POST') {
    return saveAnalysisLocally(JSON.parse(options.body));
  }
  if (pathname.startsWith('/geo/analisis/')) {
    const id = Number(pathname.split('/').pop());
    return getSavedAnalysisById(id);
  }
  if (pathname === '/geo/historial') {
    return { data: getLocalHistory(Number(params.get('limit') || 12)) };
  }
  if (pathname === '/geo/reportes') {
    return getLocalReports();
  }
  throw new Error(`Ruta no soportada: ${pathname}`);
}
async function ensureDemoData(){
  if(state.demoData)return state.demoData;
  const res=await fetch('./data/demo.json',{cache:'no-store'});
  if(!res.ok)throw new Error('No se encontró ./data/demo.json');
  state.demoData=await res.json();
  return state.demoData;
}

async function activateDemoMode(){
  state.apiOnline=false;
  state.demoMode=true;
  setApiStatus(false,'Modo demo · datos precargados');
  $('footerDbStatus').textContent='Modo demo activo · ./data/demo.json';
  const banner=$('demoBanner');
  if(banner)banner.hidden=false;
  try{
    const demo=await ensureDemoData();
    const rows=(demo.locations||[]).map((loc,idx)=>({id:idx+1,location_name:loc.name,species_name:selectedSpecies().nombre,latitude:loc.lat,longitude:loc.lon,suitability_score:buildDemoAnalysis(loc,state.speciesId).suitability.score,risk_level:'bajo'}));
    if(rows.length){
      $('rankingList').innerHTML=rows.slice(0,5).map((r,i)=>`<div class="rank-row"><span class="rank-num">${i+1}</span><div><strong>${esc(r.location_name)}</strong><small>${esc(r.species_name)} · demo</small></div><div class="rank-score">${fmt(r.suitability_score)}<small>/ 100</small></div></div>`).join('');
      $('historyCount').textContent=`${rows.length} DEMO`;
      $('historyList').innerHTML=rows.map((r,idx)=>`<div class="history-row"><div class="history-row-info"><strong>${esc(r.location_name)}</strong><small>${Number(r.latitude).toFixed(3)}, ${Number(r.longitude).toFixed(3)}</small></div><div class="history-actions"><button data-demo-slot="A" data-demo-idx="${idx}">A</button><button data-demo-slot="B" data-demo-idx="${idx}">B</button></div></div>`).join('');
      $('historyList').querySelectorAll('[data-demo-idx]').forEach(b=>b.addEventListener('click',()=>{
        const loc=demo.locations[Number(b.dataset.demoIdx)];
        const slot=b.dataset.demoSlot;
        state.locations[slot]={name:loc.name,lat:loc.lat,lon:loc.lon};
        state.selected={...state.locations[slot]};
        state.activeSlot=slot;
        updateLocationUI();
        analyzeLocation(state.locations[slot],slot);
      }));
    }
  }catch(e){console.warn('No se pudo precargar demo.json:',e.message);}
}

function buildDemoAnalysis(loc,speciesId){
  const demo=state.demoData;
  const s=state.species.find(x=>Number(x.id)===Number(speciesId))||selectedSpecies();
  const nearest=(demo?.locations||[]).reduce((best,cur)=>Math.hypot(cur.lat-loc.lat,cur.lon-loc.lon)<Math.hypot(best.lat-loc.lat,best.lon-loc.lon)?cur:best,demo.locations[0]);
  const isSame=Math.hypot(nearest.lat-loc.lat,nearest.lon-loc.lon)<0.25;
  const temp=nearest.climate.open_meteo.current.temperature_c;
  const rain=nearest.climate.nasa_power.annual_precipitation_mm;
  const solar=nearest.climate.nasa_power.mean_solar_radiation_kwh_m2_day;
  const ph=nearest.soil?.pH??6.5;
  const gbifCount=nearest.gbif_by_species?.[String(s.id)]??nearest.biodiversity?.count??15;
  const clamp=v=>Math.max(0,Math.min(100,v));
  const cTemp=clamp(100-Math.abs(temp-Number(s.temp_opt))*5);
  const cRain=clamp(100-(Math.abs(rain-Number(s.precip_opt_mm_year))/Math.max(100,Number(s.precip_opt_mm_year)))*75);
  const cSolar=clamp(100-(Math.abs(solar-Number(s.solar_opt_kwh_m2_day))/Math.max(1,Number(s.solar_opt_kwh_m2_day)))*55);
  const cPh=clamp(100-Math.abs(ph-Number(s.ph_opt))*25);
  const cGbif=gbifCount===0?25:clamp(45+12*Math.log10(gbifCount+1));
  const score=Number(((cTemp*30+cRain*25+cSolar*20+cPh*15+cGbif*10)/100).toFixed(1));
  return{
    available:true,
    location:{name:isSame?nearest.name:`${loc.name} (Demo: ${nearest.name})`,lat:loc.lat,lon:loc.lon},
    species:{id:s.id,name:s.nombre},
    climate:nearest.climate,
    soil:nearest.soil,
    biodiversity:{available:true,count:gbifCount},
    suitability:{
      score,
      components:[
        {key:'temperatura',score:Number(cTemp.toFixed(1))},
        {key:'precipitacion',score:Number(cRain.toFixed(1))},
        {key:'radiacion',score:Number(cSolar.toFixed(1))},
        {key:'ph',score:Number(cPh.toFixed(1))},
        {key:'gbif',score:Number(cGbif.toFixed(1))}
      ]
    },
    risk_level:score>=75?'bajo':score>=50?'moderado':'alto',
    recommendations:[{severity:'good',rule:'modo_demo_offline',message:'Mostrando datos reales precargados desde ./data/demo.json.',recommendation:'Cuando el backend HTTPS esté activo, recarga para consultar en vivo.'}],
    source_quality:{climate_current:'demo',climate_annual:'demo',soil:nearest.soil?.available?'demo':'unavailable',biodiversity:'demo'}
  };
}

function setApiStatus(online,label){state.apiOnline=online;const el=$('apiStatus');el.classList.remove('online','offline','pending');el.classList.add(online?'online':'offline');el.innerHTML=`<i></i><span>${esc(label)}</span>`;$('footerDbStatus').textContent=online?'API FlightPHP · MySQL conectados':'Modo demo · usando datos precargados';}
function selectedSpecies(){return state.species.find(s=>Number(s.id)===Number(state.speciesId))||state.species[0]||FALLBACK_SPECIES[0];}
function fillSpecies(){const s=$('speciesSelect');s.innerHTML=state.species.map(x=>`<option value="${Number(x.id)}">${esc(x.nombre)} · ${esc(x.nombre_cientifico)}</option>`).join('');s.value=String(state.speciesId);updateSpeciesMeta();}
function updateSpeciesMeta(){const s=selectedSpecies();$('speciesMeta').innerHTML=`<b>Óptimos de referencia educativos</b><br>Temp. ${fmt(s.temp_opt)} °C · lluvia ${fmt(s.precip_opt_mm_year,0)} mm/año<br>Radiación ${fmt(s.solar_opt_kwh_m2_day,1)} kWh/m²/día · pH ${fmt(s.ph_opt,1)}<br><span>Estos valores ayudan a comparar, no son una receta universal de cultivo.</span>`;}
function coordsText(loc){return `${Number(loc.lat).toFixed(3)}, ${Number(loc.lon).toFixed(3)}`;}
function updateLocationUI(){const selected=state.selected;$('latInput').value=Number(selected.lat).toFixed(4);$('lonInput').value=Number(selected.lon).toFixed(4);$('placeLabel').value=selected.name||'';$('selectedCoordinate').textContent=`Punto seleccionado: ${Number(selected.lat).toFixed(4)}°, ${Number(selected.lon).toFixed(4)}°`;
  $('aName').textContent=state.locations.A.name;$('aCoords').textContent=coordsText(state.locations.A);$('bName').textContent=state.locations.B.name;$('bCoords').textContent=coordsText(state.locations.B);
  $('compareAName').textContent=state.locations.A.name;$('compareACoords').textContent=coordsText(state.locations.A);$('compareBName').textContent=state.locations.B.name;$('compareBCoords').textContent=coordsText(state.locations.B);
  $('setABtn').classList.toggle('active',state.activeSlot==='A');$('setBBtn').classList.toggle('active',state.activeSlot==='B');$('aBadge').textContent=state.activeSlot==='A'?'SELECCIONADA':'FIJAR AQUÍ';$('bBadge').textContent=state.activeSlot==='B'?'SELECCIONADA':'FIJAR AQUÍ';
  if(state.globe)state.globe.updateSlots(state.locations);
}
function currentInputLocation(){const lat=Number($('latInput').value),lon=Number($('lonInput').value);if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180)throw new Error('Las coordenadas deben estar dentro de latitud ±90° y longitud ±180°.');return {lat,lon,name:$('placeLabel').value.trim()||`${lat.toFixed(3)}, ${lon.toFixed(3)}`};}

// ----- Globo 3D equirectangular WGS84 -----
function latLonVector(lat,lon,radius=2.06){const latR=lat*Math.PI/180,lonR=lon*Math.PI/180;return new THREE.Vector3(radius*Math.cos(latR)*Math.cos(lonR),radius*Math.sin(latR),-radius*Math.cos(latR)*Math.sin(lonR));}
function vectorLatLon(v){const n=v.clone().normalize();let lon=Math.atan2(-n.z,n.x)*180/Math.PI;while(lon>180)lon-=360;while(lon < -180)lon+=360;const lat=Math.asin(Math.max(-1,Math.min(1,n.y)))*180/Math.PI;return {lat,lon};}
function makeStarfield(scene){const positions=[];for(let i=0;i<950;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(9+Math.random()*8);positions.push(v.x,v.y,v.z);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const m=new THREE.PointsMaterial({color:0x9fcfc8,size:0.012,transparent:true,opacity:.65,sizeAttenuation:true});scene.add(new THREE.Points(g,m));}
function initGlobe(){const host=$('globeCanvas');const scene=new THREE.Scene();scene.background=new THREE.Color('#08151b');const camera=new THREE.PerspectiveCamera(37,host.clientWidth/host.clientHeight,.1,100);camera.position.set(0,0,6.7);const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;host.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0x88b8bb,1.25));const key=new THREE.DirectionalLight(0xffffff,2.3);key.position.set(5,3,6);scene.add(key);const rim=new THREE.DirectionalLight(0x38d8bb,1.0);rim.position.set(-5,-1,-3);scene.add(rim);makeStarfield(scene);
  const geometry=new THREE.SphereGeometry(2,128,80);const placeholder=new THREE.MeshStandardMaterial({color:0x125061,roughness:.96,metalness:.01});const earth=new THREE.Mesh(geometry,placeholder);earth.name='earth';scene.add(earth);
  const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(2.045,96,64),new THREE.MeshBasicMaterial({color:0x5cbcff,transparent:true,opacity:.085,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(atmosphere);
  const wire=new THREE.Mesh(new THREE.SphereGeometry(2.006,48,32),new THREE.MeshBasicMaterial({color:0x76ccb9,wireframe:true,transparent:true,opacity:.018,depthWrite:false}));scene.add(wire);

  const textureLoader=new THREE.TextureLoader();textureLoader.setCrossOrigin('anonymous');
  const earthTextureUrl='https://raw.githubusercontent.com/MaxwellLee/physics-lab/main/assets/textures/earth_2048.jpg';
  const localTextureUrl='./assets/earth-texture.svg';
  function applyEarthTexture(url,isFallback=false){textureLoader.load(url,texture=>{texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();texture.wrapS=THREE.RepeatWrapping;texture.needsUpdate=true;earth.material=new THREE.MeshStandardMaterial({map:texture,roughness:.94,metalness:.015});earth.material.needsUpdate=true;},undefined,()=>{if(!isFallback){console.warn('No se pudo cargar Blue Marble; se usará el globo local.');applyEarthTexture(localTextureUrl,true);}else console.info('La textura local de respaldo no pudo cargarse; se mantiene la esfera base.');});}
  applyEarthTexture(earthTextureUrl);

  let cloudLayer=null;const cloudImage=new Image();cloudImage.crossOrigin='anonymous';
  cloudImage.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=cloudImage.naturalWidth;canvas.height=cloudImage.naturalHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(cloudImage,0,0);const imageData=ctx.getImageData(0,0,canvas.width,canvas.height);const d=imageData.data;for(let i=0;i<d.length;i+=4){const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];d[i]=222;d[i+1]=236;d[i+2]=255;d[i+3]=Math.max(0,Math.min(178,(lum-32)*.88));}ctx.putImageData(imageData,0,0);const cloudTexture=new THREE.CanvasTexture(canvas);cloudTexture.colorSpace=THREE.SRGBColorSpace;cloudTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();cloudLayer=new THREE.Mesh(new THREE.SphereGeometry(2.019,128,80),new THREE.MeshBasicMaterial({map:cloudTexture,transparent:true,opacity:.48,depthWrite:false,toneMapped:false}));cloudLayer.name='earth-cloud-layer';scene.add(cloudLayer);}catch(err){console.info('Capa de nubes no disponible; se mantiene la textura terrestre.',err);}};
  cloudImage.onerror=()=>console.info('Textura de nubes no disponible; el globo continuará sin nubes.');
  cloudImage.src='https://raw.githubusercontent.com/Depal-Jakub/orbital-bloom/main/public/assets/earth-clouds-2048.jpg';
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.065;controls.minDistance=3.4;controls.maxDistance=10;controls.enablePan=false;controls.rotateSpeed=.55;controls.zoomSpeed=.72;
  const markerGroup=new THREE.Group();scene.add(markerGroup);const arcGroup=new THREE.Group();scene.add(arcGroup);const occurrenceGroup=new THREE.Group();scene.add(occurrenceGroup);const raycaster=new THREE.Raycaster();const pointer=new THREE.Vector2();let down=null;
  renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  renderer.domElement.addEventListener('pointerup',e=>{if(!down)return;const dist=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(dist>5)return;const rect=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObject(earth,false)[0];if(hit){const p=earth.worldToLocal(hit.point.clone());const coord=vectorLatLon(p);state.selected={...coord,name:`Punto ${coord.lat.toFixed(3)}, ${coord.lon.toFixed(3)}`};updateLocationUI();notify('Coordenadas seleccionadas desde el globo. Analiza el punto o guárdalo como A/B.');}});
  function clearGroup(group){while(group.children.length){const obj=group.children.pop();obj.traverse?.(o=>{o.geometry?.dispose?.();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}}
  function marker(lat,lon,color,label){const pos=latLonVector(lat,lon,2.035);const group=new THREE.Group();group.position.copy(pos);group.lookAt(pos.clone().multiplyScalar(2));const glow=new THREE.Mesh(new THREE.SphereGeometry(.09,16,12),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.17,depthWrite:false}));const core=new THREE.Mesh(new THREE.SphereGeometry(.044,20,16),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35,roughness:.3}));group.add(glow,core);group.userData={label};markerGroup.add(group);}
  function updateSlots(locations){clearGroup(markerGroup);marker(locations.A.lat,locations.A.lon,0x77e0a1,'A');marker(locations.B.lat,locations.B.lon,0xf3c76a,'B');clearGroup(arcGroup);const a=latLonVector(locations.A.lat,locations.A.lon,2.05),b=latLonVector(locations.B.lat,locations.B.lon,2.05);let mid=a.clone().add(b);if(mid.length()<.15)mid=new THREE.Vector3(0,1,0);mid.normalize().multiplyScalar(2.85);const curve=new THREE.QuadraticBezierCurve3(a,mid,b);const geo=new THREE.BufferGeometry().setFromPoints(curve.getPoints(64));const line=new THREE.Line(geo,new THREE.LineDashedMaterial({color:0x6ccfc2,transparent:true,opacity:.67,dashSize:.07,gapSize:.045}));line.computeLineDistances();arcGroup.add(line);}
  function setOccurrences(points){clearGroup(occurrenceGroup);if(!Array.isArray(points))return;const positions=[];for(const p of points){if(!Number.isFinite(Number(p.lat))||!Number.isFinite(Number(p.lon)))continue;const v=latLonVector(Number(p.lat),Number(p.lon),2.018);positions.push(v.x,v.y,v.z);}if(!positions.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const mat=new THREE.PointsMaterial({color:0x75cfff,size:.034,transparent:true,opacity:.82,sizeAttenuation:true,depthWrite:false});occurrenceGroup.add(new THREE.Points(geo,mat));}
  const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};const ro=new ResizeObserver(resize);ro.observe(host);window.addEventListener('resize',resize);
  const animate=()=>{requestAnimationFrame(animate);controls.update();if(cloudLayer)cloudLayer.rotation.y+=0.000012;renderer.render(scene,camera);};animate();$('globeLoading').classList.add('hidden');state.globe={scene,camera,renderer,controls,earth,updateSlots,setOccurrences,reset(){camera.position.set(0,0,6.7);controls.target.set(0,0,0);controls.update();}};updateSlots(state.locations);
}

// ----- Consultas y ficha geoagronómica -----
function buildAnalysisQuery(loc){const params=new URLSearchParams({lat:String(loc.lat),lon:String(loc.lon),species_id:String(state.speciesId),place:loc.name||''});return params.toString();}
async function analyzeLocation(loc,slot=null){
  $('analyzeBtn').disabled=true;$('analyzeBtn').textContent='Consultando datos…';$('analysisLocationTitle').textContent=loc.name||coordsText(loc);$('saveFeedback').textContent='';
  try{
    let result;
    if(state.demoMode){
      await ensureDemoData();
      result=buildDemoAnalysis(loc,state.speciesId);
    }else{
      try{
        result=await api(`/geo/analisis?${buildAnalysisQuery(loc)}`,{},12000);
        if(!result||result.available===false)throw new Error('No se pudo calcular el análisis.');
      }catch(netErr){
        await activateDemoMode();
        await ensureDemoData();
        result=buildDemoAnalysis(loc,state.speciesId);
      }
    }
    state.currentAnalysis=result;
    if(slot)state.analyses[slot]=result;else state.analyses[state.activeSlot]=result;
    renderAnalysis(result);
    updateCompareCards();
    notify(state.demoMode?'Análisis calculado con datos precargados (Modo Demo).':'Análisis recibido desde el servidor.');
    return result;
  }catch(err){
    notify(err.message||'Error al consultar el análisis.',true);
    $('scoreSummary').textContent=err.message;
    $('saveAnalysisBtn').disabled=true;
    throw err;
  }finally{
    $('analyzeBtn').disabled=false;$('analyzeBtn').innerHTML='<span>⌖</span> Analizar ubicación';
  }
}

function renderAnalysis(a){const current=a.climate?.open_meteo?.current||{},power=a.climate?.nasa_power||{},bio=a.biodiversity||{},soil=a.soil||{},suit=a.suitability||{};$('analysisLocationTitle').textContent=a.location?.name||'Ubicación seleccionada';$('kpiTemp').innerHTML=`${fmt(current.temperature_c)}<small> °C</small>`;$('kpiTempSub').textContent=current.time?`Open-Meteo · ${current.time}`:'Open-Meteo · sin dato actual';$('kpiRain').innerHTML=`${fmt(power.annual_precipitation_mm,0)}<small> mm</small>`;$('kpiSolar').innerHTML=`${fmt(power.mean_solar_radiation_kwh_m2_day,2)}<small> kWh</small>`;$('kpiGbif').textContent=bio.available?fmt(bio.count,0):'—';$('suitabilityScore').textContent=suit.score===null||suit.score===undefined?'—':fmt(suit.score,1);$('scoreBar').style.width=`${Math.max(0,Math.min(100,Number(suit.score)||0))}%`;
  const badge=$('riskBadge');badge.className='risk-badge '+(a.risk_level==='bajo'?'low':a.risk_level==='moderado'?'moderate':a.risk_level==='alto'?'high':'neutral');badge.textContent=String(a.risk_level||'sin_datos').replace('_',' ').toUpperCase();
  $('scoreSummary').textContent=suit.score===null?'No hay suficientes métricas disponibles para calcular un índice.':`${suit.components?.length||0} variables incluidas; componentes disponibles reponderados. Esto es un índice comparativo educativo, no un pronóstico validado.`;
  if(soil.available){$('soilStatus').textContent=state.demoMode?'DEMO':'DISPONIBLE';$('soilDetails').innerHTML=`<div class="soil-stats"><div class="soil-stat"><small>pH superficial</small><strong>${fmt(soil.pH,2)}</strong></div><div class="soil-stat"><small>Arcilla (g/kg)</small><strong>${fmt(soil.clay_g_kg,0)}</strong></div><div class="soil-stat"><small>Arena (g/kg)</small><strong>${fmt(soil.sand_g_kg,0)}</strong></div></div><p>${esc(soil.texture_proxy||'Textura no determinada')} · profundidad ${esc(soil.depth||'0-5cm')}</p><p class="muted-copy">${esc(soil.note||'')} </p>`;}else{$('soilStatus').textContent='SIN DATO';$('soilDetails').innerHTML=`<p>${esc(soil.message||'SoilGrids no devolvió datos para esta coordenada. No se sustituye por valores inventados.')}</p>`;}
  const recs=a.recommendations||[];$('rulesCount').textContent=`${recs.length} REGLA${recs.length===1?'':'S'}`;$('recommendations').innerHTML=recs.map(r=>`<div class="recommendation ${r.severity==='good'?'good':r.severity==='alert'?'alert':''}"><strong>${esc(r.rule||'Regla geo-agronómica').replaceAll('_',' ')}</strong><span>${esc(r.message||'')}</span><span>${esc(r.recommendation||'')}</span></div>`).join('')||'<p>No se activaron recomendaciones con los datos disponibles.</p>';$('saveAnalysisBtn').textContent=state.demoMode?'Deshabilitado en Modo Demo':'Guardar análisis en MySQL';$('saveAnalysisBtn').disabled=!state.apiOnline||state.demoMode;$('saveFeedback').textContent=`Fuentes: Open-Meteo ${a.source_quality?.climate_current||'—'} · NASA POWER ${a.source_quality?.climate_annual||'—'} · SoilGrids ${a.source_quality?.soil||'—'} · GBIF ${a.source_quality?.biodiversity||'—'}`;}
function renderCompareSlot(slot){const a=state.analyses[slot];const score=a?.suitability?.score;const label=slot==='A'?'A':'B';$(`compare${label}Score`).textContent=score===null||score===undefined?'—':fmt(score,1);$(`compare${label}Bar`).style.width=`${Math.max(0,Math.min(100,Number(score)||0))}%`;$(`compare${label}Summary`).textContent=a?`Temperatura ${fmt(a.climate?.open_meteo?.current?.temperature_c)} °C · lluvia anual ${fmt(a.climate?.nasa_power?.annual_precipitation_mm,0)} mm.`:'Analiza esta ubicación para consultar fuentes reales.';}
function updateCompareCards(){renderCompareSlot('A');renderCompareSlot('B');renderChart();}
function renderChart(){const canvas=$('comparisonChart');if(!canvas||!window.Chart)return;const a=state.analyses.A,b=state.analyses.B;const keys=['temperatura','precipitacion','radiacion','ph','gbif'];const labels=['Temperatura','Precipitación','Radiación','pH suelo','Evidencia GBIF'];const componentScore=(analysis,key)=>analysis?.suitability?.components?.find(c=>c.key===key)?.score??null;const datasets=[{label:'Ubicación A',data:keys.map(k=>componentScore(a,k)),backgroundColor:'rgba(119,224,161,.78)',borderRadius:4},{label:'Ubicación B',data:keys.map(k=>componentScore(b,k)),backgroundColor:'rgba(243,199,106,.78)',borderRadius:4}];if(!state.chart){state.chart=new Chart(canvas,{type:'bar',data:{labels,datasets},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#b5cbc3',font:{size:10}}}},scales:{x:{ticks:{color:'#95ada5',font:{size:9}},grid:{color:'rgba(185,220,210,.06)'}},y:{min:0,max:100,ticks:{color:'#95ada5',font:{size:9}},grid:{color:'rgba(185,220,210,.09)'}}}}});}else{state.chart.data.labels=labels;state.chart.data.datasets=datasets;state.chart.update();}}
function updateWinnerBanner(){const a=state.analyses.A?.suitability?.score,b=state.analyses.B?.suitability?.score;let msg;if(!state.analyses.A||!state.analyses.B){msg='Carga o analiza un registro guardado en A y otro en B para visualizar la comparación en la gráfica.';}else if(a==null||b==null){msg='No hay datos suficientes para declarar un ganador. Revisa la disponibilidad de las fuentes.';}else if(Math.abs(Number(a)-Number(b))<1.0){msg=`Empate técnico: A (${fmt(a)}) y B (${fmt(b)}) tienen puntuaciones muy próximas.`;}else{const winner=Number(a)>Number(b)?'A':'B',name=state.locations[winner].name,score=Math.max(Number(a),Number(b));const speciesA=state.analyses.A?.species?.name||selectedSpecies().nombre;const speciesB=state.analyses.B?.species?.name||selectedSpecies().nombre;const speciesText=speciesA===speciesB?`para ${speciesA}`:`comparando ${speciesA} en A con ${speciesB} en B`;msg=`Ubicación ${winner} — ${name} — obtiene mayor índice heurístico (${fmt(score)}/100), ${speciesText}. No equivale a rendimiento real garantizado.`;}$('winnerBanner').textContent=msg;}
async function compareAB(){const btn=$('compareBtn');btn.disabled=true;btn.textContent='Analizando A y B…';try{if(!state.analyses.A){$('winnerBanner').textContent='Consultando ubicación A…';await analyzeLocation(state.locations.A,'A');}if(!state.analyses.B){$('winnerBanner').textContent='Consultando ubicación B…';await analyzeLocation(state.locations.B,'B');}updateCompareCards();updateWinnerBanner();notify('Comparación A/B completada.');}catch(e){$('winnerBanner').textContent=`No se pudo completar la comparación: ${e.message}`;}finally{btn.disabled=false;btn.innerHTML='Comparar ubicación A vs. B <span>↗</span>';}}

async function loadSavedAnalysis(id,slot=null){const targetSlot=slot||state.activeSlot;try{notify(`Recuperando el análisis guardado #${id}…`);const saved=await api(`/geo/analisis/${Number(id)}`);if(!saved||!saved.available||!saved.location||!saved.suitability)throw new Error('La API no devolvió un snapshot completo de este análisis.');const loc={name:saved.location.name||'Ubicación guardada',lat:Number(saved.location.lat),lon:Number(saved.location.lon)};const speciesId=Number(saved.species_id||saved.species?.id);if(!Number.isFinite(speciesId)||!state.species.some(s=>Number(s.id)===speciesId))throw new Error('La especie del análisis guardado no está en el catálogo actual.');state.speciesId=speciesId;$('speciesSelect').value=String(speciesId);updateSpeciesMeta();state.locations[targetSlot]={...loc};state.analyses[targetSlot]=saved;state.activeSlot=targetSlot;state.selected={...loc};state.currentAnalysis=saved;updateLocationUI();renderAnalysis(saved);updateCompareCards();updateWinnerBanner();$('saveAnalysisBtn').disabled=true;$('saveAnalysisBtn').textContent='Análisis ya guardado';$('saveFeedback').textContent=`Snapshot #${saved.id} · ${saved.saved_at||'fecha no disponible'} · datos originales, sin volver a consultar las APIs.`;notify(`Análisis #${saved.id} cargado en el escenario ${targetSlot}.`);document.querySelector('.comparison-panel')?.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){notify(`No se pudo recuperar el análisis: ${e.message}`,true);console.error(e);}}

async function saveCurrentAnalysis(){const a=state.currentAnalysis;if(!a||state.demoMode) return;const btn=$('saveAnalysisBtn');btn.disabled=true;btn.textContent='Guardando…';try{const result=await api('/geo/analisis',{method:'POST',body:JSON.stringify({species_id:state.speciesId,latitude:a.location.lat,longitude:a.location.lon,location_name:a.location.name,analysis:a})});$('saveFeedback').textContent=`Análisis guardado en MySQL · ID ${result.id}`;notify('Análisis geoespacial guardado.');await loadHistory();await loadRanking();}catch(e){notify(`No se pudo guardar: ${e.message}`,true);btn.disabled=false;}finally{btn.textContent='Guardar análisis en MySQL';btn.disabled=!state.currentAnalysis||!state.apiOnline;}}

async function searchPlace(){const query=$('placeSearch').value.trim();if(!query)return notify('Escribe el nombre de un lugar.',true);const btn=$('searchPlaceBtn');btn.disabled=true;btn.textContent='…';const resultsEl=$('searchResults');resultsEl.hidden=false;
  if(state.demoMode){
    try{
      const demo=await ensureDemoData();
      const q=query.toLowerCase();
      const matches=demo.locations.filter(l=>l.name.toLowerCase().includes(q));
      const list=matches.length?matches:demo.locations;
      resultsEl.innerHTML=list.map((r,i)=>`<button class="search-result" data-demo-res="${i}"><strong>${esc(r.name)} (Demo)</strong><span>${Number(r.lat).toFixed(3)}, ${Number(r.lon).toFixed(3)}</span></button>`).join('');
      resultsEl.querySelectorAll('[data-demo-res]').forEach(b=>b.addEventListener('click',()=>{const r=list[Number(b.dataset.demoRes)];state.selected={name:r.name,lat:r.lat,lon:r.lon};updateLocationUI();resultsEl.hidden=true;notify('Lugar precargado seleccionado.');}));
    }finally{btn.disabled=false;btn.textContent='⌕';}
    return;
  }
  resultsEl.innerHTML='<div class="search-result"><strong>Buscando…</strong><span>Open-Meteo Geocoding API</span></div>';try{const response=await api(`/geo/buscar?name=${encodeURIComponent(query)}`);const results=response.results||[];if(!results.length){resultsEl.innerHTML='<div class="search-result"><strong>Sin resultados</strong><span>Prueba con ciudad y país.</span></div>';return;}resultsEl.innerHTML=results.map((r,i)=>`<button class="search-result" data-result="${i}"><strong>${esc(r.name)}${r.admin1?`, ${esc(r.admin1)}`:''}</strong><span>${esc(r.country||'')} · ${Number(r.latitude).toFixed(3)}, ${Number(r.longitude).toFixed(3)}</span></button>`).join('');resultsEl.querySelectorAll('[data-result]').forEach(button=>button.addEventListener('click',()=>{const r=results[Number(button.dataset.result)];state.selected={name:[r.name,r.admin1,r.country].filter(Boolean).join(', '),lat:r.latitude,lon:r.longitude};updateLocationUI();resultsEl.hidden=true;state.globe?.updateSlots(state.locations);notify('Lugar seleccionado. Analízalo o fíjalo como A/B.');}));}catch(e){resultsEl.innerHTML=`<div class="search-result"><strong>No se pudo buscar</strong><span>${esc(e.message)}</span></div>`;}finally{btn.disabled=false;btn.textContent='⌕';}}

function setActiveSlot(slot){state.activeSlot=slot;state.selected={...state.selected};updateLocationUI();}
function applySelectedToSlot(slot){try{const loc=currentInputLocation();state.selected=loc;state.locations[slot]={...loc};state.analyses[slot]=null;state.activeSlot=slot;updateLocationUI();updateCompareCards();notify(`Ubicación guardada como ${slot}.`);}catch(e){notify(e.message,true);}}
async function loadGlobalOccurrences(){const btn=$('loadOccurrencesBtn');btn.disabled=true;btn.textContent='Consultando GBIF…';$('occurrenceStatus').textContent='Consultando registros georreferenciados…';
  try{
    if(state.demoMode){
      const demo=await ensureDemoData();
      state.gbifPoints=demo.global_occurrences?.['1']||[];
      state.globe?.setOccurrences(state.gbifPoints);
      $('occurrenceStatus').textContent=`GBIF (Demo): ${state.gbifPoints.length} puntos precargados dibujados`;
      notify(`Se dibujaron ${state.gbifPoints.length} registros precargados de GBIF.`);
      return;
    }
    const result=await api(`/geo/ocurrencias?species_id=${encodeURIComponent(state.speciesId)}&limit=120`);if(!result.available)throw new Error(result.message||'GBIF no está disponible.');state.gbifPoints=result.points||[];state.globe?.setOccurrences(state.gbifPoints);$('occurrenceStatus').textContent=`GBIF: ${fmt(result.count,0)} registros en total · ${result.returned||state.gbifPoints.length} puntos dibujados`;$('loadOccurrencesBtn').textContent='Actualizar ocurrencias GBIF';notify(`Se dibujó una muestra de ${state.gbifPoints.length} registros georreferenciados de GBIF.`);
  }catch(e){$('occurrenceStatus').textContent='GBIF no disponible en este momento';notify(e.message||'No se pudieron cargar ocurrencias.',true);}finally{btn.disabled=false;if(btn.textContent==='Consultando GBIF…')btn.textContent='Mostrar ocurrencias GBIF para esta especie';}}

async function loadHistory(){if(!state.apiOnline||state.demoMode)return;try{const res=await api('/geo/historial?limit=12');const rows=res.data||[];$('historyCount').textContent=`${rows.length} REGISTROS`;$('historyList').innerHTML=rows.length?rows.map(r=>`<div class="history-row"><div class="history-row-info"><strong>${esc(r.location_name)} · ${esc(r.species_name)}</strong><small>ID ${Number(r.id)} · ${Number(r.latitude).toFixed(3)}, ${Number(r.longitude).toFixed(3)} · ${esc(String(r.created_at||'').slice(0,16))}</small></div><div class="history-actions"><button data-history-view="${Number(r.id)}" title="Ver snapshot en el escenario activo">Ver</button><button data-history-slot="A" data-history="${Number(r.id)}" title="Cargar este snapshot en escenario A">A</button><button data-history-slot="B" data-history="${Number(r.id)}" title="Cargar este snapshot en escenario B">B</button></div></div>`).join(''):'<div class="empty-state">No hay análisis guardados en esta base local.</div>';$('historyList').querySelectorAll('[data-history-view]').forEach(b=>b.addEventListener('click',()=>loadSavedAnalysis(Number(b.dataset.historyView),state.activeSlot)));$('historyList').querySelectorAll('[data-history-slot]').forEach(b=>b.addEventListener('click',()=>loadSavedAnalysis(Number(b.dataset.history),b.dataset.historySlot)));}catch(e){console.warn('Historial geo no disponible:',e.message);}}
async function loadRanking(){if(!state.apiOnline||state.demoMode)return;try{const res=await api('/geo/reportes');const rows=res.top5||[];$('rankingList').innerHTML=rows.length?rows.map((r,i)=>`<div class="rank-row"><span class="rank-num">${i+1}</span><div><strong>${esc(r.location_name)}</strong><small>${esc(r.species_name)} · ${esc(r.risk_level)}</small></div><div class="rank-score">${fmt(r.suitability_score)}<small>/ 100</small></div></div>`).join(''):'<div class="empty-state">Guarda análisis para construir un ranking real en esta base.</div>';const species=res.by_species||[];$('speciesRankingList').innerHTML=species.map((r,i)=>`<div class="rank-row"><span class="rank-num">${i+1}</span><div><strong>${esc(r.nombre)}</strong><small>${Number(r.analyses_count)||0} análisis · ${esc(r.nombre_cientifico)}</small></div><div class="rank-score">${r.average_score===null?'—':fmt(r.average_score)}<small>${r.average_score===null?'sin dato':'promedio'}</small></div></div>`).join('')||'<div class="empty-state">Aún no hay promedios por especie.</div>';}catch(e){$('rankingList').innerHTML=`<div class="empty-state">No se pudo cargar el ranking: ${esc(e.message)}</div>`;$('speciesRankingList').innerHTML='<div class="empty-state">Reporte no disponible.</div>';}}

function bindControls(){
  $('speciesSelect')?.addEventListener('change',e=>{state.speciesId=Number(e.target.value);updateSpeciesMeta();});
  $('searchPlaceBtn')?.addEventListener('click',searchPlace);
  $('placeSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter')searchPlace();});
  $('analyzeBtn')?.addEventListener('click',()=>{try{const loc=currentInputLocation();state.selected=loc;state.locations[state.activeSlot]={...loc};updateLocationUI();analyzeLocation(loc,state.activeSlot);}catch(e){notify(e.message,true);}});
  $('setABtn')?.addEventListener('click',()=>applySelectedToSlot('A'));
  $('setBBtn')?.addEventListener('click',()=>applySelectedToSlot('B'));
  $('compareBtn')?.addEventListener('click',compareAB);
  $('loadOccurrencesBtn')?.addEventListener('click',loadGlobalOccurrences);
  $('resetGlobeBtn')?.addEventListener('click',()=>state.globe?.reset());
  $('saveAnalysisBtn')?.addEventListener('click',saveCurrentAnalysis);
  $('refreshRankingBtn')?.addEventListener('click',()=>{if(!state.demoMode){loadRanking();loadHistory();}});
  $('retryBackendBtn')?.addEventListener('click',()=>location.reload());
  $('openCreditsBtn')?.addEventListener('click',()=>{$('creditsModal').hidden=false;});
  $('closeCreditsBtn')?.addEventListener('click',()=>{$('creditsModal').hidden=true;});
  $('creditsModal')?.addEventListener('click',e=>{if(e.target===$('creditsModal'))$('creditsModal').hidden=true;});
}

async function bootstrap(){
  try{initGlobe();}catch(e){console.error(e);$('globeLoading').classList.remove('hidden');$('globeLoading').innerHTML=`<p>No se pudo inicializar WebGL. Revisa WebGL y el CDN de Three.js.</p>`;}
  fillSpecies();updateLocationUI();bindControls();
  try{
    // Timeout de 4 segundos en /health como pide la guía de detección de modo demo
    const health=await api('/health',{},4000);
    if(health.ok&&health.database==='connected'){
      setApiStatus(true,'API + MySQL conectados');
      const speciesRes=await api('/especies',{},5000);
      if(speciesRes.data?.length){state.species=speciesRes.data;state.speciesId=Number(state.species[0].id);fillSpecies();}
      await Promise.all([loadHistory(),loadRanking()]);
    }else{
      await activateDemoMode();
    }
  }catch(e){
    await activateDemoMode();
  }
  await analyzeLocation(state.locations.A,'A');
}

bootstrap();