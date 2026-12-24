// Water shader was created using this guide: https://gameidea.org/2026/02/01/creating-a-stylized-3d-water-shader/

import * as THREE from 'three';
import vertexShader from './vertex.glsl?raw';
import fragmentShader from './fragment.glsl?raw';
import { vec3 } from 'three/tsl';

export function CreateWaterMaterial(depthTarget, camera, sun){
    const material = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexShader: vertexShader,
        fragmentShader: fragmentShader,
        uniforms: {
            uScreenTexture: { value: depthTarget.texture}, 
            uDepthTexture: { value: depthTarget.depthTexture },
            uProjectionMatrixInverse: { value: camera.projectionMatrixInverse },
            uCameraMatrixWorld: {value: camera.matrixWorld},
            uTime: {value: 0.0},

            uMaxDepth: { value: 0.0 },
            uUnderwaterFogColor: { value: new THREE.Color(0.0, 0.3, 1.0)},
            uFadeStartDepth: {value: 0.0}, 
            uWaterLevel: {value: 0.0},
            uFoamDepth: {value: 0.3},

            uSeaHeight : {value: 3},
            uSeaChoppy : {value: 4.0},
            uSeaSpeed : {value: 2},
            uSeaFreq : {value: 0.04},

            uIterGeometry: {value: 5},
            uIterFragment: {value: 3},
            uOctaveM: { value: new THREE.Matrix2(1.6, 1.2, -1.2, 1.6)},

            uSunDirection: { value: sun.position },
            uSunColor: { value: sun.color },
            uSkyColor: { value: new THREE.Color(0.42, 0.57, 0.95) },
        },
    });

    return material
}

export function CreateDepthTexture(size){
    const depthTexture = new THREE.DepthTexture(size.x, size.y);
    depthTexture.type = THREE.FloatType;
    return depthTexture;
}