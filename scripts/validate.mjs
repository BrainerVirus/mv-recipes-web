import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { parseRecipeDocument, recipeDocumentDigest } from "./sdk.mjs";

export const read = (file) => readFileSync(file, "utf8");
export function unwrap(result) {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
export function compareSemver(left, right) {
  const a = SEMVER.exec(left)?.slice(1).map(Number);
  const b = SEMVER.exec(right)?.slice(1).map(Number);
  assert(a && b, `Invalid semver: ${left} vs ${right}`);
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

export const family = JSON.parse(read("family.json"));
for (const id of [family.registryId, family.publisherId, family.keyId]) {
  assert(typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id));
}
assert(typeof family.name === "string" && family.name.trim(), "Missing family.name");
assert(family.platform === "web" || family.platform === "desktop", "family.platform must be web or desktop");
const base = new URL(family.baseUrl);
assert(
  base.protocol === "https:" &&
    !base.username &&
    !base.password &&
    !base.search &&
    !base.hash &&
    base.href.endsWith("/") &&
    base.href === family.baseUrl,
  "Use a canonical HTTPS Pages base URL ending in /",
);

export const publicKey = read("keys/publisher.ed25519.pub").trim();
const keyBytes = Buffer.from(publicKey, "base64url");
assert(keyBytes.length === 32 && keyBytes.toString("base64url") === publicKey, "Invalid public key");

const SHOP_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const MIN_HOST = /^\d+(?:\.\d+)*$/;

export const shops = new Map();
const shopDirs = readdirSync("shops", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

for (const shopId of shopDirs) {
  assert(SHOP_ID.test(shopId), `Invalid shop directory: ${shopId}`);
  const configPath = `shops/${shopId}/shop.json`;
  assert(existsSync(configPath), `Missing ${configPath}`);
  const config = JSON.parse(read(configPath));
  assert(config.id === shopId, `${configPath}: id must match folder name ${shopId}`);
  assert(typeof config.name === "string" && config.name.trim(), `${configPath}: missing name`);
  assert(typeof config.kind === "string" && config.kind.trim(), `${configPath}: missing kind`);
  assert(config.channels && typeof config.channels === "object", `${configPath}: missing channels`);
  assert(config.releases && typeof config.releases === "object", `${configPath}: missing releases`);

  const channelKeys = Object.keys(config.channels);
  assert(channelKeys.length > 0, `${configPath}: must configure at least one channel (nightly or stable)`);
  for (const ch of channelKeys) {
    assert(ch === "stable" || ch === "nightly", `${configPath}: unknown channel ${ch}`);
    const entry = config.channels[ch];
    assert(entry && typeof entry === "object", `${configPath}: invalid channel ${ch}`);
    assert(
      entry.status === "available" || (ch === "nightly" && entry.status === "draft"),
      `${configPath}: invalid status ${entry.status} for channel ${ch}`,
    );
    assert(typeof entry.release === "string" && config.releases[entry.release], `${configPath}: channel ${ch} points to unknown release ${entry.release}`);
  }
  if (config.healthQuery !== undefined) {
    assert(typeof config.healthQuery === "string" && config.healthQuery.trim(), `${configPath}: invalid healthQuery`);
  }

  const releaseDir = `shops/${shopId}/releases`;
  const files = readdirSync(releaseDir)
    .filter((file) => file.endsWith(".json"))
    .sort();
  assert(files.length > 0, `${shopId}: no release files in ${releaseDir}`);

  const releases = new Map();
  const seenRevisions = new Set();
  for (const file of files) {
    const version = file.slice(0, -".json".length);
    assert(SEMVER.test(version), `${releaseDir}/${file}: filename must be <semver>.json`);
    const meta = config.releases[version];
    assert(meta && typeof meta === "object", `${configPath}: release ${version} exists on disk but is missing from shop.json releases`);
    assert(Number.isSafeInteger(meta.revision) && meta.revision > 0, `${shopId}@${version}: revision must be a positive integer`);
    assert(!seenRevisions.has(meta.revision), `${shopId}@${version}: duplicate revision ${meta.revision}`);
    seenRevisions.add(meta.revision);
    if (meta.minHostVersion !== undefined) {
      assert(typeof meta.minHostVersion === "string" && MIN_HOST.test(meta.minHostVersion), `${shopId}@${version}: invalid minHostVersion`);
    }
    const sourcePath = `${releaseDir}/${file}`;
    const recipe = unwrap(parseRecipeDocument(read(sourcePath)));
    assert(recipe.id === shopId, `${sourcePath}: recipe.id (${recipe.id}) must match shop ${shopId}`);
    assert(recipe.version === version, `${sourcePath}: recipe.version (${recipe.version}) must match filename ${version}`);
    const digest = await recipeDocumentDigest(recipe);
    releases.set(version, {
      version,
      recipe,
      sourcePath,
      distRecipePath: `recipes/${shopId}/${version}.json`,
      digest,
      meta,
    });
  }
  for (const declaredVersion of Object.keys(config.releases)) {
    assert(releases.has(declaredVersion), `${configPath}: release ${declaredVersion} declared in shop.json but missing ${releaseDir}/${declaredVersion}.json`);
  }

  const orderedVersions = [...releases.keys()].sort((a, b) => {
    const revDiff = releases.get(a).meta.revision - releases.get(b).meta.revision;
    return revDiff !== 0 ? revDiff : compareSemver(a, b);
  });
  const latestVersion = orderedVersions.at(-1);
  const latestRelease = releases.get(latestVersion);
  const nightlyOnly = !config.channels.stable;

  shops.set(shopId, { config, releases, orderedVersions, latestVersion, latestRelease, nightlyOnly });
  const channelSummary = Object.entries(config.channels)
    .map(([ch, c]) => `${ch}:${c.release}(${c.status})`)
    .join(", ");
  console.log(`valid ${shopId} [${channelSummary}] latest=${latestVersion} sha256=${latestRelease.digest}`);
}

assert(shops.size > 0, "No shops found under shops/");
