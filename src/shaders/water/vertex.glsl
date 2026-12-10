varying vec4 vClipPosition;
varying vec3 vViewPosition;

void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = mvPosition.xyz;
    vClipPosition = projectionMatrix * mvPosition;
    gl_Position = vClipPosition;
}