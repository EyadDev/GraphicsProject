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

            uMaxDepth: { value: 10.0 },
            uUnderwaterFogColor: { value: new THREE.Color(0, 0.6, 0.8)},
            uFadeStartDepth: {value: 0.0}, 
            uWaterLevel: {value: 0.0},

            uSeaHeight : {value: 1.8},
            uSeaChoppy : {value: 4.0},
            uSeaSpeed : {value: 1.5},
            uSeaFreq : {value: 0.08},

            uIterGeometry: {value: 3},
            uIterFragment: {value: 5},
            uOctaveM: { value: new THREE.Matrix2(1.6, 1.2, -1.2, 1.6)},

            uSunDirection: { value: sun.position },
            uSunColor: { value: sun.color },
            uSkyColor: { value: new THREE.Color(0.5, 0.7, 0.9) },
        },
    });

    return material
}

export function CreateDepthTexture(size){
    const depthTexture = new THREE.DepthTexture(size.x, size.y);
    depthTexture.type = THREE.FloatType;
    return depthTexture;
}