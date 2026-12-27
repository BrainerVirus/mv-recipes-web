import assert from "node:assert/strict";
import { createPrivateKey, createPublicKey, sign } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { family, publicKey, read, shops, unwrap } from "./validate.mjs";
import {
  publisherKeyFingerprint,
  displayPublisherKeyFingerprint,
  descriptorSigningBytes,
  parseSignedRecipeDescriptor,
  verifyDescriptorAgainstRecipe,
} from "./sdk.mjs";

const args = new Set(process.argv.slice(2));
const verify = args.has("--verify");
const stage = args.has("--stage");
for (const arg of args) {
  assert(arg === "--verify" || arg === "--stage", "Usage: node scripts/sign.mjs [--verify] [--stage]");
}

const { name, platform, baseUrl, registryId, publisherId, keyId } = family;
const record = { algorithm: "Ed25519", publisherId, keyId, publicKey, status: "active" };
const publisherKeys = [record];
const fingerprint = unwrap(await publisherKeyFingerprint(record));
const displayFingerprint = displayPublisherKeyFingerprint(fingerprint);
const key = await crypto.subtle.importKey(
  "raw",
  Buffer.from(publicKey, "base64url"),
  "Ed25519",
  false,
  ["verify"],
);

let privateKey;
if (!verify) {
  assert(process.env.RECIPES_SIGNING_KEY, "Missing RECIPES_SIGNING_KEY");
  privateKey = createPrivateKey(process.env.RECIPES_SIGNING_KEY);
  assert(
    privateKey.asymmetricKeyType === "ed25519" &&
      createPublicKey(privateKey).export({ format: "jwk" }).x === publicKey,
    "Wrong signing key",
  );
  rmSync("signed", { recursive: true, force: true });
  mkdirSync("signed", { recursive: true });
}

function publish(filePath, data) {
  const text = JSON.stringify(data, null, 2) + "\n";
  assert(Buffer.byteLength(text) <= 256000, `${filePath} exceeds fetch limit`);
  if (verify) {
    assert.deepEqual(JSON.parse(read(filePath)), data, `Mismatch: ${filePath}`);
  } else {
    mkdirSync(path.dirname(filePath), { recursive: true });
    writeFileSync(filePath, text);
  }
}

const entries = [];
const shopsSummary = {};
const expectedFiles = new Set();

for (const [shopId, shop] of shops) {
  const releaseSummaries = {};
  let latestSigned = null;

  for (const version of shop.orderedVersions) {
    const release = shop.releases.get(version);
    const { recipe, distRecipePath, digest, meta } = release;
    const versionBundlePath = `signed/${shopId}/${version}.json`;
    expectedFiles.add(versionBundlePath);
    const manifestUrl = baseUrl + distRecipePath;
    const payload = {
      formatVersion: 2,
      descriptorType: "recipe",
      registryId,
      publisherId,
      providerId: shopId,
      version: recipe.version,
      revision: meta.revision,
      keyId,
      digest,
      artifactLocator: manifestUrl,
      ...(meta.minHostVersion !== undefined ? { minHostVersion: meta.minHostVersion } : {}),
      declaredDomains: recipe.domains,
      permissions: ["network.http", "storage.local"],
      operations: recipe.capabilities,
      languages: recipe.languages,
      contentFlags: recipe.contentFlags,
    };
    const message = descriptorSigningBytes(payload);
    const signature = verify
      ? JSON.parse(read(versionBundlePath)).descriptor.signature
      : sign(null, message, privateKey).toString("base64url");
    const descriptor = unwrap(parseSignedRecipeDescriptor({ ...payload, signature }));
    const sigBytes = Buffer.from(signature, "base64url");
    assert(
      sigBytes.toString("base64url") === signature &&
        (await crypto.subtle.verify("Ed25519", key, sigBytes, message)),
      `Invalid signature: ${shopId}@${version}`,
    );
    unwrap(await verifyDescriptorAgainstRecipe(descriptor, recipe));
    const bundleData = { descriptor, recipe, publisherKeys };
    publish(versionBundlePath, bundleData);

    releaseSummaries[version] = {
      version,
      revision: meta.revision,
      ...(meta.minHostVersion !== undefined ? { minHostVersion: meta.minHostVersion } : {}),
      digest,
      manifestUrl,
      installUrl: baseUrl + versionBundlePath,
    };

    if (version === shop.latestVersion) {
      latestSigned = { bundleData, descriptor, manifestUrl, recipe };
    }
  }

  assert(latestSigned, `Missing latest release for ${shopId}`);
  const aliasPath = `signed/${shopId}.json`;
  expectedFiles.add(aliasPath);
  publish(aliasPath, latestSigned.bundleData);

  entries.push({
    name: latestSigned.recipe.name,
    manifestUrl: latestSigned.manifestUrl,
    descriptor: latestSigned.descriptor,
    installUrl: baseUrl + aliasPath,
  });

  shopsSummary[shopId] = {
    id: shopId,
    name: shop.config.name,
    kind: shop.config.kind,
    nightlyOnly: shop.nightlyOnly,
    channels: shop.config.channels,
    latestVersion: shop.latestVersion,
    releases: releaseSummaries,
  };
}

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out.sort();
}

assert.deepEqual(listFiles("signed"), [...expectedFiles].sort(), "Remove obsolete signed files");

publish("index.json", {
  name,
  platform,
  registryUrl: baseUrl + "index.json",
  publisherKeys,
  fingerprint,
  displayFingerprint,
  entries,
  shops: shopsSummary,
});

if (stage) {
  rmSync("dist", { recursive: true, force: true });
  mkdirSync("dist/recipes", { recursive: true });
  mkdirSync("dist/signed", { recursive: true });
  copyFileSync("index.html", "dist/index.html");
  copyFileSync("index.json", "dist/index.json");
  for (const [shopId, shop] of shops) {
    mkdirSync(`dist/recipes/${shopId}`, { recursive: true });
    mkdirSync(`dist/signed/${shopId}`, { recursive: true });
    copyFileSync(`signed/${shopId}.json`, `dist/signed/${shopId}.json`);
    for (const version of shop.orderedVersions) {
      const release = shop.releases.get(version);
      copyFileSync(release.sourcePath, `dist/${release.distRecipePath}`);
      copyFileSync(`signed/${shopId}/${version}.json`, `dist/signed/${shopId}/${version}.json`);
    }
  }
}

console.log(
  `${verify ? "verified" : "signed"} ${entries.length} shops (${expectedFiles.size - entries.length} versioned bundles) • ${displayFingerprint}`,
);
