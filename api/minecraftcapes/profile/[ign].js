
// copyright: xsyanic - all rights reserved

import { createHash } from "node:crypto";

const IGN_REGEX = /^[A-Za-z0-9_]{3,16}$/;
const UUID_REGEX = /^[0-9a-f]{32}$/i;

export default async function handler(req, res) {
  const raw = req.query.ign;
  if (typeof raw !== "string") return res.status(400).end();

  const uuid = raw.replace(/-/g, "");
  let ign = raw;

  if (UUID_REGEX.test(uuid)) {
    const version = uuid[12];
    if (version === "3") {
      return res.status(400).json({ error: "UUID version 3 cannot be reversed" });
    }
    if (version !== "4") {
      return res.status(400).json({ error: `Unsupported UUID version ${version}` });
    }

    try {
      const profile = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`);
      if (!profile.ok) return res.status(profile.status).end();
      const data = await profile.json();
      if (typeof data.name !== "string" || !IGN_REGEX.test(data.name)) {
        return res.status(502).end();
      }
      ign = data.name;
    } catch {
      return res.status(502).end();
    }
  } else if (!IGN_REGEX.test(ign)) {
    return res.status(400).end();
  }

  try {
    const response = await fetch(`https://capeserver.picapes.syanic.org/profile/${encodeURIComponent(ign)}`);
    if (!response.ok) return res.status(204).end();
    const data = await response.json();

    if ( typeof data.textureURL !== "string" || !data.textureURL || typeof data.animatedCape !== "boolean" ) {
      return res.status(204).end();
    }

    const imageResponse = await fetch(data.textureURL);
    if (!imageResponse.ok || !(imageResponse.headers.get("content-type") || "").startsWith("image/")) {
      return res.status(204).end();
    }
    const image = Buffer.from(await imageResponse.arrayBuffer());
    const imageHash = createHash("sha256").update(image).digest("hex");

    const origin = `${req.headers["x-forwarded-proto"] || "https"}://${req.headers.host}`;
    const texture = Buffer.from(data.textureURL, "utf8").toString("base64url"); 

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
