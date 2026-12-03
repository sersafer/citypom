import * as THREE from "three";
import { BuildingTypeId } from "@/lib/types";
import { ResolvedEdges } from "@/lib/topology";
import { EUROPEAN_PALETTE } from "./palette";
import { getEuropeanTextures } from "./textures";
import {
  addBlockBase,
  addBox,
  addEdgeTerminations,
  enableShadows,
  makeLanternMat,
  matte,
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

export { addMicroLamp, addMicroPine, addMicroTree } from "./blockPrimitives";

const DEFAULT_EDGES: ResolvedEdges = { N: "none", E: "none", S: "none", W: "none" };

export function createBuildingMesh(
  type: BuildingTypeId,
  variant = 0,
  localEdges: ResolvedEdges = DEFAULT_EDGES
): THREE.Group {
  const tex = getEuropeanTextures();
  let group: THREE.Group;

  switch (type) {
    // Micro (7)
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
      group = buildStarRoundabout(tex, localEdges);
      break;
    case "river_promenade":
      group = buildRiversideBend(tex, localEdges);
      break;
    case "botanical_meadow":
      group = buildOrchardCloister(tex);
      break;
    case "cemetery_garden":
      group = buildCypressMemorial(tex);
      break;

    // Standard (8)
    case "cottage":
      group = buildOldTownQuarter(tex);
      break;
    case "cafe":
      group = buildMarketStreet(tex);
      break;
    case "bookshop":
      group = buildGardenVillas(tex);
      break;
    case "winding_lane":
      group = buildHillsideAlfama(tex, localEdges);
      break;
    case "diagonal_row":
      group = buildDiagonalArcade(tex, localEdges);
      break;
    case "culdesac_mews":
      group = buildCobbleMews(tex, localEdges);
      break;
    case "vineyard_hamlet":
      group = buildStoneWineryRow(tex, localEdges);
      break;
    case "artisan_corner":
      group = buildArtisanCorner(tex, localEdges);
      break;

    // Deep Work (8)
    case "townhouse":
      group = buildCourtyardBlock(tex);
      break;
    case "bakery":
      group = buildCanalQuarter(tex, localEdges);
      break;
    case "library":
      group = buildUniversityQuad(tex);
      break;
    case "clocktower":
      group = buildAtelierDistrict(tex);
      break;
    case "grand_boulevard":
      group = buildHaussmannBoulevard(tex, localEdges);
      break;
    case "tram_avenue":
      group = buildTramwayAvenue(tex, localEdges);
      break;
    case "harbor_basin":
      group = buildCanalBasin(tex, localEdges);
      break;
    case "civic_hospital":
      group = buildCivicConservatory(tex);
      break;

    // Hyper-Focus (7)
    case "spire":
      group = buildFinancialSkyline(tex);
      break;
    case "cathedral":
      group = buildCathedralSquare(tex);
      break;
    case "observatory":
      group = buildObservatoryPark(tex);
      break;
    case "conservatory":
      group = buildGrandStation(tex);
      break;
    case "triumph_plaza":
      group = buildTriumphalRotary(tex, localEdges);
      break;
    case "opera_district":
      group = buildOperaDistrict(tex, localEdges);
      break;
    case "citadel_terrace":
      group = buildCitadelTerrace(tex);
      break;

    // Penalty (2)
    case "scaffold":
      group = buildExcavationSite(tex);
      break;
    case "ruins":
      group = buildOvergrownBlock(tex);
      break;
  }

  // Roundabouts already omit unconnected spokes, so skip cul-de-sac caps on them
  const isRoundabout = type === "roundabout_park" || type === "triumph_plaza";
  addEdgeTerminations(group, tex, localEdges, isRoundabout);

  group.rotation.y = (variant % 4) * (Math.PI / 2);
  enableShadows(group);
  return group;
}

export function createGhostMesh(
  type: BuildingTypeId,
  hasSynergy: boolean,
  variant = 0,
  localEdges: ResolvedEdges = DEFAULT_EDGES
): THREE.Group {
  const group = createBuildingMesh(type, variant, localEdges);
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

export function createConstructionSiteMesh(progress: number): THREE.Group {
  const tex = getEuropeanTextures();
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
