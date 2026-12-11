
// copyright: xsyanic - all rights reserved

import { createHash, randomBytes } from "node:crypto";

const IGN_REGEX = /^[A-Za-z0-9_]{3,16}$/;
const UUID_REGEX = /^[0-9a-f]{32}$/i;

function generateJunk() {
  const prefix = "picapes";
  return prefix + createHash("sha256")
    .update(randomBytes(32))
    .digest("hex")
    .slice(0, 64 - prefix.length);
}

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

    const origin = `${req.headers["x-forwarded-proto"] || "https"}://${req.headers.host}`;
    const texture = Buffer.from(data.textureURL, "utf8").toString("base64url"); 
    const junk = generateJunk();

    return res.status(200).json({
      capeGlint: false,
      upsideDown: "false",
      cape_url: `${origin}/mcct/${texture}/${junk}`,
      ear_url: null,
      animatedCape: data.animatedCape
    });

  } catch {
    return res.status(204).end();
  }
}
