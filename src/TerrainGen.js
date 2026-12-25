import * as THREE from 'three';

import { GenerateNoiseMap } from './PerlinNoiseGen';
import { CreatePlane } from './SceneAdder';
import { PopulateTreesOnChunk } from './TreeGen.js';

export function CreateTerrain(scene, seed, width, length, Height, row, col){
    const terrain = CreatePlane(
    scene, 
    new THREE.MeshStandardMaterial({ vertexColors: true }), 
    width, length, width, length, 
    new THREE.Vector3(row, 0, col), 
    new THREE.Euler(-Math.PI / 2, 0, 0)
    );

    const pos = terrain.geometry.attributes.position;
    const normals = terrain.geometry.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const color = new THREE.Color();

    const noise_height = HeightMap(seed, width + 1, length + 1, row, -col);
    const noise_continent = ContinentalnessMap(seed, width + 1, length + 1, row, -col);
    const noise_temp = TemperatureMap(seed, width + 1, length + 1, row, -col);
    const noise_erosion = ErosionMap(seed, width + 1, length + 1, row, -col);

    const ocean_threshold = -0.3;
    const land_threshold = 0.3;

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);  

        let sampleHeight = (noise_height[y + width / 2][x + length / 2] * 2.5 + 1) / 2;
        let sampleContinent = noise_continent[y + width / 2][x + length / 2];
        let sampleErosion = 1 / (1 + Math.exp(-4 * noise_erosion[y + width / 2][x + length / 2] + 1));
        let elevation = 0;

        const t = Math.min(1, Math.max(0,(sampleContinent - ocean_threshold) / (land_threshold - ocean_threshold)));
        const blend = t * t * (3 - 2 * t);

        const landHeight = sampleHeight * sampleErosion * Height + 3;

        if(sampleContinent > land_threshold)
            elevation = landHeight
        else if(sampleContinent < ocean_threshold)
            elevation = -30
        else
            elevation = -30 + blend * (landHeight + 30);

        const z = elevation;
        pos.setZ(i, z);
    }

    terrain.geometry.computeVertexNormals();
    terrain.updateMatrixWorld(true);
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(terrain.matrixWorld);
    const worldUp = new THREE.Vector3(0, 1, 0);

    const treePositions = { grass: [], sand: [], snow: [] };
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);  

        let elevation = pos.getZ(i) / Height;
        let temp = noise_temp[y + width / 2][x + length / 2];

        const normal = new THREE.Vector3()
            .fromBufferAttribute(normals, i)
            .applyMatrix3(normalMatrix)
            .normalize();

        if (normal.dot(worldUp) > 0.7) {
            if (elevation < 0.018) {
                color.set(0xe3d84e); // sand
                if (elevation > 0.008 && Math.random() < 0.003) {
                    treePositions.sand.push({
                        x: x + row,
                        y: pos.getZ(i),
                        z: -y + col
                    });
                }
            } else if (temp < -0.13) {
                color.set(0xddecfc); // snow
                if (Math.random() < 0.003) {
                    treePositions.snow.push({
                        x: x + row,
                        y: pos.getZ(i),
                        z: -y + col
                    });
                }
            } else if (temp > 0.13) {
                color.set(0xe3d84e); // sand
            } else {
                color.set(0x2baa11); // Grass
                if (Math.random() < 0.005) {
                    treePositions.grass.push({
                        x: x + row,
                        y: pos.getZ(i),
                        z: -y + col
                    });
                }
            }
        }
        else{
            color.set(0x4e5b6a); // Mountain
        }                   

        color.toArray(colors, i * 3);
    }

    pos.needsUpdate = true;
    terrain.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    const trees = PopulateTreesOnChunk(treePositions);
    if (trees) {
        scene.add(trees);
        terrain.userData.trees = trees;
    }

    return terrain;
}

// To achieve our desired terrain, we will layer several noise maps with different effects together
// this method is inspired by Minecraft world generation

// decides between Ocean/Beach/Land
function ContinentalnessMap(seed, width, length, row, col){
    const scale = 1000;
    const octaves = 2;
    const persistance = 0.5;
    const lacunarity = 1.2; 

    return GenerateNoiseMap(seed, width + 1, length + 1, scale, octaves, persistance, lacunarity, row, col);
}

// the height of the terrain
function HeightMap(seed, width, length, row, col){
    const scale = 200;
    const octaves = 8;
    const persistance = 0.4;
    const lacunarity = 2; 

    return GenerateNoiseMap(seed, width + 1, length + 1, scale, octaves, persistance, lacunarity, row, col);
}

function TemperatureMap(seed, width, length, row, col){
    const scale = 4000;
    const octaves = 5;
    const persistance = 0.5;
    const lacunarity = 4; 

    return GenerateNoiseMap(seed, width + 1, length + 1, scale, octaves, persistance, lacunarity, row, col);
}

function ErosionMap(seed, width, length, row, col){
    const scale = 1000;
    const octaves = 1;
    const persistance = 0.5;
    const lacunarity = 2; 

    return GenerateNoiseMap(seed, width + 1, length + 1, scale, octaves, persistance, lacunarity, row, col);
}

