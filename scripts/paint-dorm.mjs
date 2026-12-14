// Translate the fixed room plate into the game's painted, cool 2D palette.
// Work in image space so the illustration and gameplay projection stay aligned.
export async function paintDorm(sharp, input, {mirror = true, chroma = .40, inkStrength = 1} = {}) {
  const source = sharp(input);
  if (mirror) source.flop();
  const {data, info: {width, height}} = await source.ensureAlpha().raw()
    .toBuffer({resolveWithObject: true});
  const lightness = new Float32Array(width * height);
  for (let i = 0; i < lightness.length; i++) {
    const j = i * 4;
    lightness[i] = data[j] * .2126 + data[j + 1] * .7152 + data[j + 2] * .0722;
  }

  const palette = [
    [0, [14, 23, 38]], [42, [25, 39, 59]], [88, [47, 65, 88]],
    [136, [73, 89, 112]], [181, [105, 119, 142]], [220, [147, 156, 176]],
    [255, [181, 190, 200]]
  ];
  const output = Buffer.alloc(width * height * 3);
  const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(v, high));

  function grain(x, y) {
    let bits = Math.imul(x + 503, 0x45d9f3b) ^ Math.imul(y + 941, 0x27d4eb2d);
    bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b);
    return ((bits ^ (bits >>> 16)) >>> 0) / 4294967295 - .5;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x, j = i * 4;
      const u = x / width, v = y / height;
      const alpha = data[j + 3] / 255;
      const fineGrain = grain(x, y);
      const paintGrain = grain(x >> 2, y >> 1) * 2.5
        + grain(x >> 4, y >> 3) * 3 + fineGrain * 2.5;
      const sideShade = 8 * Math.abs(u - .64) + 8 * Math.abs(v - .45);
      const washShade = 5 * clamp((.30 - u) * 5);
      const tone = clamp(lightness[i] - sideShade - washShade + paintGrain, 0, 255);
      const plateTone = Math.floor(tone / 11) * 11 + 5.5;
      const pigment = clamp(tone * .30 + plateTone * .70, 0, 255);
      let step = 1;
      while (step < palette.length - 1 && pigment > palette[step][0]) step++;
      const [start, dark] = palette[step - 1], [end, pale] = palette[step];
      const mix = (pigment - start) / (end - start);

      let ink = 0;
      if (alpha > .2 && x > 1 && x < width - 2 && y > 1 && y < height - 2) {
        const deltaX = Math.abs(lightness[i + 1] - lightness[i - 1]);
        const deltaY = Math.abs(lightness[i + width] - lightness[i - width]);
        const wide = Math.max(Math.abs(lightness[i + 2] - lightness[i - 2]),
          Math.abs(lightness[i + width * 2] - lightness[i - width * 2]));
        ink = .70 * clamp((Math.max(deltaX, deltaY) - 11) / 60)
          + .18 * clamp((wide - 24) / 70);
        ink *= inkStrength;
      }

      // Retain muted fabric/prop colors while keeping the architecture blue-gray.
      const windowFalloff = Math.max(0, 1 - Math.hypot((u - .55) * 1.45, (v - .38) * 1.9));
      const matte = 12 + 9 * windowFalloff + fineGrain;
      for (let channel = 0; channel < 3; channel++) {
        const pigmentColor = dark[channel] + mix * (pale[channel] - dark[channel]);
        const fabric = (data[j + channel] - lightness[i]) * chroma;
        const paper = (pigmentColor + fabric + paintGrain * .8) * (1 - ink)
          + [13, 24, 41][channel] * ink;
        const background = matte + [2, 10, 18][channel];
        output[i * 3 + channel] = Math.round(clamp(background + (paper - background) * alpha, 0, 255));
      }
    }
  }
  return sharp(output, {raw: {width, height, channels: 3}});
}
