
// copyright: xsyanic - all rights reserved

import { createHash } from "node:crypto";
import { resolveIgn } from "../../../libs/mojang.js";

const UPSTREAM = "https://capeserver.picapes.syanic.org/profile/";
const CACHE_TIME_SEC = 10 * 60; // 10 minutes
const ALLOWED_DOMAINS = ["syanic.org", "minecraftcapes.net", "wsrv.nl"];

function isAllowedTextureUrl(value) {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:")
      && ALLOWED_DOMAINS.some(
        (domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`)
      );
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  const raw = req.query.ign;
  if (typeof raw !== "string") return res.status(400).end();

  let ign;
  try {
    ign = await resolveIgn(raw);
  } catch (error) {
    return res.status(error.status).json({ error: error.message });
  }

  try {
    const response = await fetch(UPSTREAM + encodeURIComponent(ign));
    if (response.status === 404) {
      const fallback = await fetch(`https://api.minecraftcapes.net/profile/${encodeURIComponent(raw)}`);
      const contentType = fallback.headers.get("content-type");
      if (contentType) res.setHeader("Content-Type", contentType);
      return res.status(fallback.status).send(Buffer.from(await fallback.arrayBuffer()));
    }
    if (!response.ok) return res.status(204).end();
    const data = await response.json();

    if ( typeof data.textureURL !== "string" || !data.textureURL || typeof data.animatedCape !== "boolean" ) {
      return res.status(204).end();
    }
    if (!isAllowedTextureUrl(data.textureURL)) {
      return res.status(204).end();
    }

    const imageResponse = await fetch(data.textureURL, { redirect: "error" });
    if (!imageResponse.ok || !(imageResponse.headers.get("content-type") || "").startsWith("image/")) {
      return res.status(204).end();
    }
    const image = Buffer.from(await imageResponse.arrayBuffer());
    const imageHash = createHash("sha256").update(image).digest("hex");

    const origin = `${req.headers["x-forwarded-proto"] || "https"}://${req.headers.host}`;
    const texture = Buffer.from(data.textureURL, "utf8").toString("base64url"); 

    res.setHeader("Cache-Control", `public, s-maxage=${CACHE_TIME_SEC}`);
    return res.status(200).json({
      capeGlint: false,
      upsideDown: "false",
      cape_url: `${origin}/mcct/${texture}/${imageHash}`,
      ear_url: null,
      animatedCape: data.animatedCape
    });

  } catch {
    return res.status(204).end();
  }
}
