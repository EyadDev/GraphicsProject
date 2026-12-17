// Code from Sebastian Lague: https://www.youtube.com/watch?v=MRNFcywkUSA

import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

export function GenerateNoiseMap(seed, mapWidth, mapHeight, scale, octaves, persistance, lacunarity){
    const perlin = new ImprovedNoise();
    const noiseMap = Array.from({ length: mapHeight }, () => Array(mapWidth).fill(0.0));

    if(scale <- 0)
        scale = 0.0001;

    const offsetX = Math.sin(seed * 12.9898) * 10000;
    const offsetY = Math.cos(seed * 78.233) * 10000;

    let max = -Number.MAX_VALUE;
    let min = Number.MAX_VALUE;

    for(let y = 0; y < mapHeight; y++){
        for(let x = 0; x < mapWidth; x++){
            let amplitude = 1;
            let frequency = 1;
            let noiseHeight = 0;

            for(let i = 0; i < octaves; i++){
                let sampleX = (x + offsetX) / scale * frequency;
                let sampleY = (y + offsetY) / scale * frequency;

                let perlinValue = perlin.noise(sampleX, sampleY, 0) * 2 - 1;
                noiseHeight += perlinValue * amplitude; 

                amplitude *= persistance;
                frequency *= lacunarity;
            }

            if(noiseHeight > max)
                max = noiseHeight;

            if(noiseHeight < min)
                min = noiseHeight;


            noiseMap[y][x] = noiseHeight;
        }
    }

    const range = max - min;

    for(let y = 0; y < mapHeight; y++){
        for(let x = 0; x < mapWidth; x++){
            noiseMap[y][x] = ((noiseMap[y][x] - min) / range) * 2 - 1;
        }
    }

    return noiseMap
}