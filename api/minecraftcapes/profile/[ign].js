
// copyright: xsyanic - all rights reserved

import { createHash, randomBytes } from "node:crypto";

function generateJunk() {
  const prefix = "picapes";
  return prefix + createHash("sha256")
    .update(randomBytes(32))
    .digest("hex")
    .slice(0, 64 - prefix.length);
}

export default async function handler(req, res) {
  try {
    const response = await fetch("https://capeserver.picapes.syanic.org/profile/xsyanic");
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
