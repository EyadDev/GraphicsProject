import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const treeCache = {}; // { grass: , sand: , snow:  }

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

                if (child.material.map) {
                    child.material.alphaTest = 0.5;
                    child.material.side = THREE.DoubleSide;
                }

                parts.push({ geometry, material: child.material });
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
        if (!parts || parts.length === 0 || positions.length === 0) continue;

        const matrices = positions.map(({ x, y, z }) => {
            const baseScale = 1.5 + Math.random() * 1.2;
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