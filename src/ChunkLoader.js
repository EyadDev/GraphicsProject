import * as THREE from 'three';
import { CreatePlane } from "./SceneAdder";
import { CreateTerrain } from './TerrainGen';

//forcing deploy

const CHUNK_WIDTH = 64;
const CHUNK_LENGTH = 64;

const WORLD_CHUNK_WIDTH = 10000;
const WORLD_CHUNK_LENGTH = 10000;

const loaded_chunks = [];
let chunk_grid = [];
let radius = 0;
const queue = [];

let SEED = 42;

export function initializeChunkLoader(rad, seed){
    chunk_grid = Array.from({ length: WORLD_CHUNK_LENGTH }, () => Array(WORLD_CHUNK_WIDTH).fill(0));
    radius = rad;
    SEED = seed;
}

export function LoadChunks(cameraX, cameraZ){
    const centerX = Math.floor(cameraX / CHUNK_WIDTH + WORLD_CHUNK_WIDTH / 2);
    const centerZ = Math.floor(cameraZ / CHUNK_LENGTH + WORLD_CHUNK_LENGTH / 2);

    loaded_chunks.forEach((element) => {
        element.visible = false;
        if (element.userData.trees) {
            element.userData.trees.visible = false;
        }
    });

    loaded_chunks.length = 0;

    for(let x = centerX - radius; x < centerX + radius; x++){
        for(let z = centerZ - radius; z < centerZ + radius; z++){
            if(chunk_grid[x][z] === 0){ 
                chunk_grid[x][z] = 1;
                queue.push({ x, z });
            }
            else if(chunk_grid[x][z] !== 1){
                chunk_grid[x][z].visible = true;
                if (chunk_grid[x][z].userData.trees) {
                    chunk_grid[x][z].userData.trees.visible = true;
                }
                loaded_chunks.push(chunk_grid[x][z]);
            }
        }
    }
}

export function BuildNextChunk(scene){
    const next = queue.shift();
    if(!next) return;

    const { x, z } = next;
    chunk_grid[x][z] = CreateTerrain(
        scene, SEED, CHUNK_WIDTH, CHUNK_LENGTH, 512,
        (x - WORLD_CHUNK_WIDTH / 2) * CHUNK_WIDTH,
        (z - WORLD_CHUNK_LENGTH / 2) * CHUNK_LENGTH
    );

    chunk_grid[x][z].visible = false;
    if (chunk_grid[x][z].userData.trees) {
        chunk_grid[x][z].userData.trees.visible = false;
    }
}

export function forceLoad(scene){
    while(queue.length > 0){
        BuildNextChunk(scene);
    }
}