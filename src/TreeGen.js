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

const loader = new GLTFLoader();//built in parser to handel .glb stuff
// { grass: [ variant0Parts, variant1Parts, ... ], sand: [ ... ], snow: [ ... ] }
const treeCache = {};//saves the loaded and cleaned trees,essentially saves all runs of this function so we dont have to redo the work

function extractVariant(root, cfg) {//root of the .glb, biome root/id or something,this runs per tree??
    const parts = [];//holds pieces of a single tree?
    const box = new THREE.Box3();//used to enfoce the min and man tree heights

    root.updateMatrixWorld(true);//updates transformatin matrix to be used later
    root.traverse((child) => {//walks through each child of said root of the tree
        if (!child.isMesh) return;//if no children that we can draw fuck off

        const geometry = child.geometry.clone();//extract data of said child
        geometry.applyMatrix4(child.matrixWorld);//adds it to geometry so its saved when we need it
        geometry.computeBoundingBox();//enforces height range
        box.union(geometry.boundingBox);//measures size of a single piece and adds it to the current pieces

        const material = child.material.clone();//gets the material
        if (cfg.roughness !== undefined) material.roughness = cfg.roughness;//changes the roughness of this tree
        if (cfg.metalness !== undefined) material.metalness = cfg.metalness;//changes the metalness of this tree

        if (material.map) {//texture map of the .glb for his part
            material.alphaTest = 0.5;//remove stuff thats too transparant>50%
            material.transparent = false;//kinda same thing
            material.depthWrite = true;//forces it to use z buffer
            material.side = THREE.DoubleSide;//stops face culling from removing most of the leaf essetntilally
        }

        parts.push({ geometry, material });//save to the parts array
    });

    if (parts.length === 0) return null;//if had no children with mesh give null

    // re-center X/Z to 0 so the tree line dont happen like it is in the models .glb
    const center = new THREE.Vector3();//change center of a certian model
    box.getCenter(center);//finds center
    for (const part of parts) {
        part.geometry.translate(-center.x, -box.min.y, -center.z);//shift all parts to be algined to gether
    }

    return parts;//returns array of parts(so this was called for ONE TREE? if pine does it give back one or the whole submodels as well?)
}

export async function LoadTreeModels() {
    for (const [biome, cfg] of Object.entries(TREE_CONFIG)) { //loop through grass, sand, snow and their settings
        const gltf = await loader.loadAsync(cfg.path); //wait for the .glb file to finish downloading and parsing
        const variants = []; //holds the cleaned tree blueprints for this biome

        gltf.scene.updateMatrixWorld(true); //compute final transforms for everything inside the file before we touch it

        let root = gltf.scene;
        while (root.children.length === 1) { //skip single-child wrapper folders (Sketchfab_Scene -> Sketchfab_model -> pack)
            root = root.children[0];
        }

        const isPack = root.children.length > 1; //true if the file has multiple models bundled inside
        const candidates = isPack ? root.children : [root]; //always keep it as an array so the loop below works either way

        for (const child of candidates) {
            if (cfg.exclude && cfg.exclude.includes(child.name)) continue; //skip stuff we don't want (like Rock_1_)
            if (cfg.include && !cfg.include.includes(child.name)) continue; //if an include list exists, only keep what's in it

            const variant = extractVariant(child, cfg); //clean, flatten, and re-center this one tree
            if (variant) variants.push(variant); //save it if it actually had drawable meshes
        }

        treeCache[biome] = variants; //cache all variants for this biome so we never reload the .glb
        console.log(`Loaded ${variants.length} variant(s) for ${biome}`);
    }
}

export function PopulateTreesOnChunk(positionsByBiome) {
    const treeGroup = new THREE.Group(); //container for all tree meshes on this one chunk
    const dummy = new THREE.Object3D(); //scratchpad object used to build transform matrices
    const up = new THREE.Vector3(0, 1, 0); //straight up direction
    const tilt = new THREE.Quaternion(); //holds the slope tilt rotation
    const yaw = new THREE.Quaternion(); //holds the random spin around Y

    for (const [biome, positions] of Object.entries(positionsByBiome)) {
        const variants = treeCache[biome]; //grab the cached tree blueprints for this biome
        const cfg = TREE_CONFIG[biome]; //grab scale/probability settings for this biome
        if (!variants || variants.length === 0 || !cfg || positions.length === 0) continue; //nothing to spawn here

        const buckets = variants.map(() => []); //one matrix list per tree variant so each variant gets its own InstancedMesh

        for (const { x, y, z, normal } of positions) {
            if (Math.random() >= cfg.probability) continue; //roll the dice to thin out spawns

            const variantIdx = Math.floor(Math.random() * variants.length); //pick a random tree variant
            const baseScale = cfg.scale.min + Math.random() * cfg.scale.range; //random overall size
            const heightMult = 0.85 + Math.random() * 0.45; //slight stretch/squash vertically
            const widthMult = 0.9 + Math.random() * 0.25; //slight stretch/squash horizontally

            tilt.setFromUnitVectors(up, normal); //rotate tree to match terrain slope normal
            tilt.rotateTowards(new THREE.Quaternion(), Math.max(0, up.angleTo(normal) - THREE.MathUtils.degToRad(20))); //clamp tilt to 20 deg max so trees don't lie sideways on cliffs
            yaw.setFromAxisAngle(up, Math.random() * Math.PI * 2); //random facing direction

            dummy.position.set(x, y, z); //place at spawn point
            dummy.quaternion.multiplyQuaternions(tilt, yaw); //combine slope tilt + random spin
            dummy.scale.set(baseScale * widthMult, baseScale * heightMult, baseScale * widthMult); //apply random scale
            dummy.updateMatrix(); //bake pos/rot/scale into dummy.matrix
            buckets[variantIdx].push(dummy.matrix.clone()); //save a copy of the matrix in that variant's bucket
        }

        for (let v = 0; v < variants.length; v++) {
            const matrices = buckets[v];
            if (matrices.length === 0) continue; //no trees of this variant rolled on this chunk

            for (const part of variants[v]) { //loop through trunk, leaves, etc. of this variant
                const instanced = new THREE.InstancedMesh(part.geometry, part.material, matrices.length); //draw all copies in one draw call
                instanced.castShadow = true; //let trees cast shadows onto terrain
                instanced.receiveShadow = true; //let trees receive shadows from other stuff
                for (let i = 0; i < matrices.length; i++) {
                    instanced.setMatrixAt(i, matrices[i]); //stamp each tree's transform into the InstancedMesh
                }
                instanced.instanceMatrix.needsUpdate = true; //tell GPU to upload the updated matrices
                treeGroup.add(instanced); //add to this chunk's tree group
            }
        }
    }

    return treeGroup.children.length > 0 ? treeGroup : null; //return null if nothing spawned on this chunk
}