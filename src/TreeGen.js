import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Single place to tweak trees, indulge yourself mr eyad
export const TREE_CONFIG = {
    grass: {
        path: 'models/tree/pine_reduced.glb',
        scale: { min: 6, range: 4.5 },
        probability: 0.025, 
        roughness: 0.95,
        metalness: 0.0,
    },
    sand: {
        path: 'models/tree/palm.glb',
        scale: { min: 7.0, range: 6.0 },
        probability: 0.0005,
    },
    snow: {
        path: 'models/tree/snow.glb',
        scale: { min: 3.5, range: 2.0 },
        probability: 0.004,
    },
};

const loader = new GLTFLoader();
// { grass: [ variant0Parts, variant1Parts, ... ], sand: [ ... ], snow: [ ... ] }
const treeCache = {};

function extractVariant(root, cfg) {
    const parts = [];
    const box = new THREE.Box3();

    root.updateMatrixWorld(true);
    root.traverse((child) => {
        if (!child.isMesh) return;

        const geometry = child.geometry.clone();
        geometry.applyMatrix4(child.matrixWorld);
        geometry.computeBoundingBox();
        box.union(geometry.boundingBox);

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
    });

    if (parts.length === 0) return null;

    // Re-center X/Z to 0 and align bottom (min.y) to 0 so each tree sits on its spawn point
    const center = new THREE.Vector3();
    box.getCenter(center);
    for (const part of parts) {
        part.geometry.translate(-center.x, -box.min.y, -center.z);
    }

    return parts;
}

export async function LoadTreeModels() {
    for (const [biome, cfg] of Object.entries(TREE_CONFIG)) {
        const gltf = await loader.loadAsync(cfg.path);
        const variants = [];

        gltf.scene.updateMatrixWorld(true);

        // Drill past single-child wrapper nodes (Sketchfab_Scene -> Sketchfab_model -> pack)
        let root = gltf.scene;
        while (root.children.length === 1) {
            root = root.children[0];
        }

        const isPack = root.children.length > 1;
        const candidates = isPack ? root.children : [root];

        for (const child of candidates) {
            if (cfg.exclude && cfg.exclude.includes(child.name)) continue;
            if (cfg.include && !cfg.include.includes(child.name)) continue;

            const variant = extractVariant(child, cfg);
            if (variant) variants.push(variant);
        }

        treeCache[biome] = variants;
        console.log(`Loaded ${variants.length} variant(s) for ${biome}`);
    }
}

export function PopulateTreesOnChunk(positionsByBiome) {
    const treeGroup = new THREE.Group();
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const tilt = new THREE.Quaternion();
    const yaw = new THREE.Quaternion();

    for (const [biome, positions] of Object.entries(positionsByBiome)) {
        const variants = treeCache[biome];
        const cfg = TREE_CONFIG[biome];
        if (!variants || variants.length === 0 || !cfg || positions.length === 0) continue;

        const buckets = variants.map(() => []);

        for (const { x, y, z, normal } of positions) {
            if (Math.random() >= cfg.probability) continue;

            const variantIdx = Math.floor(Math.random() * variants.length);
            const baseScale = cfg.scale.min + Math.random() * cfg.scale.range;
            const heightMult = 0.85 + Math.random() * 0.45;
            const widthMult = 0.9 + Math.random() * 0.25;

            tilt.setFromUnitVectors(up, normal);
            tilt.rotateTowards(new THREE.Quaternion(), Math.max(0, up.angleTo(normal) - THREE.MathUtils.degToRad(20)));
            yaw.setFromAxisAngle(up, Math.random() * Math.PI * 2); 

            dummy.position.set(x, y, z);
            dummy.quaternion.multiplyQuaternions(tilt, yaw); 
            dummy.scale.set(baseScale * widthMult, baseScale * heightMult, baseScale * widthMult);
            dummy.updateMatrix();
            buckets[variantIdx].push(dummy.matrix.clone());
        }

        for (let v = 0; v < variants.length; v++) {
            const matrices = buckets[v];
            if (matrices.length === 0) continue;

            for (const part of variants[v]) {
                const instanced = new THREE.InstancedMesh(part.geometry, part.material, matrices.length);
                instanced.castShadow = true;
                instanced.receiveShadow = true;
                for (let i = 0; i < matrices.length; i++) {
                    instanced.setMatrixAt(i, matrices[i]);
                }
                instanced.instanceMatrix.needsUpdate = true;
                treeGroup.add(instanced);
            }
        }
    }

    return treeGroup.children.length > 0 ? treeGroup : null;
}