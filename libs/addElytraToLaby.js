// adds elytra to labymod cape images

import sharp from "sharp";

async function convertLabyModCape(image) {
    const metadata = await sharp(image).metadata();

    if (
        !metadata.width ||
        !metadata.height ||
        metadata.width % 22 !== 0 ||
        metadata.height !== (metadata.width / 22) * 17
    ) {
        throw new Error("Invalid LabyMod cape dimensions");
    }

    const scale = metadata.width / 22;

    return await sharp({
        create: {
            width: 64 * scale,
            height: 32 * scale,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 0 }
        }
    })
    .composite([{ input: image, left: 0, top: 0 }])
    .png()
    .toBuffer();
}

export default convertLabyModCape;