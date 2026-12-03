import * as THREE from "three";
import { BuildingTypeId, Season } from "@/lib/types";
import { BlockContext, DEFAULT_BLOCK_CONTEXT } from "@/lib/topology";
import { EUROPEAN_PALETTE } from "./palette";
import { getEuropeanTextures } from "./textures";
import {
  addBlockBase,
  addBox,
  addEdgeTerminations,
  enableShadows,
  makeLanternMat,
  matte,
  setActiveRenderSeason,
  texMat,
} from "./blockPrimitives";
import {
  buildArtisanCorner,
  buildCobbleMews,
  buildCypressMemorial,
  buildDiagonalArcade,
  buildGardenVillas,
  buildHillsideAlfama,
  buildMarketStreet,
  buildOldTownQuarter,
  buildOrchardCloister,
  buildPorticoSquare,
  buildRiversideBend,
  buildStarRoundabout,
  buildStoneWineryRow,
  buildTerracedGardens,
  buildUrbanArboretum,
} from "./blocksTier12";
import {
  buildAtelierDistrict,
  buildCanalBasin,
  buildCanalQuarter,
  buildCathedralSquare,
  buildCitadelTerrace,
  buildCivicConservatory,
  buildCourtyardBlock,
  buildExcavationSite,
  buildFinancialSkyline,
  buildGrandStation,
  buildHaussmannBoulevard,
  buildObservatoryPark,
  buildOperaDistrict,
  buildOvergrownBlock,
  buildTramwayAvenue,
  buildTriumphalRotary,
  buildUniversityQuad,
} from "./blocksTier34";
import {
  buildAlpineCastle,
  buildAlpinePineKnoll,
  buildAlpineRidgeHamlet,
  buildAqueductValley,
  buildCliffsideAbbey,
  buildCornerBakeryRow,
  buildHilltopChapel,
  buildMillstreamHamlet,
  buildSummitFunicular,
  buildVenetianWaterPalace,
} from "./blocksNew";

export { addMicroLamp, addMicroPine, addMicroTree } from "./blockPrimitives";

export function createBuildingMesh(
  type: BuildingTypeId,
  variant = 0,
  ctx: BlockContext = DEFAULT_BLOCK_CONTEXT,
  season: Season = "summer"
): THREE.Group {
  setActiveRenderSeason(season);
  const tex = getEuropeanTextures(season);
  let group: THREE.Group;

  switch (type) {
    // Micro (10)
    case "park":
      group = buildUrbanArboretum(tex);
      break;
    case "fountain":
      group = buildPorticoSquare(tex);
      break;
    case "gazebo":
      group = buildTerracedGardens(tex);
      break;
    case "roundabout_park":
      group = buildStarRoundabout(tex, ctx);
      break;
    case "river_promenade":
      group = buildRiversideBend(tex, ctx);
      break;
    case "botanical_meadow":
      group = buildOrchardCloister(tex);
      break;
    case "pocket_bakery":
      group = buildCornerBakeryRow(tex, ctx);
      break;
    case "cemetery_garden":
      group = buildCypressMemorial(tex);
      break;
    case "pine_knoll":
      group = buildAlpinePineKnoll(tex);
      break;
    case "hilltop_chapel":
      group = buildHilltopChapel(tex, ctx);
      break;

    // Standard (10)
    case "cottage":
      group = buildOldTownQuarter(tex, ctx);
      break;
    case "cafe":
      group = buildMarketStreet(tex, ctx);
      break;
    case "bookshop":
      group = buildGardenVillas(tex);
      break;
    case "winding_lane":
      group = buildHillsideAlfama(tex, ctx);
      break;
    case "diagonal_row":
      group = buildDiagonalArcade(tex, ctx);
      break;
    case "culdesac_mews":
      group = buildCobbleMews(tex, ctx);
      break;
    case "vineyard_hamlet":
      group = buildStoneWineryRow(tex, ctx);
      break;
    case "artisan_corner":
      group = buildArtisanCorner(tex, ctx);
      break;
    case "millstream_hamlet":
      group = buildMillstreamHamlet(tex, ctx);
      break;
    case "mountain_hamlet":
      group = buildAlpineRidgeHamlet(tex, ctx);
      break;

    // Deep Work (10)
    case "townhouse":
      group = buildCourtyardBlock(tex);
      break;
    case "bakery":
      group = buildCanalQuarter(tex, ctx);
      break;
    case "library":
      group = buildUniversityQuad(tex);
      break;
    case "clocktower":
      group = buildAtelierDistrict(tex);
      break;
    case "grand_boulevard":
      group = buildHaussmannBoulevard(tex, ctx);
      break;
    case "tram_avenue":
      group = buildTramwayAvenue(tex, ctx);
      break;
    case "civic_hospital":
      group = buildCivicConservatory(tex, ctx);
      break;
    case "harbor_basin":
      group = buildCanalBasin(tex, ctx);
      break;
    case "cliff_monastery":
      group = buildCliffsideAbbey(tex, ctx);
      break;
    case "aqueduct_valley":
      group = buildAqueductValley(tex, ctx);
      break;

    // Hyper-Focus (10)
    case "spire":
      group = buildFinancialSkyline(tex);
      break;
    case "cathedral":
      group = buildCathedralSquare(tex);
      break;
    case "observatory":
      group = buildObservatoryPark(tex, ctx);
      break;
    case "conservatory":
      group = buildGrandStation(tex);
      break;
    case "triumph_plaza":
      group = buildTriumphalRotary(tex, ctx);
      break;
    case "opera_district":
      group = buildOperaDistrict(tex, ctx);
      break;
    case "citadel_terrace":
      group = buildCitadelTerrace(tex, ctx);
      break;
    case "water_palace":
      group = buildVenetianWaterPalace(tex, ctx);
      break;
    case "alpine_funicular":
      group = buildSummitFunicular(tex, ctx);
      break;
    case "alpine_castle":
      group = buildAlpineCastle(tex, ctx);
      break;

    // Penalty (2)
    case "scaffold":
      group = buildExcavationSite(tex);
      break;
    case "ruins":
      group = buildOvergrownBlock(tex);
      break;
  }

  // Blocks that handle their own isolated forecourt / mountain / plaza threshold skip generic asphalt cul-de-sac bulbs
  const skipCuldesac =
    type === "roundabout_park" ||
    type === "triumph_plaza" ||
    type === "civic_hospital" ||
    type === "cottage" ||
    type === "cafe" ||
    type === "library" ||
    type === "cathedral" ||
    type === "conservatory" ||
    type === "pocket_bakery" ||
    type === "hilltop_chapel" ||
    type === "mountain_hamlet" ||
    type === "cliff_monastery" ||
    type === "alpine_funicular" ||
    type === "alpine_castle";
  // Cobblestone-lane blocks get matching stone plaza turnaround bulbs instead of dark asphalt!
  const plazaCuldesac =
    type === "vineyard_hamlet" || type === "observatory" || type === "citadel_terrace";
  addEdgeTerminations(group, tex, ctx, skipCuldesac, plazaCuldesac);

  group.rotation.y = (variant % 4) * (Math.PI / 2);
  enableShadows(group);
  return group;
}

export function createGhostMesh(
  type: BuildingTypeId,
  hasSynergy: boolean,
  variant = 0,
  ctx: BlockContext = DEFAULT_BLOCK_CONTEXT,
  season: Season = "summer"
): THREE.Group {
  const group = createBuildingMesh(type, variant, ctx, season);
  const tint = hasSynergy ? 0x52c788 : 0xe59c4d;
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.userData.noShadow) {
        child.visible = false;
        return;
      }
      child.castShadow = false;
      child.receiveShadow = false;
      child.material = new THREE.MeshStandardMaterial({
        color: tint,
        emissive: new THREE.Color(tint),
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.58,
        roughness: 0.5,
      });
    }
  });
  return group;
}

export function createConstructionSiteMesh(progress: number, season: Season = "summer"): THREE.Group {
  setActiveRenderSeason(season);
  const tex = getEuropeanTextures(season);
  const pal = EUROPEAN_PALETTE;
  const p = Math.max(0.05, Math.min(1, progress));
  const g = new THREE.Group();

  addBlockBase(g, tex, false);
  const stoneMat = texMat(tex.stone, 0.88);
  const craneMat = matte(pal.crane, 0.7);
  const scaffMat = matte(pal.wood, 0.85);

  const h1 = 0.06 + p * 0.36;
  const h2 = 0.04 + p * 0.24;
  addBox(g, 0.34, h1, 0.28, -0.14, 0.032 + h1 / 2, -0.1, stoneMat);
  addBox(g, 0.24, h2, 0.28, 0.2, 0.032 + h2 / 2, 0.14, stoneMat);

  const sh = h1 + 0.06;
  for (const [px, pz] of [[-0.33, -0.26], [0.05, -0.26], [-0.33, 0.06], [0.05, 0.06]]) {
    addBox(g, 0.012, sh, 0.012, px, 0.032 + sh / 2, pz, scaffMat);
  }

  const craneH = 0.42 + p * 0.36;
  addBox(g, 0.024, craneH, 0.024, 0.24, 0.032 + craneH / 2, -0.22, craneMat);

  const jib = new THREE.Group();
  jib.position.set(0.24, 0.032 + craneH, -0.22);
  jib.userData.animType = "crane";
  addBox(g, 0.56, 0.022, 0.022, -0.18, 0, 0, craneMat);
  addBox(g, 0.07, 0.04, 0.04, 0.08, 0, 0, stoneMat);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), makeLanternMat());
  beacon.position.set(-0.44, -0.02, 0);
  beacon.userData.animType = "beacon";
  beacon.userData.noShadow = true;
  jib.add(beacon);
  g.add(jib);

  enableShadows(g);
  return g;
}

export function syncWindowEmissive(
  root: THREE.Object3D,
  windowIntensity: number,
  lanternIntensity: number
): void {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      if (child.material.userData.isWindow) {
        child.material.emissiveIntensity = windowIntensity;
      } else if (child.material.userData.isLantern) {
        child.material.emissiveIntensity = lanternIntensity;
      }
    }
  });
}
