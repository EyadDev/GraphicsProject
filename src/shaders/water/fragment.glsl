// Water shader was created using this guide: https://gameidea.org/2026/02/01/creating-a-stylized-3d-water-shader/

uniform sampler2D uDepthTexture; // Texture that maps to the the depth values of the pixels, with the closest being black and furthest being white
uniform sampler2D uScreenTexture; // Rendering with all objects except the water
uniform mat4 uProjectionMatrixInverse; // Inverse Projection matrix
uniform mat4 uCameraMatrixWorld; // Inverse View matrix
uniform float uMaxDepth; // Max depth of the water
uniform vec3 uUnderwaterFogColor; // Color of the water fog 
uniform float uFadeStartDepth; // Depth at which fog fade starts
uniform float uWaterLevel; // Level of the water surface

varying vec4 vClipPosition;

void main() {
    vec2 screenUV = (vClipPosition.xy / vClipPosition.w) * 0.5 + 0.5;

    float depth = texture2D(uDepthTexture, screenUV).x; // Getting depth value from the depth texture (it is stored in the R/X component of the pixel)

    vec3 ndc = vec3(screenUV, depth) * 2.0 - 1.0; // transforming Screen Coordinates into Normalized Device Coordinates   
    
    // The following code gets the world position of the pixel by reverting it's transformation to screen
    vec4 viewPos = uProjectionMatrixInverse * vec4(ndc, 1.0); 
    viewPos /= viewPos.w;
    vec3 worldPos = (uCameraMatrixWorld * viewPos).xyz; 

    // How far the pixel is from the surface of the water
    float waterThickness = max(0.0, uWaterLevel - worldPos.y);

    // Calculating the color of the pixel
    vec3 screenColor = texture(uScreenTexture, screenUV).rgb; // The true color of the pixel behind the water
    float fadeRange = max(0.001, uMaxDepth - uFadeStartDepth); // The range of the fading of the water fog
    float depthRatio = clamp((waterThickness - uFadeStartDepth)/fadeRange, 0.0, 1.0); // The ratio between the color of the object and the water fog

    vec3 newColor = mix(screenColor, uUnderwaterFogColor, depthRatio); // The Mixing of the underwater color and color of object

    gl_FragColor = vec4(newColor, 1.0); // Assign color to pixel
}