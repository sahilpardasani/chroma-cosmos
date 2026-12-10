# CHROMA color and emission research

Research date: 10 December 2026. These principles inform an artistic renderer, not a spectral or physical galaxy simulation.

## What behaves differently from paint

Colored light adds. Red plus green light can appear yellow, blue plus green cyan, and a balanced sum of RGB approaches white. Paint instead removes parts of incident light through absorption. CHROMA should preserve separate colored filaments and brighten their overlaps; averaging every participant into a single flat hue loses their identity.

Source: [Exploratorium, Mix & Match](https://annex.exploratorium.edu/exhibits/mix_n_match/), [Color Mixing](https://annex.exploratorium.edu/xref/phenomena/color_mixing_%28additive%29.html).

## Linear light before display

Three.js uses Linear-sRGB as its working space and converts hexadecimal/CSS inputs through THREE.Color. Emission sums and interpolation belong in that space. The final display conversion is sRGB. Shader code must not manually apply another input conversion to those already linear uniforms.

Implementation: field shader sums its separate palette-band emission terms in linear values, attenuates dust, then compresses highlights by a common channel scale to preserve hue ratios. It retains the Three.js output color-space chunk. This is not a claim of full physical compositing: separate materials blended directly into a display framebuffer still require a linear render target and a single final output pass for rigorous inter-object linear blending.

Source: [Three.js Color Management](https://threejs.org/manual/pages/color-management.html).

## Why NASA nebula images have distinct colors

Emission nebulae glow from excited gas; reflection nebulae scatter nearby starlight; thick dust can obscure visible light. Different observed bands may be assigned visible colors in published composites. There is no universal "correct NASA purple": palette mapping depends on the observation and presentation.

Implementation: nebulae use distinct spatial emission masks for the three chosen colors. Dense cavities attenuate the result; bright filaments retain separate colors. Galaxy bulges remain warmer while arms and small luminous knots retain the selected palette. Dust lanes suppress short-channel light somewhat more strongly, an illustrative approximation of wavelength-dependent extinction, not a calibrated interstellar dust law.

Source: [NASA, Decoding Nebulae](https://science.nasa.gov/universe/stories/quick-reads/decoding-nebulae/), [NASA, Trifid composite color assignment](https://science.nasa.gov/asset/hubble/full-trifid-nebula-rubin-image-with-hubble-close-up/).

## Morphology integration

The field shader supports classic and barred spirals, smooth elliptical galaxies, ring galaxies and clumpy irregular galaxies. Nebula masks support diffuse clouds, tall pillar structures, shells and bipolar butterfly lobes. These are procedural interpretations; shapes are not imported telescope data. Seeded density patterns make combinations repeatable. No color strobe or global palette cycling is introduced by this shader.
