import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Single place to tweak trees, indluge yourself mr eyad
export const TREE_CONFIG = {
    grass: {
        path: 'models/tree/pine.glb',
        scale: { min: 4.5, range: 3.0 },
        probability: 0.005,
        roughness: 0.95,
        metalness: 0.0,
    },
    sand: {
        path: 'models/tree/palm.glb',
        scale: { min: 1.0, range: 0.6 },
        probability: 0.004,
    },
    snow: {
        path: 'models/tree/snow.glb',
        scale: { min: 3.5, range: 2.0 },
        probability: 0.002,
    },
};

const loader = new GLTFLoader();
const treeCache = {}; // { grass: [...], sand: [...], snow: [...] }

export async function LoadTreeModels() {
    for (const [biome, cfg] of Object.entries(TREE_CONFIG)) {
        const gltf = await loader.loadAsync(cfg.path);
        const parts = [];

        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((child) => {
            if (child.isMesh) {
                const geometry = child.geometry.clone();
                geometry.applyMatrix4(child.matrixWorld);

                const material = child.material.clone();
                if (cfg.roughness !== undefined) material.roughness = cfg.roughness;
                if (cfg.metalness !== undefined) material.metalness = cfg.metalness;

                if (material.map) {
                    material.alphaTest = 0.5;
                    material.transparent = false;
                    material.depthWrite = true;
                    material.side = THREE.DoubleSide;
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

    for (const [biome, positions] of Object.entries(positionsByBiome)) {
        const parts = treeCache[biome];
        const cfg = TREE_CONFIG[biome];
        if (!parts || parts.length === 0 || !cfg || positions.length === 0) continue;

        const matrices = [];
        for (const { x, y, z } of positions) {
            if (Math.random() >= cfg.probability) continue;

            const baseScale = cfg.scale.min + Math.random() * cfg.scale.range;
            const heightMult = 0.85 + Math.random() * 0.45;
            const widthMult = 0.9 + Math.random() * 0.25;

            dummy.position.set(x, y, z);
            dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
            dummy.scale.set(baseScale * widthMult, baseScale * heightMult, baseScale * widthMult);
            dummy.updateMatrix();
            matrices.push(dummy.matrix.clone());
        }

        if (matrices.length === 0) continue;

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