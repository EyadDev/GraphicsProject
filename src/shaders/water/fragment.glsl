uniform sampler2D uDepthTexture; // Texture that maps to the the depth values of the pixels, with the closest being black and furthest being white
uniform sampler2D uScreenTexture; // Rendering with all objects except the water
uniform mat4 uProjectionMatrixInverse; // Inverse Projection matrix
uniform mat4 uCameraMatrixWorld; // Inverse View matrix


uniform float uTime;

uniform float uMaxDepth; // Max depth of the water
uniform vec3 uUnderwaterFogColor; // Color of the water fog 
uniform float uFadeStartDepth; // Depth at which fog fade starts
uniform float uWaterLevel; // Level of the water surface
uniform float uFoamDepth;

uniform float uSeaHeight;
uniform float uSeaChoppy;
uniform float uSeaSpeed;
uniform float uSeaFreq;

uniform int uIterGeometry;
uniform int uIterFragment;
uniform mat2 uOctaveM;

varying vec4 vClipPosition;
varying vec3 world_vert;
varying float wave_height;
varying vec3 vertex_normal_world;
varying vec3 vViewPosition;

uniform vec3 uSunDirection;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;


float hash12(vec2 p) {
    uvec2 q = uvec2(ivec2(p)) * uvec2(1597334677u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334677u;
    return float(n) * (1.0 / 4294967295.0);
}

float noise(in vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return -1.0 + 2.0 * mix(mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
                            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

float sea_octave(vec2 uv, float choppy) {
    uv += noise(uv);
    vec2 wv = 1.0 - abs(sin(uv));
    vec2 swv = abs(cos(uv));
    wv = mix(wv, swv, wv);
    return pow(1.0 - pow(wv.x * wv.y, 0.65), choppy);
}

float map_detailed(vec3 p, float time) {
    float freq = uSeaFreq;
    float amp = uSeaHeight;
    float choppy = uSeaChoppy;
    vec2 uv = p.xz;
    uv.x *= 0.75;
    float h = 0.0;
    for (int i = 0; i < uIterFragment; i++) {
        float d = sea_octave((uv + time * uSeaSpeed) * freq, choppy);
        d += sea_octave((uv - time * uSeaSpeed) * freq, choppy);
        h += d * amp;
        uv *= uOctaveM;
        freq *= 1.9;
        amp *= 0.22;
        choppy = mix(choppy, 1.0, 0.2);
    }
    return p.y - h;
}

float get_linear_depth(sampler2D d_tex, vec2 uv, mat4 inv_proj) {
    float depth = texture(d_tex, uv).x;
    vec3 ndc = vec3(uv * 2.0 - 1.0, depth);
    ndc.z = depth * 2.0 - 1.0;

    vec4 view = inv_proj * vec4(ndc, 1.0);
    return -view.z / view.w;
}

vec3 get_normal_detailed(vec3 p, float eps, float time) {
    vec3 n;
    n.y = map_detailed(p, time);
    n.x = map_detailed(vec3(p.x + eps, p.y, p.z), time) - n.y;
    n.z = map_detailed(vec3(p.x, p.y, p.z + eps), time) - n.y;
    n.y = eps;
    return normalize(n);
}

void main() {
    float lod_epsilon = 0.01;
    vec3 detailed_normal = get_normal_detailed(world_vert, lod_epsilon, uTime);
    //NORMAL = (uCameraMatrixWorld * vec4(detailed_normal, 0.0)).xyz;

    vec2 screenUV = (vClipPosition.xy / vClipPosition.w) * 0.5 + 0.5;

    // linear depth of the water surface itself
    float water_linear_depth = -vViewPosition.z;
    // linear depth of what's behind the water
    float bg_linear_depth = get_linear_depth(uDepthTexture, screenUV, uProjectionMatrixInverse);
    float waterThickness = max(0.0, bg_linear_depth - water_linear_depth);

    if(waterThickness < uFoamDepth){
        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
        return;
    }

    // Calculating the color of the pixel
    vec3 screenColor = texture(uScreenTexture, screenUV).rgb; // The true color of the pixel behind the water
    float fadeRange = max(0.001, uMaxDepth - uFadeStartDepth); // The range of the fading of the water fog
    float depthRatio = clamp((waterThickness - uFadeStartDepth)/fadeRange, 0.0, 1.0); // The ratio between the color of the object and the water fog

    vec3 N = gl_FrontFacing ? detailed_normal : -detailed_normal;
    vec3 V = normalize(cameraPosition - world_vert);
    vec3 L = normalize(uSunDirection);
    vec3 H = normalize(L + V);

    float diffuse = max(dot(N, L), 0.0);
    float specular = pow(max(dot(N, H), 0.0), 200.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);

    vec3 waterColor = uUnderwaterFogColor * (0.4 + 0.6 * diffuse);
    vec3 color = mix(screenColor, waterColor, depthRatio);

    if (gl_FrontFacing) {
        color = mix(color, uSkyColor, fresnel);   // sky reflection
        color += uSunColor * specular;            // sun glint
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
}