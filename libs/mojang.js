// all resuable mojang functions go here

const IGN_REGEX = /^[A-Za-z0-9_]{3,16}$/;
const UUID_REGEX = /^[0-9a-f]{32}$/i;

export function isValidIgn(value) {
  return typeof value === "string" && IGN_REGEX.test(value);
}

export function normalizeUuid(value) {
  if (typeof value !== "string") return null;
  const uuid = value.replace(/-/g, "");
  return UUID_REGEX.test(uuid) ? uuid : null;
}

function makeError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function getIgnFromUuid(uuid) {
  if (!UUID_REGEX.test(uuid)) throw makeError("Invalid UUID", 400);

  const version = uuid[12];
  if (version === "3") throw makeError("UUID version 3 cannot be reversed", 400);
  if (version !== "4") throw makeError(`Unsupported UUID version ${version}`, 400);

  let response;
  try {
    response = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`);
  } catch {
    throw makeError("Mojang profile lookup failed", 502);
  }
  if (!response.ok) throw makeError("Mojang profile lookup failed", response.status);

  let data;
  try {
    data = await response.json();
  } catch {
    throw makeError("Invalid Mojang profile response", 502);
  }
  if (!isValidIgn(data.name)) throw makeError("Invalid Mojang profile response", 502);
  return data.name;
}

export async function resolveIgn(value) {
  const uuid = normalizeUuid(value);
  if (uuid) return getIgnFromUuid(uuid);
  if (!isValidIgn(value)) throw makeError("Invalid IGN or UUID", 400);
  return value;
}
