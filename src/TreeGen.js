import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const treeCache = {}; // { grass: [...], sand: [...], snow: [...] }

export async function LoadTreeModels() {
    const models = {
        grass: 'models/tree/pine.glb',
        sand: 'models/tree/palm.glb',
        snow: 'models/tree/snow.glb',
    };

    for (const [biome, path] of Object.entries(models)) {
        const gltf = await loader.loadAsync(path);
        const parts = [];

        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((child) => {
            if (child.isMesh) {
                const geometry = child.geometry.clone();
                geometry.applyMatrix4(child.matrixWorld);

                const material = child.material.clone();
                if (material.map) {
                    material.alphaTest = 0.5;
                    material.transparent = false;
                    material.depthWrite = true;
                    material.side = THREE.DoubleSide;
                }

                if (biome === 'grass') {
                    console.log('pine material:', {
                        color: material.color?.getHexString(),
                        hasMap: !!material.map,
                        vertexColors: material.vertexColors,
                        hasColorAttr: !!geometry.attributes.color,
                        type: material.type,
                    });
                }

                parts.push({ geometry, material });
            }
        });

        treeCache[biome] = parts;
    }
}

export function PopulateTreesOnChunk(positionsByBiome) {
    const treeGroup = new THREE.Group();
    const dummy = new THREE.Object3D();

    const scaleConfig = {
        grass: { min: 4.5, range: 3.0 }, // pines
        sand:  { min: 1.0, range: 0.6 }, // visible palms
        snow:  { min: 3.5, range: 2.0 }, // snow trees (kept under 8.0)
    };

    for (const [biome, positions] of Object.entries(positionsByBiome)) {
        const parts = treeCache[biome];
        if (!parts || parts.length === 0 || positions.length === 0) continue;

        const cfg = scaleConfig[biome] || { min: 1.5, range: 1.0 };

        const matrices = positions.map(({ x, y, z }) => {
            const baseScale = cfg.min + Math.random() * cfg.range;
            const heightMult = 0.85 + Math.random() * 0.45;
            const widthMult = 0.9 + Math.random() * 0.25;

            dummy.position.set(x, y, z);
            dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
            dummy.scale.set(baseScale * widthMult, baseScale * heightMult, baseScale * widthMult);
            dummy.updateMatrix();
            return dummy.matrix.clone();
        });

        for (const part of parts) {
            const instanced = new THREE.InstancedMesh(part.geometry, part.material, matrices.length);
            for (let i = 0; i < matrices.length; i++) {
                instanced.setMatrixAt(i, matrices[i]);
            }
            instanced.instanceMatrix.needsUpdate = true;
            treeGroup.add(instanced);
        }
    }

    return treeGroup.children.length > 0 ? treeGroup : null;
}