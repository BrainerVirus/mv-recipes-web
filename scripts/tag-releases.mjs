import { execFileSync } from "node:child_process";
import { family, shops } from "./validate.mjs";

const dryRun = process.argv.includes("--dry-run");
const headSha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

function gh(args, { allowFail = false } = {}) {
  try {
    return execFileSync("gh", args, { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  } catch (error) {
    if (allowFail) return null;
    const msg = error?.stderr?.toString?.() || error?.message || "gh failed";
    throw new Error(`gh ${args.join(" ")} failed: ${msg}`);
  }
}

function buildNotes(shop, version, release, channelLabel) {
  const bundleUrl = `${family.baseUrl}signed/${shop.config.id}/${version}.json`;
  const recipeUrl = `${family.baseUrl}recipes/${shop.config.id}/${version}.json`;
  const notesEn = release.meta.releaseNotes?.en ?? "Release.";
  const notesEs = release.meta.releaseNotes?.es;
  const lines = [
    `**Shop:** ${shop.config.name} (\`${shop.config.id}\`)`,
    `**Version:** \`${version}\` · **Revision:** \`${release.meta.revision}\` · **Channel:** ${channelLabel}`,
    ...(release.meta.minHostVersion ? [`**Min MangaVerse version:** \`${release.meta.minHostVersion}\``] : []),
    `**Platform:** ${family.platform === "web" ? "Web + Desktop" : "Desktop only"}`,
    `**SHA-256:** \`${release.digest}\``,
    "",
    notesEn,
    ...(notesEs ? ["", notesEs] : []),
    "",
    `- Signed bundle: ${bundleUrl}`,
    `- Recipe JSON: ${recipeUrl}`,
    `- Registry: ${family.baseUrl}`,
  ];
  return lines.join("\n");
}

for (const [shopId, shop] of shops) {
  for (const version of shop.orderedVersions) {
    const release = shop.releases.get(version);
    const tag = `${shopId}@${version}`;
    const isStable = shop.config.channels.stable?.release === version;
    const nightly = shop.config.channels.nightly?.release === version ? shop.config.channels.nightly : null;

    let channelLabel = "archived";
    let prerelease = false;
    if (isStable && nightly) {
      channelLabel = "stable + nightly";
      prerelease = false;
    } else if (isStable) {
      channelLabel = "stable";
      prerelease = false;
    } else if (nightly?.status === "draft") {
      channelLabel = "nightly (draft)";
      prerelease = true;
    } else if (nightly) {
      channelLabel = "nightly only";
      prerelease = true;
    }

    const title = `${shop.config.name} v${version}`;
    const notes = buildNotes(shop, version, release, channelLabel);

    if (dryRun) {
      console.log(`[dry-run] ${tag} (${channelLabel}, prerelease=${prerelease})`);
      continue;
    }

    const existingRaw = gh(["release", "view", tag, "--json", "tagName,isPrerelease"], {
      allowFail: true,
    });
    if (!existingRaw) {
      const createArgs = [
        "release",
        "create",
        tag,
        "--target",
        headSha,
        "--title",
        title,
        "--notes",
        notes,
        ...(prerelease ? ["--prerelease"] : []),
      ];
      gh(createArgs);
      console.log(`created release ${tag} (${channelLabel})`);
    } else {
      const existing = JSON.parse(existingRaw);
      if (Boolean(existing.isPrerelease) !== prerelease) {
        gh([
          "release",
          "edit",
          tag,
          `--prerelease=${prerelease}`,
          "--title",
          title,
          "--notes",
          notes,
        ]);
        console.log(`updated release ${tag} -> ${channelLabel} (prerelease=${prerelease})`);
      } else {
        console.log(`unchanged release ${tag} (${channelLabel})`);
      }
    }
  }
}
