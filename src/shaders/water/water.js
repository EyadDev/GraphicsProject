import * as THREE from 'three';
import vertexShader from './vertex.glsl?raw';
import fragmentShader from './fragment.glsl?raw';
import { vec3 } from 'three/tsl';

export function CreateWaterMaterial(depthTarget, camera){
    const material = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexShader: vertexShader,
        fragmentShader: fragmentShader,
        uniforms: {
            uScreenTexture: { value: depthTarget.texture}, 
            uDepthTexture: { value: depthTarget.depthTexture },
            uProjectionMatrixInverse: { value: camera.projectionMatrixInverse },
            uCameraMatrixWorld: {value: camera.matrixWorld},
            uMaxDepth: { value: 10.0 },
            uUnderwaterFogColor: { value: new THREE.Color(0, 0.6, 0.8)},
            uFadeStartDepth: {value: 0.0}, 
            uWaterLevel: {value: 0.0}
        },
    });

    return material
}

export function CreateDepthTexture(size){
    const depthTexture = new THREE.DepthTexture(size.x, size.y);
    depthTexture.type = THREE.FloatType;
    return depthTexture;
}