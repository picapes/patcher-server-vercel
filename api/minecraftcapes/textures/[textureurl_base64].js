// copyright: xsyanic - all rights reserved

export default async function handler(req, res) {
    const { textureurl_base64 } = req.query;

    try {
        const textureUrl = Buffer.from(textureurl_base64, "base64url").toString("utf8");
        const response = await fetch(textureUrl);

        if (!response.ok) {
            return res.status(response.status).send("Texture not found");
        }

        const contentType = response.headers.get("content-type") || "image/png";

        if (!contentType.startsWith("image/")) {
            return res.status(400).send("Invalid image");
        }

        const image = Buffer.from(await response.arrayBuffer());

        res.setHeader("Content-Type", contentType);
        res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400, stale-while-revalidate=3600");
        return res.status(200).send(image);
    } catch {
        return res.status(400).send("Invalid texture URL");
    }
}