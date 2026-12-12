// copyright: xsyanic - all rights reserved

import convertLabyModCape from "../../../libs/addElytraToLaby.js";

const ALLOWED_DOMAINS = ["syanic.org", "minecraftcapes.net", "wsrv.nl"];

function isAllowedTextureUrl(value) {
    try {
        const url = new URL(value);
        const hostname = url.hostname.split(".");
        return (url.protocol === "http:" || url.protocol === "https:")
            && ALLOWED_DOMAINS.some((domain) => {
                const domainLabels = domain.split(".");
                return hostname.slice(-domainLabels.length).join(".") === domain;
            });
    } catch {
        return false;
    }
}

export default async function handler(req, res) {
    const { textureurl_base64 } = req.query;

    try {
        const textureUrl = Buffer.from(textureurl_base64, "base64url").toString("utf8");
        if (!isAllowedTextureUrl(textureUrl)) {
            return res.status(400).end();
        }
        const response = await fetch(textureUrl, { redirect: "error" });

        if (!response.ok) {
            return res.status(response.status).send("Texture not found");
        }

        let contentType = response.headers.get("content-type") || "image/png";

        if (!contentType.startsWith("image/")) {
            return res.status(400).send("Invalid image");
        }

        let image = Buffer.from(await response.arrayBuffer());

        // hash will be inaccurate after this step, but who fucking cares?
        // even the mod dosent checks it lol
        const convertedImage = await convertLabyModCape(image);
        if (convertedImage) {
            image = convertedImage;
            contentType = "image/png";
        }

        res.setHeader("Content-Type", contentType);
        res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400, stale-while-revalidate=3600");
        return res.status(200).send(image);
    } catch {
        return res.status(400).send("Invalid texture URL");
    }
}