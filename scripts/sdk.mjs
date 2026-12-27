// packages/extensions-sdk/dist/contract-types.js
var PROVIDER_OPERATION_NAMES = [
  "search",
  "detail",
  "chapters",
  "pages",
  "browseLatest",
  "browsePopular",
  "browseTrending",
  "browseRecent",
  "browseTopRated",
  "browseFinished",
  "browseGenre"
];

// packages/shared/dist/result.js
function ok(value) {
  return { ok: true, value };
}
function err(error) {
  return { ok: false, error };
}
function createAppError(input) {
  return {
    code: input.code,
    message: input.message,
    ...input.cause !== void 0 ? { cause: input.cause } : {},
    ...input.providerId !== void 0 ? { providerId: input.providerId } : {},
    ...input.retryable !== void 0 ? { retryable: input.retryable } : {},
    ...input.details !== void 0 ? { details: input.details } : {}
  };
}

// packages/shared/dist/manga.js
function toProviderMangaId(id) {
  return id;
}

// packages/shared/dist/provider.js
import { z as z2 } from "zod";

// packages/shared/dist/content-selection.js
import { z } from "zod";

// packages/shared/dist/language-tags.js
var UNKNOWN_LANGUAGE_TAG = "und";
var MAX_LANGUAGE_TAG_LENGTH = 35;
var MAX_CONTENT_LANGUAGES = 32;
var UNKNOWN_SPELLINGS = /* @__PURE__ */ new Set(["und", "unknown"]);
var LANGUAGE_SUBTAG = /^[A-Za-z]{2,3}$/;
var SCRIPT_SUBTAG = /^[A-Za-z]{4}$/;
var REGION_SUBTAG = /^(?:[A-Za-z]{2}|[0-9]{3})$/;
var VARIANT_SUBTAG = /^(?:[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/;
function isVariantOrLater(parts, index) {
  return parts.slice(index).every((part) => VARIANT_SUBTAG.test(part));
}
function parseTag(value) {
  if (value.length === 0 || value.length > MAX_LANGUAGE_TAG_LENGTH)
    return void 0;
  const parts = value.split("-");
  if (parts.some((part) => part.length === 0))
    return void 0;
  const language = parts[0];
  if (language === void 0 || !LANGUAGE_SUBTAG.test(language))
    return void 0;
  let index = 1;
  let script;
  let region;
  const next = parts[index];
  if (next !== void 0 && SCRIPT_SUBTAG.test(next)) {
    script = next;
    index += 1;
  }
  const maybeRegion = parts[index];
  if (maybeRegion !== void 0 && REGION_SUBTAG.test(maybeRegion)) {
    region = maybeRegion;
    index += 1;
  }
  const variants = parts.slice(index);
  if (variants.length > 2)
    return void 0;
  if (!isVariantOrLater(parts, index))
    return void 0;
  return {
    language: language.toLowerCase(),
    ...script !== void 0 ? { script: capitalize(script) } : {},
    ...region !== void 0 ? { region: region.toUpperCase() } : {},
    variants: variants.map((variant) => variant.toLowerCase())
  };
}
function capitalize(value) {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1).toLowerCase()}`;
}
function formatTag(tag) {
  return [
    tag.language,
    ...tag.script !== void 0 ? [tag.script] : [],
    ...tag.region !== void 0 ? [tag.region] : [],
    ...tag.variants
  ].join("-");
}
function aliasFor(raw, aliases2) {
  if (aliases2 === void 0)
    return void 0;
  const direct = aliases2[raw];
  if (typeof direct === "string")
    return direct;
  const lowered = raw.toLowerCase();
  for (const [key, value] of Object.entries(aliases2)) {
    if (key.toLowerCase() === lowered && typeof value === "string")
      return value;
  }
  return void 0;
}
function normalizeLanguageTag(raw, aliases2) {
  if (typeof raw !== "string")
    return void 0;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_LANGUAGE_TAG_LENGTH)
    return void 0;
  if (UNKNOWN_SPELLINGS.has(trimmed.toLowerCase()))
    return UNKNOWN_LANGUAGE_TAG;
  const aliased = aliasFor(trimmed, aliases2) ?? trimmed;
  const parsed = parseTag(aliased);
  return parsed === void 0 ? void 0 : formatTag(parsed);
}
function normalizeContentLanguages(raw, options = {}) {
  const max = options.max ?? MAX_CONTENT_LANGUAGES;
  const out = [];
  for (const entry of raw) {
    if (out.length >= max)
      break;
    const tag = normalizeLanguageTag(entry, options.aliases);
    if (tag === void 0 || out.includes(tag))
      continue;
    out.push(tag);
  }
  return out;
}
function normalizeDeclaredLanguages(raw) {
  return normalizeContentLanguages(raw, { max: Number.POSITIVE_INFINITY });
}
function singleDeclaredLanguage(declared) {
  if (declared === void 0)
    return void 0;
  const languages = normalizeDeclaredLanguages(declared);
  if (languages.length !== 1)
    return void 0;
  const [only] = languages;
  return only === void 0 || only === UNKNOWN_LANGUAGE_TAG ? void 0 : only;
}
function contentLanguageMatches(filter2, candidate) {
  if (filter2 === candidate)
    return true;
  if (filter2 === UNKNOWN_LANGUAGE_TAG || candidate === UNKNOWN_LANGUAGE_TAG)
    return false;
  const filterBase = filter2.split("-")[0];
  const candidateBase = candidate.split("-")[0];
  if (filterBase !== candidateBase)
    return false;
  return filter2 === filterBase;
}

// packages/shared/dist/content-selection.js
var ALL_CONTENT_LANGUAGES = { kind: "all" };
var INHERIT_CONTENT_SELECTION = { kind: "inherit" };
var CONTENT_SELECTION_MESSAGE = "Content selection must be all languages or a non-empty list of language codes.";
var PROVIDER_CONTENT_SELECTION_MESSAGE = "Provider content selection must inherit, be all languages, or be a non-empty list of language codes.";
function onlyContentLanguages(raw) {
  const tags = normalizeContentLanguages(raw);
  return tags.length === 0 ? void 0 : { kind: "only", tags };
}
function parseContentSelection(raw) {
  if (typeof raw !== "object" || raw === null)
    return void 0;
  const record2 = raw;
  if (record2.kind === "all")
    return ALL_CONTENT_LANGUAGES;
  if (record2.kind !== "only" || !Array.isArray(record2.tags))
    return void 0;
  return onlyContentLanguages(record2.tags);
}
function parseProviderContentSelection(raw) {
  if (typeof raw === "object" && raw !== null && raw.kind === "inherit") {
    return INHERIT_CONTENT_SELECTION;
  }
  return parseContentSelection(raw);
}
function chapterLanguageAllowed(languages, chapterLanguage) {
  if (languages === void 0)
    return true;
  return languages.some((tag) => contentLanguageMatches(tag, chapterLanguage));
}
var contentSelectionSchema = z.unknown().transform((value, context) => {
  const parsed = parseContentSelection(value);
  if (parsed === void 0) {
    context.addIssue({ code: "custom", message: CONTENT_SELECTION_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});
var providerContentSelectionSchema = z.unknown().transform((value, context) => {
  const parsed = parseProviderContentSelection(value);
  if (parsed === void 0) {
    context.addIssue({ code: "custom", message: PROVIDER_CONTENT_SELECTION_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});

// packages/shared/dist/provider.js
function hasProviderCapability(manifest, capability) {
  return manifest.capabilities[capability] === true;
}
var CAPABILITY_KEYS = [
  "discovery.search",
  "discovery.advancedSearch",
  "discovery.latest",
  "discovery.popular",
  "discovery.browse",
  "metadata.details",
  "metadata.chapters",
  "metadata.pages",
  "metadata.recommendations",
  "metadata.relatedTitles",
  "metadata.tags",
  "metadata.languages",
  "auth.login",
  "auth.logout",
  "auth.library",
  "content.nsfw",
  "content.ratingFilter",
  "content.tagFilter",
  "download.chapters",
  "download.pages",
  "tracking.sync",
  "tracking.link",
  "ops.officialApi",
  "ops.scraping",
  "ops.antiBot"
];
var PERMISSION_KEYS = [
  "network.http",
  "network.websocket",
  "storage.local",
  "storage.read",
  "storage.write"
];
var CAPABILITIES_MESSAGE = "Manifest capabilities must be a non-empty object of known boolean flags.";
var LANGUAGES_MESSAGE = "Manifest languages must be a non-empty array of non-empty strings.";
var nonEmptyString = (message) => z2.string({ error: message }).refine((value) => value.trim().length > 0, { error: message });
var httpUrl = (message) => z2.url({ protocol: /^https?$/, error: message });
var optionalText = z2.unknown().transform((value) => typeof value === "string" ? value : void 0).exactOptional();
var optionalNonEmptyText = z2.unknown().transform((value) => typeof value === "string" && value.trim().length > 0 ? value : void 0).exactOptional();
var capabilityDetailSchema = z2.object({
  key: z2.enum(CAPABILITY_KEYS, { error: "Capability detail key is invalid." }),
  supported: z2.boolean({ error: "Capability detail supported must be boolean." }),
  rateLimitRpm: z2.number({ error: "Capability detail rateLimitRpm must be non-negative." }).min(0, { error: "Capability detail rateLimitRpm must be non-negative." }).exactOptional(),
  requiresAuth: z2.boolean({ error: "Capability detail requiresAuth must be boolean." }).exactOptional(),
  knownRestrictions: z2.array(nonEmptyString("Capability detail knownRestrictions must be non-empty strings."), {
    error: "Capability detail knownRestrictions must be non-empty strings."
  }).exactOptional()
}, { error: "Each capability detail must be an object." });
var providerSettingsSupportSchema = z2.object({
  regionLocales: z2.array(nonEmptyString("settingsSupport.regionLocales must be non-empty strings.")).min(1, { error: "settingsSupport.regionLocales must be a non-empty array." }).exactOptional(),
  defaultSorts: z2.array(nonEmptyString("settingsSupport.defaultSorts must be non-empty strings.")).min(1, { error: "settingsSupport.defaultSorts must be a non-empty array." }).exactOptional(),
  providerOptionKeys: z2.array(nonEmptyString("settingsSupport.providerOptionKeys must be non-empty strings.")).min(1, { error: "settingsSupport.providerOptionKeys must be a non-empty array." }).exactOptional()
}, { error: "Manifest settingsSupport must be an object." }).exactOptional();
var DOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
function isProviderDomainPattern(value) {
  const host = value.startsWith("*.") ? value.slice(2) : value;
  return DOMAIN_PATTERN.test(host);
}
var providerDomainPatternSchema = z2.string({ error: "Manifest network.domains entries must be strings." }).trim().toLowerCase().refine(isProviderDomainPattern, {
  error: "Manifest network.domains entries must be bare hostnames or a leading wildcard such as *.example.org."
});
var providerManifestSchema = z2.object({
  id: nonEmptyString("Manifest id is required."),
  name: nonEmptyString("Manifest name is required."),
  version: nonEmptyString("Manifest version is required."),
  source: z2.object({
    url: httpUrl("Manifest source.url must be a valid http/https URL."),
    homepageUrl: httpUrl("Manifest source.homepageUrl must be a valid http/https URL.").exactOptional(),
    manifestUrl: httpUrl("Manifest source.manifestUrl must be a valid http/https URL.").exactOptional(),
    publisher: optionalNonEmptyText
  }, { error: "Manifest source.url must be a valid http/https URL." }),
  compatibility: z2.object({
    minAppVersion: optionalNonEmptyText,
    maxAppVersion: optionalNonEmptyText,
    platforms: z2.array(z2.enum(["web", "desktop", "mobile"], {
      error: "Manifest compatibility.platforms has invalid entry."
    }), { error: "Manifest compatibility.platforms must be a non-empty array." }).min(1, { error: "Manifest compatibility.platforms must be a non-empty array." })
  }, { error: "Manifest compatibility is required." }),
  network: z2.object({
    domains: z2.array(providerDomainPatternSchema, {
      error: "Manifest network.domains must be an array."
    }).min(1, { error: "Manifest network.domains must be a non-empty array." }).max(32, { error: "Manifest network.domains has too many entries." })
  }, { error: "Manifest network must be an object." }).exactOptional(),
  capabilities: z2.partialRecord(z2.enum(CAPABILITY_KEYS, { error: CAPABILITIES_MESSAGE }), z2.boolean({ error: CAPABILITIES_MESSAGE }), { error: CAPABILITIES_MESSAGE }).refine((value) => Object.keys(value).length > 0, { error: CAPABILITIES_MESSAGE }),
  capabilityDetails: z2.array(capabilityDetailSchema, { error: "Manifest capabilityDetails must be an array." }).exactOptional(),
  settingsSupport: providerSettingsSupportSchema,
  permissions: z2.array(z2.enum(PERMISSION_KEYS, { error: "Manifest permissions contains unknown permission." }), {
    error: "Manifest permissions must be a non-empty array."
  }).min(1, { error: "Manifest permissions must be a non-empty array." }),
  languages: z2.array(nonEmptyString(LANGUAGES_MESSAGE), { error: LANGUAGES_MESSAGE }).min(1, { error: LANGUAGES_MESSAGE }),
  contentFlags: z2.object({
    nsfw: z2.boolean({ error: "Manifest contentFlags.nsfw must be boolean." }),
    suggestive: z2.boolean({ error: "Manifest contentFlags.suggestive must be boolean." }),
    violence: z2.boolean({ error: "Manifest contentFlags.violence must be boolean." })
  }, { error: "Manifest contentFlags is required." }),
  description: optionalText,
  checksum: optionalNonEmptyText,
  signature: optionalNonEmptyText,
  recipe: z2.record(z2.string(), z2.unknown()).exactOptional(),
  imageReferer: z2.literal("origin").exactOptional(),
  approvedForWeb: z2.boolean().exactOptional()
}, { error: "Manifest must be an object." });
var providerSettingsSchema = z2.object({
  enabled: z2.boolean().exactOptional(),
  contentSelection: providerContentSelectionSchema.exactOptional(),
  /**
   * Legacy input only. `validateProviderSettings` reads it as an `only`
   * override and never writes it back; the stored key is `contentSelection`.
   */
  preferredLanguages: z2.array(z2.string()).exactOptional(),
  nsfwAllowed: z2.boolean().exactOptional(),
  includedTags: z2.array(z2.string()).exactOptional(),
  excludedTags: z2.array(z2.string()).exactOptional(),
  contentRatingFilters: z2.array(z2.enum(["unknown", "safe", "suggestive", "mature", "explicit"])).exactOptional(),
  regionLocale: z2.string().exactOptional(),
  authStatePlaceholder: z2.enum(["anonymous", "session", "unknown"]).exactOptional(),
  providerOptions: z2.record(z2.string(), z2.unknown()).exactOptional(),
  rateLimitOverrideRpm: z2.number().exactOptional(),
  defaultSort: z2.string().exactOptional()
});
function providerDomainsAllowHost(domains, host) {
  const normalized = host.trim().toLowerCase().replace(/\.$/, "");
  if (normalized.length === 0 || normalized.includes("/") || normalized.includes(":") || normalized.includes("@") || /\s/.test(normalized)) {
    return false;
  }
  return domains.some((pattern) => {
    if (!pattern.startsWith("*."))
      return normalized === pattern;
    const suffix = pattern.slice(1);
    return normalized.endsWith(suffix) && normalized !== suffix.slice(1);
  });
}

// packages/shared/dist/bounded-json.js
var MAX_DEPTH = 64;
function utf8ByteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}
function isWhitespace(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function skipWhitespace(state) {
  while (state.index < state.text.length) {
    const code = state.text.charCodeAt(state.index);
    if (!isWhitespace(code))
      return;
    state.index += 1;
  }
}
function fail(state) {
  state.failed = true;
  return void 0;
}
function isDigit(code) {
  return code >= 48 && code <= 57;
}
function hexValue(code) {
  if (code >= 48 && code <= 57)
    return code - 48;
  if (code >= 65 && code <= 70)
    return code - 65 + 10;
  if (code >= 97 && code <= 102)
    return code - 97 + 10;
  return -1;
}
function parseString(state) {
  const text = state.text;
  state.index += 1;
  const parts = [];
  let chunkStart = state.index;
  while (state.index < text.length) {
    const code = text.charCodeAt(state.index);
    if (code === 34) {
      parts.push(text.slice(chunkStart, state.index));
      state.index += 1;
      return parts.join("");
    }
    if (code === 92) {
      parts.push(text.slice(chunkStart, state.index));
      state.index += 1;
      if (state.index >= text.length)
        return fail(state);
      const escape = text.charCodeAt(state.index);
      state.index += 1;
      if (escape === 34)
        parts.push('"');
      else if (escape === 92)
        parts.push("\\");
      else if (escape === 47)
        parts.push("/");
      else if (escape === 98)
        parts.push("\b");
      else if (escape === 102)
        parts.push("\f");
      else if (escape === 110)
        parts.push("\n");
      else if (escape === 114)
        parts.push("\r");
      else if (escape === 116)
        parts.push("	");
      else if (escape === 117) {
        if (state.index + 4 > text.length)
          return fail(state);
        let unit = 0;
        for (let offset = 0; offset < 4; offset += 1) {
          const digit = hexValue(text.charCodeAt(state.index + offset));
          if (digit < 0)
            return fail(state);
          unit = unit * 16 + digit;
        }
        state.index += 4;
        parts.push(String.fromCharCode(unit));
      } else {
        return fail(state);
      }
      chunkStart = state.index;
      continue;
    }
    if (code < 32)
      return fail(state);
    state.index += 1;
  }
  return fail(state);
}
function parseNumber(state) {
  const text = state.text;
  const start = state.index;
  if (text.charCodeAt(state.index) === 45)
    state.index += 1;
  if (state.index >= text.length)
    return fail(state);
  const first = text.charCodeAt(state.index);
  if (first === 48) {
    state.index += 1;
  } else if (first >= 49 && first <= 57) {
    state.index += 1;
    while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
      state.index += 1;
    }
  } else {
    return fail(state);
  }
  if (state.index < text.length && text.charCodeAt(state.index) === 46) {
    state.index += 1;
    if (state.index >= text.length || !isDigit(text.charCodeAt(state.index))) {
      return fail(state);
    }
    while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
      state.index += 1;
    }
  }
  if (state.index < text.length) {
    const exponent = text.charCodeAt(state.index);
    if (exponent === 101 || exponent === 69) {
      state.index += 1;
      if (state.index < text.length) {
        const sign = text.charCodeAt(state.index);
        if (sign === 43 || sign === 45)
          state.index += 1;
      }
      if (state.index >= text.length || !isDigit(text.charCodeAt(state.index))) {
        return fail(state);
      }
      while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
        state.index += 1;
      }
    }
  }
  const value = Number(text.slice(start, state.index));
  return Number.isFinite(value) ? value : fail(state);
}
function parseArray(state, depth) {
  state.index += 1;
  const out = [];
  skipWhitespace(state);
  if (state.text.charCodeAt(state.index) === 93) {
    state.index += 1;
    return out;
  }
  while (!state.failed) {
    const value = parseValue(state, depth + 1);
    if (state.failed)
      return void 0;
    out.push(value);
    skipWhitespace(state);
    const code = state.text.charCodeAt(state.index);
    if (code === 44) {
      state.index += 1;
      skipWhitespace(state);
      continue;
    }
    if (code === 93) {
      state.index += 1;
      return out;
    }
    return fail(state);
  }
  return void 0;
}
function parseObject(state, depth) {
  state.index += 1;
  const out = {};
  skipWhitespace(state);
  if (state.text.charCodeAt(state.index) === 125) {
    state.index += 1;
    return out;
  }
  while (!state.failed) {
    skipWhitespace(state);
    if (state.text.charCodeAt(state.index) !== 34)
      return fail(state);
    const key = parseString(state);
    if (state.failed || key === void 0)
      return void 0;
    skipWhitespace(state);
    if (state.text.charCodeAt(state.index) !== 58)
      return fail(state);
    state.index += 1;
    const value = parseValue(state, depth + 1);
    if (state.failed)
      return void 0;
    Object.defineProperty(out, key, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    skipWhitespace(state);
    const code = state.text.charCodeAt(state.index);
    if (code === 44) {
      state.index += 1;
      continue;
    }
    if (code === 125) {
      state.index += 1;
      return out;
    }
    return fail(state);
  }
  return void 0;
}
function parseValue(state, depth) {
  if (depth > MAX_DEPTH)
    return fail(state);
  skipWhitespace(state);
  if (state.index >= state.text.length)
    return fail(state);
  const code = state.text.charCodeAt(state.index);
  if (code === 123)
    return parseObject(state, depth);
  if (code === 91)
    return parseArray(state, depth);
  if (code === 34)
    return parseString(state);
  if (code === 45 || isDigit(code))
    return parseNumber(state);
  if (state.text.startsWith("true", state.index)) {
    state.index += 4;
    return true;
  }
  if (state.text.startsWith("false", state.index)) {
    state.index += 5;
    return false;
  }
  if (state.text.startsWith("null", state.index)) {
    state.index += 4;
    return null;
  }
  return fail(state);
}
function parseBoundedJson(text, maxBytes) {
  const bytes = utf8ByteLength(text);
  if (bytes > maxBytes)
    return { ok: false, reason: "too_large", offset: 0 };
  const state = { text, index: 0, failed: false };
  const value = parseValue(state, 0);
  skipWhitespace(state);
  if (state.failed || state.index !== text.length) {
    return { ok: false, reason: "invalid", offset: state.index };
  }
  return { ok: true, value };
}

// packages/shared/dist/graphql-query.js
function isGraphqlDigit(code) {
  return code >= 48 && code <= 57;
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stripGraphqlStringsAndComments(document) {
  let out = "";
  let index = 0;
  const length = document.length;
  while (index < length) {
    const char = document[index];
    if (char === "#") {
      index += 1;
      while (index < length && document[index] !== "\n" && document[index] !== "\r") {
        index += 1;
      }
      out += " ";
      continue;
    }
    if (char === '"') {
      if (document.startsWith('"""', index)) {
        index += 3;
        let closed = false;
        while (index < length) {
          if (document[index] === "\\" && document.startsWith('"""', index + 1)) {
            index += 4;
            continue;
          }
          if (document.startsWith('"""', index)) {
            index += 3;
            closed = true;
            break;
          }
          index += 1;
        }
        if (!closed)
          return void 0;
      } else {
        index += 1;
        let closed = false;
        while (index < length) {
          const current = document[index];
          if (current === "\\") {
            if (index + 1 >= length)
              return void 0;
            index += 2;
            continue;
          }
          if (current === "\n" || current === "\r")
            return void 0;
          if (current === '"') {
            index += 1;
            closed = true;
            break;
          }
          index += 1;
        }
        if (!closed)
          return void 0;
      }
      out += " ";
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}
function dotTokenProblem(code) {
  for (let index = 0; index < code.length; index += 1) {
    if (code[index] !== ".")
      continue;
    if (code.startsWith("...", index)) {
      return "must not use fragment spreads or inline fragments";
    }
    const before = index > 0 ? code.charCodeAt(index - 1) : 0;
    const after = index + 1 < code.length ? code.charCodeAt(index + 1) : 0;
    if (!isGraphqlDigit(before) || !isGraphqlDigit(after)) {
      return "must not contain malformed dot tokens or fragment spreads";
    }
  }
  return void 0;
}
function graphqlDocumentVariableNames(document) {
  const code = stripGraphqlStringsAndComments(document);
  if (code === void 0)
    return [];
  const names = [];
  for (const match of code.matchAll(/\$([A-Za-z_][A-Za-z0-9_]*)/g)) {
    const name = match[1];
    if (name !== void 0)
      names.push(name);
  }
  return names;
}
function readOnlyGraphqlDocumentProblem(document, operationName) {
  const code = stripGraphqlStringsAndComments(document);
  if (code === void 0)
    return "must be a complete GraphQL query document";
  const trimmed = code.trim();
  if (trimmed.length === 0)
    return "must be a complete GraphQL query document";
  if (trimmed.startsWith("["))
    return "must not be a batched query";
  const spreadProblem = dotTokenProblem(code);
  if (spreadProblem !== void 0)
    return spreadProblem;
  const withoutVariables = code.replace(/\$[A-Za-z_][A-Za-z0-9_]*/g, "$var");
  if (!new RegExp(`^query\\s+${escapeRegExp(operationName)}\\b`).test(withoutVariables.trim())) {
    return `must start with the named query "${operationName}"`;
  }
  if (/\b(mutation|subscription|fragment)\b/.test(withoutVariables)) {
    return "must be a single read-only query without mutation, subscription or fragment definitions";
  }
  if (/__(schema|type|typename)\b/.test(withoutVariables)) {
    return "must not request GraphQL introspection fields";
  }
  const queryDefinitions = withoutVariables.match(/\bquery\b/g) ?? [];
  if (queryDefinitions.length !== 1) {
    return "must contain exactly one query operation";
  }
  return void 0;
}

// packages/extensions-sdk/dist/capabilities.js
var CAPABILITY_TO_PROVIDER_METHOD = {
  "discovery.search": "search",
  "discovery.advancedSearch": "advancedSearch",
  "discovery.latest": "browseLatest",
  "discovery.popular": "browsePopular",
  "metadata.details": "getDetails",
  "metadata.chapters": "getChapters",
  "metadata.pages": "getPages",
  "metadata.recommendations": "getRecommendations",
  "metadata.relatedTitles": "getRelatedTitles",
  "metadata.tags": "getTags",
  "auth.login": "login",
  "auth.logout": "logout"
};
var DOWNLOAD_METHOD = "getDownloadInfo";
function getRequiredMethodsForCapabilities(manifest) {
  const required = /* @__PURE__ */ new Set();
  for (const key of Object.keys(manifest.capabilities)) {
    if (manifest.capabilities[key] !== true)
      continue;
    const method = CAPABILITY_TO_PROVIDER_METHOD[key];
    if (method)
      required.add(method);
  }
  if (manifest.capabilities["download.chapters"] === true || manifest.capabilities["download.pages"] === true) {
    required.add(DOWNLOAD_METHOD);
  }
  return [...required];
}
var METHOD_PRIMARY_CAPABILITY = {
  search: "discovery.search",
  advancedSearch: "discovery.advancedSearch",
  browseLatest: "discovery.latest",
  browsePopular: "discovery.popular",
  getDetails: "metadata.details",
  getChapters: "metadata.chapters",
  getPages: "metadata.pages",
  getRecommendations: "metadata.recommendations",
  getRelatedTitles: "metadata.relatedTitles",
  getTags: "metadata.tags",
  login: "auth.login",
  logout: "auth.logout"
};
function assertProviderSupports(manifest, method) {
  if (method === DOWNLOAD_METHOD) {
    return hasProviderCapability(manifest, "download.chapters") || hasProviderCapability(manifest, "download.pages");
  }
  const cap = METHOD_PRIMARY_CAPABILITY[method];
  return cap !== void 0 && hasProviderCapability(manifest, cap);
}

// packages/extensions-sdk/dist/define-provider.js
function defineProvider(provider) {
  return Object.freeze({ ...provider });
}

// packages/extensions-sdk/dist/validate-contract.js
function validateProviderContract(manifest, provider) {
  if (provider.manifest.id !== manifest.id) {
    return err(createAppError({
      code: "extensions.sdk.contract.mismatch",
      message: "Provider manifest id does not match validation manifest.",
      providerId: manifest.id
    }));
  }
  const required = getRequiredMethodsForCapabilities(manifest);
  for (const method of required) {
    const fn = provider[method];
    if (typeof fn !== "function") {
      return err(createAppError({
        code: "extensions.sdk.contract.missing_method",
        message: `Provider is missing required method for declared capabilities: ${method}.`,
        providerId: manifest.id,
        details: { method }
      }));
    }
  }
  return ok(void 0);
}
function providerMethodGuard(manifest, provider, method) {
  if (!assertProviderSupports(manifest, method)) {
    return err(createAppError({
      code: "extensions.sdk.contract.capability_unavailable",
      message: `Manifest does not declare support for ${method}.`,
      providerId: manifest.id,
      details: { method }
    }));
  }
  const fn = provider[method];
  if (typeof fn !== "function") {
    return err(createAppError({
      code: "extensions.sdk.contract.method_unavailable",
      message: `Provider does not implement ${method}.`,
      providerId: manifest.id,
      details: { method }
    }));
  }
  return ok(fn);
}

// packages/extensions-sdk/dist/errors.js
function redactUrlForErrorDetails(url2) {
  try {
    const u = new URL(url2);
    return `${u.origin}${u.pathname}`;
  } catch {
    return "";
  }
}
function urlDetails(context) {
  if (context?.url === void 0)
    return void 0;
  const redacted = redactUrlForErrorDetails(context.url);
  if (redacted === "")
    return void 0;
  return { url: redacted };
}
var DIAGNOSTIC_DETAIL_KEYS = /* @__PURE__ */ new Set([
  "errno",
  "address",
  "retryAfterMs",
  "retryAfterSeconds",
  "status",
  "dnsHostname",
  "gatewayError",
  "source",
  "scope",
  "host",
  "endpoint"
]);
function safeDetails(value) {
  if (typeof value !== "object" || value === null)
    return void 0;
  const out = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!DIAGNOSTIC_DETAIL_KEYS.has(key))
      continue;
    if (typeof entry === "string" || typeof entry === "number" || typeof entry === "boolean" || entry === null) {
      out[key] = entry;
    }
  }
  return Object.keys(out).length > 0 ? out : void 0;
}
function mergeDetails(...parts) {
  const merged = Object.assign({}, ...parts.filter((part) => part !== void 0));
  return Object.keys(merged).length > 0 ? merged : void 0;
}
function normalizeProviderError(error, context) {
  const ud = urlDetails(context);
  if (error && typeof error === "object" && "code" in error && "message" in error) {
    const e = error;
    if (typeof e.code === "string" && typeof e.message === "string") {
      const details = mergeDetails(safeDetails(e.details), ud);
      return createAppError({
        code: e.code,
        message: e.message,
        ...typeof e.providerId === "string" ? { providerId: e.providerId } : {},
        ...typeof e.retryable === "boolean" ? { retryable: e.retryable } : {},
        ...details !== void 0 ? { details } : {}
      });
    }
  }
  if (error instanceof DOMException && error.name === "AbortError") {
    return createAppError({
      code: "extensions.sdk.request.aborted",
      message: "Request was aborted.",
      ...context?.providerId !== void 0 ? { providerId: context.providerId } : {}
    });
  }
  if (error instanceof Error) {
    if (error.message === "timeout" || error.name === "TimeoutError") {
      if (ud !== void 0) {
        return createAppError({
          code: "extensions.sdk.request.timeout",
          message: "Request timed out.",
          ...context?.providerId !== void 0 ? { providerId: context.providerId } : {},
          details: ud
        });
      }
      return createAppError({
        code: "extensions.sdk.request.timeout",
        message: "Request timed out.",
        ...context?.providerId !== void 0 ? { providerId: context.providerId } : {}
      });
    }
    if (ud !== void 0) {
      return createAppError({
        code: "extensions.sdk.unknown",
        message: "An unexpected error occurred.",
        cause: error,
        ...context?.providerId !== void 0 ? { providerId: context.providerId } : {},
        details: ud
      });
    }
    return createAppError({
      code: "extensions.sdk.unknown",
      message: "An unexpected error occurred.",
      cause: error,
      ...context?.providerId !== void 0 ? { providerId: context.providerId } : {}
    });
  }
  if (ud !== void 0) {
    return createAppError({
      code: "extensions.sdk.unknown",
      message: "An unexpected error occurred.",
      ...context?.providerId !== void 0 ? { providerId: context.providerId } : {},
      details: ud
    });
  }
  return createAppError({
    code: "extensions.sdk.unknown",
    message: "An unexpected error occurred.",
    ...context?.providerId !== void 0 ? { providerId: context.providerId } : {}
  });
}

// packages/extensions-sdk/dist/request-gate.js
var DEFAULT_WINDOW_MS = 6e4;
var DEFAULT_RETRY_AFTER_MS = 6e4;
var MAX_AUTO_WAIT_MS = 15 * 6e4;
function blockedError(message, retryAfterMs, aborted = false) {
  return createAppError({
    code: "extensions.sdk.ratelimit.blocked",
    message,
    details: { retryAfterMs, ...aborted ? { aborted } : {} }
  });
}
function headerValue(headers, name) {
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted)
      return value;
  }
  return void 0;
}
function parseRetryAfterMs(headers, nowMs) {
  let valueMs;
  const consider = (candidate) => {
    if (Number.isNaN(candidate))
      return;
    valueMs = valueMs === void 0 ? candidate : Math.max(valueMs, candidate);
  };
  const raw = headers === void 0 ? void 0 : headerValue(headers, "retry-after")?.trim();
  if (raw !== void 0 && raw.length > 0) {
    if (/^\d+$/.test(raw)) {
      consider(Number(raw) * 1e3);
    } else {
      const dateMs = Date.parse(raw);
      if (!Number.isNaN(dateMs))
        consider(dateMs - nowMs);
    }
  }
  const epoch = headers === void 0 ? void 0 : headerValue(headers, "x-ratelimit-retry-after")?.trim();
  if (epoch !== void 0 && epoch.length > 0 && /^\d+$/.test(epoch)) {
    consider(Number(epoch) * 1e3 - nowMs);
  }
  if (valueMs === void 0)
    return DEFAULT_RETRY_AFTER_MS;
  if (!Number.isFinite(valueMs))
    return Number.MAX_SAFE_INTEGER;
  return Math.max(0, Math.round(Math.min(valueMs, Number.MAX_SAFE_INTEGER)));
}
function requestScope(url2) {
  if (!URL.canParse(url2))
    return void 0;
  const parsed = new URL(url2);
  const segment = parsed.pathname.split("/").map((part) => part.toLowerCase()).find((part) => part.length > 0);
  return segment === void 0 ? parsed.hostname : `${parsed.hostname}/${segment}`;
}
function defaultSleep(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (delayMs <= 0) {
      resolve();
      return;
    }
    if (signal?.aborted === true) {
      reject(new Error("aborted"));
      return;
    }
    let settled = false;
    const finish = () => {
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      if (settled)
        return;
      finish();
      reject(new Error("aborted"));
    };
    const timer = setTimeout(() => {
      if (settled)
        return;
      finish();
      resolve();
    }, delayMs);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
function createRequestGate(options) {
  const defaultRpm = options.defaultRequestsPerMinute;
  const now = options.now ?? (() => Date.now());
  const sleep = options.sleep ?? defaultSleep;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const state = { timestamps: [], blockedUntil: void 0, scopedBlocks: /* @__PURE__ */ new Map() };
  function prune(t) {
    while (state.timestamps.length > 0 && t - state.timestamps[0] >= windowMs) {
      state.timestamps.shift();
    }
  }
  function activeHorizon(t, scope) {
    let horizon = state.blockedUntil;
    if (horizon !== void 0 && horizon <= t) {
      state.blockedUntil = void 0;
      horizon = void 0;
    }
    if (scope !== void 0) {
      const scoped = state.scopedBlocks.get(scope);
      if (scoped !== void 0) {
        if (scoped <= t)
          state.scopedBlocks.delete(scope);
        else if (horizon === void 0 || scoped > horizon)
          horizon = scoped;
      }
    }
    return horizon;
  }
  function latestHorizon(t) {
    let horizon = activeHorizon(t, void 0);
    for (const [scope, until] of state.scopedBlocks) {
      if (until <= t)
        state.scopedBlocks.delete(scope);
      else if (horizon === void 0 || until > horizon)
        horizon = until;
    }
    return horizon;
  }
  function assertNotAborted(signal) {
    if (signal?.aborted === true) {
      throw blockedError("Request was aborted while waiting for a rate-limit slot.", 0, true);
    }
  }
  async function wait(delayMs, signal) {
    if (delayMs <= 0)
      return;
    await sleep(delayMs, signal).catch((error) => {
      if (signal?.aborted === true) {
        throw blockedError("Request was aborted while waiting for a rate-limit slot.", 0, true);
      }
      throw error;
    });
    assertNotAborted(signal);
  }
  return {
    async acquire(input = {}) {
      const rpm = input.requestsPerMinute ?? defaultRpm;
      if (!Number.isFinite(rpm) || rpm <= 0) {
        throw blockedError("Rate limit is zero; request rejected.", 0);
      }
      const maxWaitMs = Math.max(0, Math.min(input.maxWaitMs ?? MAX_AUTO_WAIT_MS, MAX_AUTO_WAIT_MS));
      for (; ; ) {
        assertNotAborted(input.signal);
        const t = now();
        const blockedUntil = activeHorizon(t, input.scope);
        if (blockedUntil !== void 0) {
          const remaining = blockedUntil - t;
          if (remaining > maxWaitMs) {
            const waitText = blockedUntil <= 864e13 ? `until ${new Date(blockedUntil).toISOString()}` : "for a long time";
            throw blockedError(`The provider asked to wait ${waitText}; requests are paused.`, remaining);
          }
          await wait(remaining, input.signal);
          continue;
        }
        prune(t);
        const maxPerSecond = input.maxPerSecond;
        if (maxPerSecond !== void 0 && maxPerSecond > 0) {
          const recent = state.timestamps.filter((timestamp) => t - timestamp < 1e3);
          if (recent.length >= maxPerSecond) {
            const waitMs2 = Math.max(1, 1e3 - (t - recent[0]));
            if (waitMs2 > maxWaitMs) {
              throw blockedError(`The provider allows ${maxPerSecond} requests per second; try again in ${Math.ceil(waitMs2 / 1e3)}s.`, waitMs2);
            }
            await wait(waitMs2, input.signal);
            continue;
          }
        }
        if (state.timestamps.length < rpm) {
          state.timestamps.push(t);
          return;
        }
        const waitMs = Math.max(1, windowMs - (t - state.timestamps[0]));
        if (waitMs > maxWaitMs) {
          throw blockedError(`The provider is at its request limit; try again in ${Math.ceil(waitMs / 1e3)}s.`, waitMs);
        }
        await wait(waitMs, input.signal);
      }
    },
    noteResponse(status, headers, scope) {
      if (status !== 429)
        return void 0;
      const t = now();
      const retryAfterMs = parseRetryAfterMs(headers, t);
      const until = t + retryAfterMs;
      if (scope === void 0) {
        state.blockedUntil = state.blockedUntil === void 0 ? until : Math.max(state.blockedUntil, until);
      } else {
        const existing = state.scopedBlocks.get(scope);
        if (existing === void 0 || until > existing)
          state.scopedBlocks.set(scope, until);
      }
      return retryAfterMs;
    },
    blockedUntilMs() {
      return latestHorizon(now());
    },
    remainingWaitMs() {
      const blockedUntil = latestHorizon(now());
      if (blockedUntil === void 0)
        return 0;
      return Math.max(0, blockedUntil - now());
    }
  };
}

// packages/extensions-sdk/dist/request-client.js
function headersToRecord(headers) {
  const out = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}
function reportAnswerAge(headers, report) {
  const raw = headers["age"]?.trim();
  if (raw === void 0)
    return;
  report?.(/^\d+$/.test(raw) ? Number(raw) * 1e3 : Number.POSITIVE_INFINITY);
}
function acquireError(error, url2) {
  if (error !== null && typeof error === "object" && "code" in error && "message" in error) {
    const code = error.code;
    const message = error.message;
    if (typeof code === "string" && typeof message === "string") {
      return error;
    }
  }
  return normalizeProviderError(error, { url: url2 });
}
function withRemainingWait(error, gate) {
  if (error.code !== "extensions.sdk.ratelimit.blocked")
    return error;
  const remainingMs = gate.remainingWaitMs();
  if (remainingMs <= 0)
    return error;
  const reported = error.details?.retryAfterMs;
  const retryAfterMs = typeof reported === "number" ? Math.max(reported, remainingMs) : remainingMs;
  return {
    ...error,
    details: { ...error.details ?? {}, retryAfterMs }
  };
}
function createProviderRequestClient(options) {
  const { fetchImpl, defaultTimeoutMs = 3e4, defaultHeaders, gate } = options;
  async function request(input) {
    const timeoutMs = input.timeoutMs ?? defaultTimeoutMs;
    const controller = new AbortController();
    const caller = input.signal;
    const abortFromCaller = () => {
      controller.abort(caller?.reason);
    };
    if (caller) {
      if (caller.aborted) {
        abortFromCaller();
      } else {
        caller.addEventListener("abort", abortFromCaller, { once: true });
      }
    }
    let timeoutId;
    const clearRequestTimeout = () => {
      if (timeoutId !== void 0) {
        clearTimeout(timeoutId);
        timeoutId = void 0;
      }
    };
    const scope = requestScope(input.url);
    const mergedHeaders = { ...defaultHeaders ?? {} };
    if (input.headers) {
      for (const [k, v] of Object.entries(input.headers)) {
        mergedHeaders[k] = v;
      }
    }
    try {
      if (gate !== void 0) {
        const gateFailure = await gate.acquire({
          ...input.requestsPerMinute !== void 0 ? { requestsPerMinute: input.requestsPerMinute } : {},
          ...input.maxGateWaitMs !== void 0 ? { maxWaitMs: input.maxGateWaitMs } : {},
          ...input.maxRequestsPerSecond !== void 0 ? { maxPerSecond: input.maxRequestsPerSecond } : {},
          ...scope !== void 0 ? { scope } : {},
          signal: controller.signal
        }).then(() => void 0, (e) => acquireError(e, input.url));
        if (gateFailure !== void 0) {
          return err(withRemainingWait(gateFailure, gate));
        }
      }
      if (timeoutMs > 0) {
        timeoutId = setTimeout(() => {
          controller.abort(new Error("timeout"));
        }, timeoutMs);
      }
      const init = {
        method: input.method ?? "GET",
        headers: mergedHeaders,
        signal: controller.signal,
        ...input.body !== void 0 ? { body: input.body } : {},
        ...input.operation !== void 0 ? { operation: input.operation } : {},
        ...input.stepIndex !== void 0 ? { stepIndex: input.stepIndex } : {}
      };
      const response = await fetchImpl(input.url, init);
      const recordedHeaders = headersToRecord(response.headers);
      const retryAfterMs = gate?.noteResponse(response.status, recordedHeaders, scope);
      const bodyText = await response.text();
      clearRequestTimeout();
      if (!response.ok) {
        return err(createAppError({
          code: "extensions.sdk.request.http_error",
          message: `HTTP ${response.status}.`,
          details: {
            status: response.status,
            ...response.status === 429 ? { retryAfterMs: retryAfterMs ?? 0 } : {}
          }
        }));
      }
      reportAnswerAge(recordedHeaders, input.onAnswerAge);
      return ok({
        status: response.status,
        headers: recordedHeaders,
        bodyText
      });
    } catch (e) {
      return err(normalizeProviderError(e, { url: input.url }));
    } finally {
      clearRequestTimeout();
      caller?.removeEventListener("abort", abortFromCaller);
    }
  }
  return { request };
}

// ../../../../../../Documents/projects/personal/mangaverse/node_modules/.pnpm/node-html-parser@9.0.16/node_modules/node-html-parser/dist/index.mjs
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod), cb = null), mod.exports);
var __exportAll = (all, no_symbols) => {
  let target = {};
  for (var name in all) __defProp(target, name, {
    get: all[name],
    enumerable: true
  });
  if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
  return target;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
    key = keys[i];
    if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
      get: ((k) => from[k]).bind(null, key),
      enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
    });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
  value: mod,
  enumerable: true
}) : target, mod));
var decodeMap = /* @__PURE__ */ new Map([
  [0, 65533],
  [128, 8364],
  [130, 8218],
  [131, 402],
  [132, 8222],
  [133, 8230],
  [134, 8224],
  [135, 8225],
  [136, 710],
  [137, 8240],
  [138, 352],
  [139, 8249],
  [140, 338],
  [142, 381],
  [145, 8216],
  [146, 8217],
  [147, 8220],
  [148, 8221],
  [149, 8226],
  [150, 8211],
  [151, 8212],
  [152, 732],
  [153, 8482],
  [154, 353],
  [155, 8250],
  [156, 339],
  [158, 382],
  [159, 376]
]);
function replaceCodePoint(codePoint) {
  var _decodeMap$get;
  if (codePoint >= 55296 && codePoint <= 57343 || codePoint > 1114111) return 65533;
  return (_decodeMap$get = decodeMap.get(codePoint)) !== null && _decodeMap$get !== void 0 ? _decodeMap$get : codePoint;
}
function decodeBase64(input) {
  const binary = atob(input);
  const evenLength = binary.length & -2;
  const out = new Uint16Array(evenLength / 2);
  for (let index = 0, outIndex = 0; index < evenLength; index += 2) {
    const lo = binary.charCodeAt(index);
    const hi = binary.charCodeAt(index + 1);
    out[outIndex++] = lo | hi << 8;
  }
  return out;
}
var htmlDecodeTree = /* @__PURE__ */ decodeBase64("QR08ALkAAgH6AYsDNQR2BO0EPgXZBQEGLAbdBxMISQrvCmQLfQurDKQNLw4fD4YPpA+6D/IPAAAAAAAAAAAAAAAAKhBMEY8TmxUWF2EYLBkxGuAa3RsJHDscWR8YIC8jSCSIJcMl6ie3Ku8rEC0CLjoupS7kLgAIRU1hYmNmZ2xtbm9wcnN0dVQAWgBeAGUAaQBzAHcAfgCBAIQAhwCSAJoAoACsALMAbABpAGcAO4DGAMZAUAA7gCYAJkBjAHUAdABlADuAwQDBQHIiZXZlAAJhAAFpeW0AcgByAGMAO4DCAMJAEGRyAADgNdgE3XIAYQB2AGUAO4DAAMBA8CFoYZFj4SFjcgBhZAAAoFMqAAFncIsAjgBvAG4ABGFmAADgNdg43fAlbHlGdW5jdGlvbgCgYSBpAG4AZwA7gMUAxUAAAWNzpACoAHIAAOA12Jzc6SFnbgCgVCJpAGwAZABlADuAwwDDQG0AbAA7gMQAxEAABGFjZWZvcnN1xQDYANoA7QDxAPYA+QD8AAABY3LJAM8AayNzbGFzaAAAoBYidgHTANUAAKDnKmUAZAAAoAYjeQARZIABY3J0AOAA5QDrAGEidXNlAACgNSLuI291bGxpcwCgLCFhAJJjcgAA4DXYBd1wAGYAAOA12Dnd5SF2ZdhiYwDyAOoAbSJwZXEAAKBOIgAHSE9hY2RlZmhpbG9yc3UXARoBHwE6AVIBVQFiAWQBZgGCAakB6QHtAfIBYwB5ACdkUABZADuAqQCpQIABY3B5ACUBKAE1AfUhdGUGYWmg0iJ0KGFsRGlmZmVyZW50aWFsRAAAoEUhbCJleXMAAKAtIQACYWVpb0EBRAFKAU0B8iFvbgxhZABpAGwAO4DHAMdAcgBjAAhhbiJpbnQAAKAwIm8AdAAKYQABZG5ZAV0BaSJsbGEAuGB0I2VyRG90ALdg8gA5AWkAp2NyImNsZQAAAkRNUFRwAXQBeQF9AW8AdAAAoJkiaSJudXMAAKCWIuwhdXMAoJUiaSJtZXMAAKCXIm8AAAFjc4cBlAFrKndpc2VDb250b3VySW50ZWdyYWwAAKAyImUjQ3VybHkAAAFEUZwBpAFvJXVibGVRdW90ZQAAoB0gdSJvdGUAAKAZIAACbG5wdbABtgHNAdgBbwBuAGWgNyIAoHQqgAFnaXQAvAHBAcUB8iJ1ZW50AKBhIm4AdAAAoC8i7yV1ckludGVncmFsAKAuIgABZnLRAdMBAKACIe8iZHVjdACgECJuLnRlckNsb2Nrd2lzZUNvbnRvdXJJbnRlZ3JhbAAAoDMi7yFzcwCgLypjAHIAAOA12J7ccABDoNMiYQBwAACgTSKABURKU1phY2VmaW9zAAsCEgIVAhgCGwIsAjQCOQI9AnMCfwNvoEUh9CJyYWhkAKARKWMAeQACZGMAeQAFZGMAeQAPZIABZ3JzACECJQIoAuchZXIAoCEgcgAAoKEhaAB2AACg5CoAAWF5MAIzAvIhb24OYRRkbAB0oAciYQCUY3IAAOA12AfdAAFhZkECawIAAWNtRQJnAvIjaXRpY2FsAAJBREdUUAJUAl8CYwJjInV0ZQC0YG8AdAFZAloC2WJiJGxlQWN1dGUA3WJyImF2ZQBgYGkibGRlANxi7yFuZACgxCJmJWVyZW50aWFsRAAAoEYhcAR9AgAAAAAAAIECjgIAABoDZgAA4DXYO91EoagAhQKJAm8AdAAAoNwgcSJ1YWwAAKBQIuIhbGUAA0NETFJVVpkCqAK1Au8C/wIRA28AbgB0AG8AdQByAEkAbgB0AGUAZwByAGEA7ADEAW8AdAKvAgAAAACwAqhgbiNBcnJvdwAAoNMhAAFlb7kC0AJmAHQAgAFBUlQAwQLGAs0CciJyb3cAAKDQIekkZ2h0QXJyb3cAoNQhZQDlACsCbgBnAAABTFLWAugC5SFmdAABQVLcAuECciJyb3cAAKD4J+kkZ2h0QXJyb3cAoPon6SRnaHRBcnJvdwCg+SdpImdodAAAAUFU9gL7AnIicm93AACg0iFlAGUAAKCoInAAQQIGAwAAAAALA3Iicm93AACg0SFvJHduQXJyb3cAAKDVIWUlcnRpY2FsQmFyAACgJSJuAAADQUJMUlRhJAM2AzoDWgNxA3oDciJyb3cAAKGTIUJVLAMwA2EAcgAAoBMpcCNBcnJvdwAAoPUhciJldmUAEWPlIWZ00gJDAwAASwMAAFIDaSVnaHRWZWN0b3IAAKBQKWUkZVZlY3RvcgAAoF4p5SJjdG9yQqC9IWEAcgAAoFYpaSJnaHQA1AFiAwAAaQNlJGVWZWN0b3IAAKBfKeUiY3RvckKgwSFhAHIAAKBXKWUAZQBBoKQiciJyb3cAAKCnIXIAcgBvAPcAtAIAAWN0gwOHA3IAAOA12J/c8iFvaxBhAAhOVGFjZGZnbG1vcHFzdHV4owOlA6kDsAO/A8IDxgPNA9ID8gP9AwEEFAQeBCAEJQRHAEphSAA7gNAA0EBjAHUAdABlADuAyQDJQIABYWl5ALYDuQO+A/Ihb24aYXIAYwA7gMoAykAtZG8AdAAWYXIAAOA12AjdcgBhAHYAZQA7gMgAyEDlIm1lbnQAoAgiAAFhcNYD2QNjAHIAEmF0AHkAUwLhAwAAAADpA20lYWxsU3F1YXJlAACg+yVlJ3J5U21hbGxTcXVhcmUAAKCrJQABZ3D2A/kDbwBuABhhZgAA4DXYPN3zImlsb26VY3UAAAFhaQYEDgRsAFSgdSppImxkZQAAoEIi7CNpYnJpdW0AoMwhAAFjaRgEGwRyAACgMCFtAACgcyphAJdjbQBsADuAywDLQAABaXApBC0E8yF0cwCgAyLvJG5lbnRpYWxFAKBHIYACY2Zpb3MAPQQ/BEMEXQRyBHkAJGRyAADgNdgJ3WwibGVkAFMCTAQAAAAAVARtJWFsbFNxdWFyZQAAoPwlZSdyeVNtYWxsU3F1YXJlAACgqiVwA2UEAABpBAAAAABtBGYAAOA12D3dwSFsbACgACLyI2llcnRyZgCgMSFjAPIAcQQABkpUYWJjZGZnb3JzdIgEiwSOBJMElwSkBKcEqwStBLIE5QTqBGMAeQADZDuAPgA+QO0hbWFkoJMD3GNyImV2ZQAeYYABZWl5AJ0EoASjBOQhaWwiYXIAYwAcYRNkbwB0ACBhcgAA4DXYCt0AoNkicABmAADgNdg+3eUiYXRlcgADRUZHTFNUvwTIBM8E1QTZBOAEcSJ1YWwATKBlIuUhc3MAoNsidSRsbEVxdWFsAACgZyJyI2VhdGVyAACgoirlIXNzAKB3IuwkYW50RXF1YWwAoH4qaSJsZGUAAKBzImMAcgAA4DXYotwAoGsiAARBYWNmaW9zdfkE/QQFBQgFCwUTBSIFKwVSIkRjeQAqZAABY3QBBQQFZQBrAMdiXmDpIXJjJGFyAACgDCFsJWJlcnRTcGFjZQAAoAsh8AEYBQAAGwVmAACgDSHpJXpvbnRhbExpbmUAoAAlAAFjdCYFKAXyABIF8iFvayZhbQBwAEQBMQU5BW8AdwBuAEgAdQBtAPAAAAFxInVhbAAAoE8iAAdFSk9hY2RmZ21ub3N0dVMFVgVZBVwFYwVtBXAFcwV6BZAFtgXFBckFzQVjAHkAFWTsIWlnMmFjAHkAAWRjAHUAdABlADuAzQDNQAABaXlnBWwFcgBjADuAzgDOQBhkbwB0ADBhcgAAoBEhcgBhAHYAZQA7gMwAzEAAoREhYXB/BYsFAAFjZ4MFhQVyACphaSNuYXJ5SQAAoEghbABpAGUA8wD6AvQBlQUAAKUFZaAsIgABZ3KaBZ4F8iFhbACgKyLzI2VjdGlvbgCgwiJpI3NpYmxlAAABQ1SsBbEFbyJtbWEAAKBjIGkibWVzAACgYiCAAWdwdAC8Bb8FwwVvAG4ALmFmAADgNdhA3WEAmWNjAHIAAKAQIWkibGRlAChh6wHSBQAA1QVjAHkABmRsADuAzwDPQIACY2Zvc3UA4QXpBe0F8gX9BQABaXnlBegFcgBjADRhGWRyAADgNdgN3XAAZgAA4DXYQd3jAfcFAAD7BXIAAOA12KXc8iFjeQhk6yFjeQRkgANISmFjZm9zAAwGDwYSBhUGHQYhBiYGYwB5ACVkYwB5AAxk8CFwYZpjAAFleRkGHAbkIWlsNmEaZHIAAOA12A7dcABmAADgNdhC3WMAcgAA4DXYptyABUpUYWNlZmxtb3N0AD0GQAZDBl4GawZkB2gHcAd0B80H2gdjAHkACWQ7gDwAPECAAmNtbnByAEwGTwZSBlUGWwb1IXRlOWHiIWRhm2NnAACg6ifsI2FjZXRyZgCgEiFyAACgniGAAWFleQBkBmcGagbyIW9uPWHkIWlsO2EbZAABZnNvBjQHdAAABUFDREZSVFVWYXKABp4GpAbGBssG3AYDByEHwQIqBwABbnKEBowGZyVsZUJyYWNrZXQAAKDoJ/Ihb3cAoZAhQlKTBpcGYQByAACg5CHpJGdodEFycm93AKDGIWUjaWxpbmcAAKAII28A9QGqBgAAsgZiJWxlQnJhY2tldAAAoOYnbgDUAbcGAAC+BmUkZVZlY3RvcgAAoGEp5SJjdG9yQqDDIWEAcgAAoFkpbCJvb3IAAKAKI2kiZ2h0AAABQVbSBtcGciJyb3cAAKCUIeUiY3RvcgCgTikAAWVy4AbwBmUAAKGjIkFW5gbrBnIicm93AACgpCHlImN0b3IAoFopaSNhbmdsZQBCorIi+wYAAAAA/wZhAHIAAKDPKXEidWFsAACgtCJwAIABRFRWAAoHEQcYB+8kd25WZWN0b3IAoFEpZSRlVmVjdG9yAACgYCnlImN0b3JCoL8hYQByAACgWCnlImN0b3JCoLwhYQByAACgUilpAGcAaAB0AGEAcgByAG8A9wDMAnMAAANFRkdMU1Q/B0cHTgdUB1gHXwfxJXVhbEdyZWF0ZXIAoNoidSRsbEVxdWFsAACgZiJyI2VhdGVyAACgdiLlIXNzAKChKuwkYW50RXF1YWwAoH0qaSJsZGUAAKByInIAAOA12A/dZaDYIuYjdGFycm93AKDaIWkiZG90AD9hgAFucHcAege1B7kHZwAAAkxSbHKCB5QHmwerB+UhZnQAAUFSiAeNB3Iicm93AACg9SfpJGdodEFycm93AKD3J+kkZ2h0QXJyb3cAoPYn5SFmdAABYXLcAqEHaQBnAGgAdABhAHIAcgBvAPcA5wJpAGcAaAB0AGEAcgByAG8A9wDuAmYAAOA12EPdZQByAAABTFK/B8YHZSRmdEFycm93AACgmSHpJGdodEFycm93AKCYIYABY2h0ANMH1QfXB/IAWgYAoLAh8iFva0FhAKBqIgAEYWNlZmlvc3XpB+wH7gf/BwMICQgOCBEIcAAAoAUpeQAcZAABZGzyB/kHaSR1bVNwYWNlAACgXyBsI2ludHJmAACgMyFyAADgNdgQ3e4jdXNQbHVzAKATInAAZgAA4DXYRN1jAPIA/gecY4AESmFjZWZvc3R1ACEIJAgoCDUIgQiFCDsKQApHCmMAeQAKZGMidXRlAENhgAFhZXkALggxCDQI8iFvbkdh5CFpbEVhHWSAAWdzdwA7CGEIfQjhInRpdmWAAU1UVgBECEwIWQhlJWRpdW1TcGFjZQAAoAsgaABpAAABY25SCFMIawBTAHAAYQBjAOUASwhlAHIAeQBUAGgAaQDuAFQI9CFlZAABR0xnCHUIcgBlAGEAdABlAHIARwByAGUAYQB0AGUA8gDrBGUAcwBzAEwAZQBzAPMA2wdMImluZQAKYHIAAOA12BHdAAJCbnB0jAiRCJkInAhyImVhawAAoGAgwiZyZWFraW5nU3BhY2WgYGYAAKAVIUOq7CqzCMIIzQgAAOcIGwkAAAAAAAAtCQAAbwkAAIcJAACdCcAJGQoAADQKAAFvdbYIvAjuI2dydWVudACgYiJwIkNhcAAAoG0ibyh1YmxlVmVydGljYWxCYXIAAKAmIoABbHF4ANII1wjhCOUibWVudACgCSL1IWFsVKBgImkibGRlAADgQiI4A2kic3RzAACgBCJyI2VhdGVyAACjbyJFRkdMU1T1CPoIAgkJCQ0JFQlxInVhbAAAoHEidSRsbEVxdWFsAADgZyI4A3IjZWF0ZXIAAOBrIjgD5SFzcwCgeSLsJGFudEVxdWFsAOB+KjgDaSJsZGUAAKB1IvUhbXBEASAJJwnvI3duSHVtcADgTiI4A3EidWFsAADgTyI4A2UAAAFmczEJRgn0JFRyaWFuZ2xlQqLqIj0JAAAAAEIJYQByAADgzyk4A3EidWFsAACg7CJzAICibiJFR0xTVABRCVYJXAlhCWkJcSJ1YWwAAKBwInIjZWF0ZXIAAKB4IuUhc3MA4GoiOAPsJGFudEVxdWFsAOB9KjgDaSJsZGUAAKB0IuUic3RlZAABR0x1CX8J8iZlYXRlckdyZWF0ZXIA4KIqOAPlI3NzTGVzcwDgoSo4A/IjZWNlZGVzAKGAIkVTjwmVCXEidWFsAADgryo4A+wkYW50RXF1YWwAoOAiAAFlaaAJqQl2JmVyc2VFbGVtZW50AACgDCLnJWh0VHJpYW5nbGVCousitgkAAAAAuwlhAHIAAODQKTgDcSJ1YWwAAKDtIgABcXXDCeAJdSNhcmVTdQAAAWJwywnVCfMhZXRF4I8iOANxInVhbAAAoOIi5SJyc2V0ReCQIjgDcSJ1YWwAAKDjIoABYmNwAOYJ8AkNCvMhZXRF4IIi0iBxInVhbAAAoIgi4yJlZWRzgKGBIkVTVAD6CQAKBwpxInVhbAAA4LAqOAPsJGFudEVxdWFsAKDhImkibGRlAADgfyI4A+UicnNldEXggyLSIHEidWFsAACgiSJpImxkZQCAoUEiRUZUACIKJwouCnEidWFsAACgRCJ1JGxsRXF1YWwAAKBHImkibGRlAACgSSJlJXJ0aWNhbEJhcgAAoCQiYwByAADgNdip3GkAbABkAGUAO4DRANFAnWMAB0VhY2RmZ21vcHJzdHV2XgphCmgKcgp2CnoKgQqRCpYKqwqtCrsKyArNCuwhaWdSYWMAdQB0AGUAO4DTANNAAAFpeWwKcQpyAGMAO4DUANRAHmRiImxhYwBQYXIAAOA12BLdcgBhAHYAZQA7gNIA0kCAAWFlaQCHCooKjQpjAHIATGFnAGEAqWNjInJvbgCfY3AAZgAA4DXYRt3lI25DdXJseQABRFGeCqYKbyV1YmxlUXVvdGUAAKAcIHUib3RlAACgGCAAoFQqAAFjbLEKtQpyAADgNdiq3GEAcwBoADuA2ADYQGkAbAHACsUKZABlADuA1QDVQGUAcwAAoDcqbQBsADuA1gDWQGUAcgAAAUJQ0wrmCgABYXLXCtoKcgAAoD4gYQBjAAABZWvgCuIKAKDeI2UAdAAAoLQjYSVyZW50aGVzaXMAAKDcI4AEYWNmaGlsb3JzAP0KAwsFCwkLCwsMCxELIwtaC3IjdGlhbEQAAKACInkAH2RyAADgNdgT3WkApmOgY/Ujc01pbnVzsWAAAWlwFQsgC24AYwBhAHIAZQBwAGwAYQBuAOUACgVmAACgGSGAobsqZWlvACoLRQtJC+MiZWRlc4CheiJFU1QANAs5C0ALcSJ1YWwAAKCvKuwkYW50RXF1YWwAoHwiaSJsZGUAAKB+Im0AZQAAoDMgAAFkcE0LUQv1IWN0AKAPIm8jcnRpb24AYaA3ImwAAKAdIgABY2leC2ILcgAA4DXYq9yoYwACVWZvc2oLbwtzC3cLTwBUADuAIgAiQHIAAOA12BTdcABmAACgGiFjAHIAAOA12KzcAAZCRWFjZWZoaW9yc3WPC5MLlwupC7YL2AvbC90LhQyTDJoMowzhIXJyAKAQKUcAO4CuAK5AgAFjbnIAnQugC6ML9SF0ZVRhZwAAoOsncgB0oKAhbAAAoBYpgAFhZXkArwuyC7UL8iFvblhh5CFpbFZhIGR2oBwhZSJyc2UAAAFFVb8LzwsAAWxxwwvIC+UibWVudACgCyL1JGlsaWJyaXVtAKDLIXAmRXF1aWxpYnJpdW0AAKBvKXIAAKAcIW8AoWPnIWh0AARBQ0RGVFVWYewLCgwQDDIMNwxeDHwM9gIAAW5y8Av4C2clbGVCcmFja2V0AACg6SfyIW93AKGSIUJM/wsDDGEAcgAAoOUhZSRmdEFycm93AACgxCFlI2lsaW5nAACgCSNvAPUBFgwAAB4MYiVsZUJyYWNrZXQAAKDnJ24A1AEjDAAAKgxlJGVWZWN0b3IAAKBdKeUiY3RvckKgwiFhAHIAAKBVKWwib29yAACgCyMAAWVyOwxLDGUAAKGiIkFWQQxGDHIicm93AACgpiHlImN0b3IAoFspaSNhbmdsZQBCorMiVgwAAAAAWgxhAHIAAKDQKXEidWFsAACgtSJwAIABRFRWAGUMbAxzDO8kd25WZWN0b3IAoE8pZSRlVmVjdG9yAACgXCnlImN0b3JCoL4hYQByAACgVCnlImN0b3JCoMAhYQByAACgUykAAXB1iQyMDGYAAKAdIe4kZEltcGxpZXMAoHAp6SRnaHRhcnJvdwCg2yEAAWNongyhDHIAAKAbIQCgsSHsJGVEZWxheWVkAKD0KYAGSE9hY2ZoaW1vcXN0dQC/DMgMzAzQDOIM5gwKDQ0NFA0ZDU8NVA1YDQABQ2PDDMYMyCFjeSlkeQAoZEYiVGN5ACxkYyJ1dGUAWmEAorwqYWVpedgM2wzeDOEM8iFvbmBh5CFpbF5hcgBjAFxhIWRyAADgNdgW3e8hcnQAAkRMUlXvDPYM/QwEDW8kd25BcnJvdwAAoJMhZSRmdEFycm93AACgkCHpJGdodEFycm93AKCSIXAjQXJyb3cAAKCRIechbWGjY+EkbGxDaXJjbGUAoBgicABmAADgNdhK3XICHw0AAAAAIg10AACgGiLhIXJlgKGhJUlTVQAqDTINSg3uJXRlcnNlY3Rpb24AoJMidQAAAWJwNw1ADfMhZXRFoI8icSJ1YWwAAKCRIuUicnNldEWgkCJxInVhbAAAoJIibiJpb24AAKCUImMAcgAA4DXYrtxhAHIAAKDGIgACYmNtcF8Nag2ODZANc6DQImUAdABFoNAicSJ1YWwAAKCGIgABY2huDYkNZSJlZHMAgKF7IkVTVAB4DX0NhA1xInVhbAAAoLAq7CRhbnRFcXVhbACgfSJpImxkZQAAoH8iVABoAGEA9ADHCwCgESIAodEiZXOVDZ8NciJzZXQARaCDInEidWFsAACghyJlAHQAAKDRIoAFSFJTYWNmaGlvcnMAtQ27Db8NyA3ODdsN3w3+DRgOHQ4jDk8AUgBOADuA3gDeQMEhREUAoCIhAAFIY8MNxg1jAHkAC2R5ACZkAAFidcwNzQ0JYKRjgAFhZXkA1A3XDdoN8iFvbmRh5CFpbGJhImRyAADgNdgX3QABZWnjDe4N8gHoDQAA7Q3lImZvcmUAoDQiYQCYYwABY27yDfkNayNTcGFjZQAA4F8gCiDTInBhY2UAoAkg7CFkZYChPCJFRlQABw4MDhMOcSJ1YWwAAKBDInUkbGxFcXVhbAAAoEUiaSJsZGUAAKBIInAAZgAA4DXYS93pI3BsZURvdACg2yAAAWN0Jw4rDnIAAOA12K/c8iFva2Zh4QpFDlYOYA5qDgAAbg5yDgAAAAAAAAAAAAB5DnwOqA6zDgAADg8RDxYPGg8AAWNySA5ODnUAdABlADuA2gDaQHIAb6CfIeMhaXIAoEkpcgDjAVsOAABdDnkADmR2AGUAbGEAAWl5Yw5oDnIAYwA7gNsA20AjZGIibGFjAHBhcgAA4DXYGN1yAGEAdgBlADuA2QDZQOEhY3JqYQABZGl/Dp8OZQByAAABQlCFDpcOAAFhcokOiw5yAF9gYQBjAAABZWuRDpMOAKDfI2UAdAAAoLUjYSVyZW50aGVzaXMAAKDdI28AbgBQoMMi7CF1cwCgjiIAAWdwqw6uDm8AbgByYWYAAOA12EzdAARBREVUYWRwc78O0g7ZDuEOBQPqDvMOBw9yInJvdwDCoZEhyA4AAMwOYQByAACgEilvJHduQXJyb3cAAKDFIW8kd25BcnJvdwAAoJUhcSV1aWxpYnJpdW0AAKBuKWUAZQBBoKUiciJyb3cAAKClIW8AdwBuAGEAcgByAG8A9wAQA2UAcgAAAUxS+Q4AD2UkZnRBcnJvdwAAoJYh6SRnaHRBcnJvdwCglyFpAGyg0gNvAG4ApWPpIW5nbmFjAHIAAOA12LDcaSJsZGUAaGFtAGwAO4DcANxAgAREYmNkZWZvc3YALQ8xDzUPNw89D3IPdg97D4AP4SFzaACgqyJhAHIAAKDrKnkAEmThIXNobKCpIgCg5ioAAWVyQQ9DDwCgwSKAAWJ0eQBJD00Paw9hAHIAAKAWIGmgFiDjIWFsAAJCTFNUWA9cD18PZg9hAHIAAKAjIukhbmV8YGUkcGFyYXRvcgAAoFgnaSJsZGUAAKBAItQkaGluU3BhY2UAoAogcgAA4DXYGd1wAGYAAOA12E3dYwByAADgNdix3GQiYXNoAACgqiKAAmNlZm9zAI4PkQ+VD5kPng/pIXJjdGHkIWdlAKDAInIAAOA12BrdcABmAADgNdhO3WMAcgAA4DXYstwAAmZpb3OqD64Prw+0D3IAAOA12BvdnmNwAGYAAOA12E/dYwByAADgNdiz3IAEQUlVYWNmb3N1AMgPyw/OD9EP2A/gD+QP6Q/uD2MAeQAvZGMAeQAHZGMAeQAuZGMAdQB0AGUAO4DdAN1AAAFpedwP3w9yAGMAdmErZHIAAOA12BzdcABmAADgNdhQ3WMAcgAA4DXYtNxtAGwAeGEABEhhY2RlZm9z/g8BEAUQDRAQEB0QIBAkEGMAeQAWZGMidXRlAHlhAAFheQkQDBDyIW9ufWEXZG8AdAB7YfIBFRAAABwQbwBXAGkAZAB0AOgAVAhhAJZjcgAAoCghcABmAACgJCFjAHIAAOA12LXc4QtCEEkQTRAAAGcQbRByEAAAAAAAAAAAeRCKEJcQ8hD9EAAAGxEhETIROREAAD4RYwB1AHQAZQA7gOEA4UByImV2ZQADYYCiPiJFZGl1eQBWEFkQWxBgEGUQAOA+IjMDAKA/InIAYwA7gOIA4kB0AGUAO4C0ALRAMGRsAGkAZwA7gOYA5kByoGEgAOA12B7dcgBhAHYAZQA7gOAA4EAAAWVwfBCGEAABZnCAEIQQ8yF5bQCgNSHoAIMQaABhALFjAAFhcI0QWwAAAWNskRCTEHIAAWFnAACgPypkApwQAAAAALEQAKInImFkc3ajEKcQqRCuEG4AZAAAoFUqAKBcKmwib3BlAACgWCoAoFoqAKMgImVsbXJzersQvRDAEN0Q5RDtEACgpCllAACgICJzAGQAYaAhImEEzhDQENIQ1BDWENgQ2hDcEACgqCkAoKkpAKCqKQCgqykAoKwpAKCtKQCgrikAoK8pdAB2oB8iYgBkoL4iAKCdKQABcHTpEOwQaAAAoCIixWDhIXJyAKB8IwABZ3D1EPgQbwBuAAVhZgAA4DXYUt0Ao0giRWFlaW9wBxEJEQ0RDxESERQRAKBwKuMhaXIAoG8qAKBKImQAAKBLInMAJ2DyIW94ZaBIIvEADhFpAG4AZwA7gOUA5UCAAWN0eQAmESoRKxFyAADgNdi23CpgbQBwAGWgSCLxAPgBaQBsAGQAZQA7gOMA40BtAGwAO4DkAORAAAFjaUERRxFvAG4AaQBuAPQA6AFuAHQAAKARKgAITmFiY2RlZmlrbG5vcHJzdWQRaBGXEZ8RpxGrEdIR1hErEjASexKKEn0RThNbE3oTbwB0AACg7SoAAWNybBGJEWsAAAJjZXBzdBF4EX0RghHvIW5nAKBMInAjc2lsb24A9mNyImltZQAAoDUgaQBtAGWgPSJxAACgzSJ2AY0RkRFlAGUAAKC9ImUAZABnoAUjZQAAoAUjcgBrAHSgtSPiIXJrAKC2IwABb3mjEaYRbgDnAHcRMWTxIXVvAKAeIIACY21wcnQAtBG5Eb4RwRHFEeEhdXPloDUi5ABwInR5dgAAoLApcwDpAH0RbgBvAPUA6gCAAWFodwDLEcwRzhGyYwCgNiHlIWVuAKBsInIAAOA12B/dZwCAA2Nvc3R1dncA4xHyEQUSEhIhEiYSKRKAAWFpdQDpEesR7xHwAKMFcgBjAACg7yVwAACgwyKAAWRwdAD4EfwRABJvAHQAAKAAKuwhdXMAoAEqaSJtZXMAAKACKnECCxIAAAAADxLjIXVwAKAGKmEAcgAAoAUm8iNpYW5nbGUAAWR1GhIeEu8hd24AoL0lcAAAoLMlcCJsdXMAAKAEKmUA5QBCD+UAkg9hInJvdwAAoA0pgAFha28ANhJoEncSAAFjbjoSZRJrAIABbHN0AEESRxJNEm8jemVuZ2UAAKDrKXEAdQBhAHIA5QBcBPIjaWFuZ2xlgKG0JWRscgBYElwSYBLvIXduAKC+JeUhZnQAoMIlaSJnaHQAAKC4JWsAAKAjJLEBbRIAAHUSsgFxEgAAcxIAoJIlAKCRJTQAAKCTJWMAawAAoIglAAFlb38ShxJx4D0A5SD1IWl2AOBhIuUgdAAAoBAjAAJwdHd4kRKVEpsSnxJmAADgNdhT3XSgpSJvAG0AAKClIvQhaWUAoMgiAAZESFVWYmRobXB0dXayEsES0RLgEvcS+xIKExoTHxMjEygTNxMAAkxSbHK5ErsSvRK/EgCgVyUAoFQlAKBWJQCgUyUAolAlRFVkdckSyxLNEs8SAKBmJQCgaSUAoGQlAKBnJQACTFJsctgS2hLcEt4SAKBdJQCgWiUAoFwlAKBZJQCjUSVITFJobHLrEu0S7xLxEvMS9RIAoGwlAKBjJQCgYCUAoGslAKBiJQCgXyVvAHgAAKDJKQACTFJscgITBBMGEwgTAKBVJQCgUiUAoBAlAKAMJQCiACVEVWR1EhMUExYTGBMAoGUlAKBoJQCgLCUAoDQlaSJudXMAAKCfIuwhdXMAoJ4iaSJtZXMAAKCgIgACTFJsci8TMRMzEzUTAKBbJQCgWCUAoBglAKAUJQCjAiVITFJobHJCE0QTRhNIE0oTTBMAoGolAKBhJQCgXiUAoDwlAKAkJQCgHCUAAWV2UhNVE3YA5QD5AGIAYQByADuApgCmQAACY2Vpb2ITZhNqE24TcgAA4DXYt9xtAGkAAKBPIG0A5aA9IogRbAAAoVwAYmh0E3YTAKDFKfMhdWIAoMgnbAF+E4QTbABloCIgdAAAoCIgcAAAoU4iRWWJE4sTAKCuKvGgTyI8BeEMqRMAAN8TABQDFB8UAAAjFDQUAAAAAIUUAAAAAI0UAAAAANcU4xT3FPsUAACIFQAAlhWAAWNwcgCuE7ET1RP1IXRlB2GAoikiYWJjZHMAuxO/E8QTzhPSE24AZAAAoEQqciJjdXAAAKBJKgABYXXIE8sTcAAAoEsqcAAAoEcqbwB0AACgQCoA4CkiAP4AAWVv2RPcE3QAAKBBIO4ABAUAAmFlaXXlE+8T9RP4E/AB6hMAAO0TcwAAoE0qbwBuAA1hZABpAGwAO4DnAOdAcgBjAAlhcABzAHOgTCptAACgUCpvAHQAC2GAAWRtbgAIFA0UEhRpAGwAO4C4ALhAcCJ0eXYAAKCyKXQAAIGiADtlGBQZFKJAcgBkAG8A9ABiAXIAAOA12CDdgAFjZWkAKBQqFDIUeQBHZGMAawBtoBMn4SFyawCgEyfHY3IAAKPLJUVjZWZtcz8UQRRHFHcUfBSAFACgwykAocYCZWxGFEkUcQAAoFciZQBhAlAUAAAAAGAUciJyb3cAAAFsclYUWhTlIWZ0AKC6IWkiZ2h0AACguyGAAlJTYWNkAGgUaRRrFG8UcxSuYACgyCRzAHQAAKCbIukhcmMAoJoi4SFzaACgnSJuImludAAAoBAqaQBkAACg7yrjIWlyAKDCKfUhYnN1oGMmaQB0AACgYybsApMUmhS2FAAAwxRvAG4AZaA6APGgVCKrAG0CnxQAAAAAoxRhAHSgLABAYAChASJmbKcUqRTuABMNZQAAAW14rhSyFOUhbnQAoAEiZQDzANIB5wG6FAAAwBRkoEUibwB0AACgbSpuAPQAzAGAAWZyeQDIFMsUzhQA4DXYVN1vAOQA1wEAgakAO3MeAdMUcgAAoBchAAFhb9oU3hRyAHIAAKC1IXMAcwAAoBcnAAFjdeYU6hRyAADgNdi43AABYnDuFPIUZaDPKgCg0SploNAqAKDSKuQhb3QAoO8igANkZWxwcnZ3AAYVEBUbFSEVRBVlFYQV4SFycgABbHIMFQ4VAKA4KQCgNSlwAhYVAAAAABkVcgAAoN4iYwAAoN8i4SFycnCgtiEAoD0pgKIqImJjZG9zACsVMBU6FT4VQRVyImNhcAAAoEgqAAFhdTQVNxVwAACgRipwAACgSipvAHQAAKCNInIAAKBFKgDgKiIA/gACYWxydksVURVuFXMVcgByAG2gtyEAoDwpeQCAAWV2dwBYFWUVaRVxAHACXxUAAAAAYxVyAGUA4wAXFXUA4wAZFWUAZQAAoM4iZSJkZ2UAAKDPImUAbgA7gKQApEBlI2Fycm93AAABbHJ7FX8V5SFmdACgtiFpImdodAAAoLchZQDkAG0VAAFjaYsVkRVvAG4AaQBuAPQAkwFuAHQAAKAxImwiY3R5AACgLSOACUFIYWJjZGVmaGlqbG9yc3R1d3oAuBW7Fb8V1RXgFegV+RUKFhUWHxZUFlcWZRbFFtsW7xb7FgUXChdyAPIAtAJhAHIAAKBlKQACZ2xyc8YVyhXOFdAV5yFlcgCgICDlIXRoAKA4IfIA9QxoAHagECAAoKMiawHZFd4VYSJyb3cAAKAPKWEA4wBfAgABYXnkFecV8iFvbg9hNGQAoUYhYW/tFfQVAAFnciEC8RVyAACgyiF0InNlcQAAoHcqgAFnbG0A/xUCFgUWO4CwALBAdABhALRjcCJ0eXYAAKCxKQABaXIOFhIW8yFodACgfykA4DXYId1hAHIAAAFschsWHRYAoMMhAKDCIYACYWVnc3YAKBauAjYWOhY+Fm0AAKHEIm9zLhY0Fm4AZABzoMQi9SFpdACgZiZhIm1tYQDdY2kAbgAAoPIiAKH3AGlvQxZRFmQAZQAAgfcAO29KFksW90BuI3RpbWVzAACgxyJuAPgAUBZjAHkAUmRjAG8CXhYAAAAAYhZyAG4AAKAeI28AcAAAoA0jgAJscHR1dwBuFnEWdRaSFp4W7CFhciRgZgAA4DXYVd0AotkCZW1wc30WhBaJFo0WcQBkoFAibwB0AACgUSJpIm51cwAAoDgi7CF1cwCgFCLxInVhcmUAoKEiYgBsAGUAYgBhAHIAdwBlAGQAZwDlANcAbgCAAWFkaAClFqoWtBZyAHIAbwD3APUMbwB3AG4AYQByAHIAbwB3APMA8xVhI3Jwb29uAAABbHK8FsAWZQBmAPQAHBZpAGcAaAD0AB4WYgHJFs8WawBhAHIAbwD3AJILbwLUFgAAAADYFnIAbgAAoB8jbwBwAACgDCOAAWNvdADhFukW7BYAAXJ55RboFgDgNdi53FVkbAAAoPYp8iFvaxFhAAFkcvMW9xZvAHQAAKDxImkA5qC/JVsSAAFhaP8WAhdyAPIANQNhAPIA1wvhIm5nbGUAoKYpAAFjaQ4XEBd5AF9k5yJyYXJyAKD/JwAJRGFjZGVmZ2xtbm9wcXJzdHV4MRc4F0YXWxcyBF4XaRd5F40XrBe0F78X2RcVGCEYLRg1GEAYAAFEbzUXgRZvAPQA+BUAAWNzPBdCF3UAdABlADuA6QDpQPQhZXIAoG4qAAJhaW95TRdQF1YXWhfyIW9uG2FyAGOgViI7gOoA6kDsIW9uAKBVIk1kbwB0ABdhAAFEcmIXZhdvAHQAAKBSIgDgNdgi3XKhmipuF3QXYQB2AGUAO4DoAOhAZKCWKm8AdAAAoJgqgKGZKmlscwCAF4UXhxfuInRlcnMAoOcjAKATIWSglSpvAHQAAKCXKoABYXBzAJMXlheiF2MAcgATYXQAeQBzogUinxcAAAAAoRdlAHQAAKAFInAAMaADIDMBqRerFwCgBCAAoAUgAAFnc7AXsRdLYXAAAKACIAABZ3C4F7sXbwBuABlhZgAA4DXYVt2AAWFscwDFF8sXzxdyAHOg1SJsAACg4yl1AHMAAKBxKmkAAKG1A2x21RfYF28AbgC1Y/VjAAJjc3V24BfoF/0XEBgAAWlv5BdWF3IAYwAAoFYiaQLuFwAAAADwF+0ADQThIW50AAFnbPUX+Rd0AHIAAKCWKuUhc3MAoJUqgAFhZWkAAxgGGAoYbABzAD1gcwB0AACgXyJ2AESgYSJEAACgeCrwImFyc2wAoOUpAAFEYRkYHRhvAHQAAKBTInIAcgAAoHEpgAFjZGkAJxgqGO0XcgAAoC8hbwD0AIwCAAFhaDEYMhi3YzuA8ADwQAABbXI5GD0YbAA7gOsA60BvAACgrCCAAWNpcABGGEgYSxhsACFgcwD0ACwEAAFlb08YVxhjAHQAYQB0AGkAbwDuABoEbgBlAG4AdABpAGEAbADlADME4Ql1GAAAgRgAAIMYiBgAAAAAoRilGAAAqhgAALsYvhjRGAAA1xgnGWwAbABpAG4AZwBkAG8AdABzAGUA8QBlF3kARGRtImFsZQAAoEAmgAFpbHIAjRiRGJ0Y7CFpZwCgA/tpApcYAAAAAJoYZwAAoAD7aQBnAACgBPsA4DXYI93sIWlnAKAB++whaWcA4GYAagCAAWFsdACvGLIYthh0AACgbSZpAGcAAKAC+24AcwAAoLElbwBmAJJh8AHCGAAAxhhmAADgNdhX3QABYWvJGMwYbADsAGsEdqDUIgCg2SphI3J0aW50AACgDSoAAWFv2hgiGQABY3PeGB8ZsQPnGP0YBRkSGRUZAAAdGbID7xjyGPQY9xj5GAAA+xg7gL0AvUAAoFMhO4C8ALxAAKBVIQCgWSEAoFshswEBGQAAAxkAoFQhAKBWIbQCCxkOGQAAAAAQGTuAvgC+QACgVyEAoFwhNQAAoFghtgEZGQAAGxkAoFohAKBdITgAAKBeIWwAAKBEIHcAbgAAoCIjYwByAADgNdi73IAIRWFiY2RlZmdpamxub3JzdHYARhlKGVoZXhlmGWkZkhmWGZkZnRmgGa0ZxhnLGc8Z4BkjGmygZyIAoIwqgAFjbXAAUBlTGVgZ9SF0ZfVhbQBhAOSgswM6FgCghipyImV2ZQAfYQABaXliGWUZcgBjAB1hM2RvAHQAIWGAoWUibHFzAMYEcBl6GfGhZSLOBAAAdhlsAGEAbgD0AN8EgKF+KmNkbACBGYQZjBljAACgqSpvAHQAb6CAKmyggioAoIQqZeDbIgD+cwAAoJQqcgAA4DXYJN3noGsirATtIWVsAKA3IWMAeQBTZIChdyJFYWoApxmpGasZAKCSKgCgpSoAoKQqAAJFYWVztBm2Gb0ZwhkAoGkicABwoIoq8iFveACgiipxoIgq8aCIKrUZaQBtAACg5yJwAGYAAOA12FjdYQB2AOUAYwIAAWNp0xnWGXIAAKAKIW0AAKFzImVs3BneGQCgjioAoJAqAIM+ADtjZGxxco0E6xn0GfgZ/BkBGgABY2nvGfEZAKCnKnIAAKB6Km8AdAAAoNci0CFhcgCglSl1ImVzdAAAoHwqgAJhZGVscwAKGvQZFhrVBCAa8AEPGgAAFBpwAHIAbwD4AFkZcgAAoHgpcQAAAWxxxAQbGmwAZQBzAPMASRlpAO0A5AQAAWVuJxouGnIjdG5lcXEAAOBpIgD+xQAsGgAFQWFiY2Vma29zeUAaQxpmGmoabRqDGocalhrCGtMacgDyAMwCAAJpbG1yShpOGlAaVBpyAHMA8ABxD2YAvWBpAGwA9AASBQABZHJYGlsaYwB5AEpkAKGUIWN3YBpkGmkAcgAAoEgpAKCtIWEAcgAAoA8h6SFyYyVhgAFhbHIAcxp7Gn8a8iF0c3WgZSZpAHQAAKBlJuwhaXAAoCYg4yFvbgCguSJyAADgNdgl3XMAAAFld4wakRphInJvdwAAoCUpYSJyb3cAAKAmKYACYW1vcHIAnxqjGqcauhq+GnIAcgAAoP8h9CFodACgOyJrAAABbHKsGrMaZSRmdGFycm93AACgqSHpJGdodGFycm93AKCqIWYAAOA12Fnd4iFhcgCgFSCAAWNsdADIGswa0BpyAADgNdi93GEAcwDoAGka8iFvaydhAAFicNca2xr1IWxsAKBDIOghZW4AoBAg4Qr2GgAA/RoAAAgbExsaGwAAIRs7GwAAAAA+G2IbmRuVG6sbAACyG80b0htjAHUAdABlADuA7QDtQAChYyBpeQEbBhtyAGMAO4DuAO5AOGQAAWN4CxsNG3kANWRjAGwAO4ChAKFAAAFmcssCFhsA4DXYJt1yAGEAdgBlADuA7ADsQIChSCFpbm8AJxsyGzYbAAFpbisbLxtuAHQAAKAMKnQAAKAtIuYhaW4AoNwpdABhAACgKSHsIWlnM2GAAWFvcABDG1sbXhuAAWNndABJG0sbWRtyACthgAFlbHAAcQVRG1UbaQBuAOUAyAVhAHIA9AByBWgAMWFmAACgtyJlAGQAtWEAoggiY2ZvdGkbbRt1G3kb4SFyZQCgBSFpAG4AdKAeImkAZQAAoN0pZABvAPQAWxsAoisiY2VscIEbhRuPG5QbYQBsAACguiIAAWdyiRuNG2UAcgDzACMQ4wCCG2EicmhrAACgFyryIW9kAKA8KgACY2dwdJ8boRukG6gbeQBRZG8AbgAvYWYAAOA12FrdYQC5Y3UAZQBzAHQAO4C/AL9AAAFjabUbuRtyAADgNdi+3G4AAKIIIkVkc3bCG8QbyBvQAwCg+SJvAHQAAKD1Inag9CIAoPMiaaBiIOwhZGUpYesB1hsAANkbYwB5AFZkbAA7gO8A70AAA2NmbW9zdeYb7hvyG/Ub+hsFHAABaXnqG+0bcgBjADVhOWRyAADgNdgn3eEhdGg3YnAAZgAA4DXYW93jAf8bAAADHHIAAOA12L/c8iFjeVhk6yFjeVRkAARhY2ZnaGpvcxUcGhwiHCYcKhwtHDAcNRzwIXBhdqC6A/BjAAFleR4cIRzkIWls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ZmdobG1vcHJzdHV3CiwNLBEsHSwnLDEsQCxLLFIsYix6LIQsjyzLLOgs7Sz/LAotcgDyAAkDYQByAACgYykAAWNyFSwbLHUAdABlADuA+gD6QPIACQ1yAOMBIywAACUseQBeZHYAZQBtYQABaXkrLDAscgBjADuA+wD7QENkgAFhYmgANyw6LD0scgDyANEO7CFhY3FhYQDyAOAOAAFpckQsSCzzIWh0AKB+KQDgNdgy3XIAYQB2AGUAO4D5APlAYQFWLF8scgAAAWxyWixcLACgvyEAoL4hbABrAACggCUAAWN0Zix2LG8CbCwAAAAAcyxyAG4AZaAcI3IAAKAcI28AcAAAoA8jcgBpAACg+CUAAWFsfiyBLGMAcgBrYTuAqACoQAABZ3CILIssbwBuAHNhZgAA4DXYZt0AA2FkaGxzdZksniynLLgsuyzFLHIAcgBvAPcACQ1vAHcAbgBhAHIAcgBvAPcA2A5hI3Jwb29uAAABbHKvLLMsZQBmAPQAWyxpAGcAaAD0AF0sdQDzAKYOaQAAocUDaGzBLMIs0mNvAG4AxWPwI2Fycm93cwCgyCGAAWNpdADRLOEs5CxvAtcsAAAAAN4scgBuAGWgHSNyAACgHSNvAHAAAKAOI24AZwBvYXIAaQAAoPklYwByAADgNdjK3IABZGlyAPMs9yz6LG8AdAAAoPAi7CFkZWlhaQBmoLUlAKC0JQABYW0DLQYtcgDyAMosbAA7gPwA/EDhIm5nbGUAoKcpgAdBQkRhY2RlZmxub3Byc3oAJy0qLTAtNC2bLZ0toS2/LcMtxy3TLdgt3C3gLfwtcgDyABADYQByAHag6CoAoOkqYQBzAOgA/gIAAW5yOC08LechcnQAoJwpgANla25wcnN0AJkpSC1NLVQtXi1iLYItYQBwAHAA4QAaHG8AdABoAGkAbgDnAKEXgAFoaXIAoSmzJFotbwBwAPQAdCVooJUh7wD4JgABaXVmLWotZwBtAOEAuygAAWJwbi14LXMjZXRuZXEAceCKIgD+AODLKgD+cyNldG5lcQBx4IsiAP4A4MwqAP4AAWhyhi2KLWUAdADhABIraSNhbmdsZQAAAWxyki2WLeUhZnQAoLIiaSJnaHQAAKCzInkAMmThIXNoAKCiIoABZWxyAKcttC24LWKiKCKuLQAAAACyLWEAcgAAoLsicQAAoFoi7CFpcACg7iIAAWJ0vC1eD2EA8gBfD3IAAOA12DPddAByAOkAlS1zAHUAAAFicM0t0C0A4IIi0iAA4IMi0iBwAGYAAOA12GfdcgBvAPAAWQt0AHIA6QCaLQABY3XkLegtcgAA4DXYy9wAAWJw7C30LW4AAAFFZXUt8S0A4IoiAP5uAAABRWV/LfktAOCLIgD+6SJnemFnAKCaKYADY2Vmb3BycwANLhAuJS4pLiMuLi40LukhcmN1YQABZGkULiEuAAFiZxguHC5hAHIAAKBfKmUAcaAnIgCgWSLlIXJwAKAYIXIAAOA12DTdcABmAADgNdho3WWgQCJhAHQA6ABqD2MAcgAA4DXYzNzjCuQRUC4AAFQuAABYLmIuAAAAAGMubS5wLnQuAAAAAIguki4AAJouJxIqEnQAcgDpAB0ScgAA4DXYNd0AAUFhWy5eLnIA8gDnAnIA8gCTB75jAAFBYWYuaS5yAPIA4AJyAPIAjAdhAPAAeh5pAHMAAKD7IoABZHB0APgReS6DLgABZmx9LoAuAOA12GnddQDzAP8RaQBtAOUABBIAAUFhiy6OLnIA8gDuAnIA8gCaBwABY3GVLgoScgAA4DXYzdwAAXB0nS6hLmwAdQDzACUScgDpACASAARhY2VmaW9zdbEuvC7ELsguzC7PLtQu2S5jAAABdXm2LrsudABlADuA/QD9QE9kAAFpecAuwy5yAGMAd2FLZG4AO4ClAKVAcgAA4DXYNt1jAHkAV2RwAGYAAOA12GrdYwByAADgNdjO3AABY23dLt8ueQBOZGwAO4D/AP9AAAVhY2RlZmhpb3N38y73Lv8uAi8MLxAvEy8YLx0vIi9jInV0ZQB6YQABYXn7Lv4u8iFvbn5hN2RvAHQAfGEAAWV0Bi8KL3QAcgDmAB8QYQC2Y3IAAOA12DfdYwB5ADZk5yJyYXJyAKDdIXAAZgAA4DXYa91jAHIAAOA12M/cAAFqbiYvKC8AoA0gagAAoAwg");
var BinTrieFlags;
(function(BinTrieFlags2) {
  BinTrieFlags2[BinTrieFlags2["VALUE_LENGTH"] = 49152] = "VALUE_LENGTH";
  BinTrieFlags2[BinTrieFlags2["FLAG13"] = 8192] = "FLAG13";
  BinTrieFlags2[BinTrieFlags2["BRANCH_LENGTH"] = 8064] = "BRANCH_LENGTH";
  BinTrieFlags2[BinTrieFlags2["JUMP_TABLE"] = 127] = "JUMP_TABLE";
})(BinTrieFlags || (BinTrieFlags = {}));
function _typeof(o) {
  "@babel/helpers - typeof";
  return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof(o);
}
function toPrimitive(t, r) {
  if ("object" != _typeof(t) || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != _typeof(i)) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
function toPropertyKey(t) {
  var i = toPrimitive(t, "string");
  return "symbol" == _typeof(i) ? i : i + "";
}
function _defineProperty(e, r, t) {
  return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
    value: t,
    enumerable: true,
    configurable: true,
    writable: true
  }) : e[r] = t, e;
}
var CharCodes;
(function(CharCodes2) {
  CharCodes2[CharCodes2["NUM"] = 35] = "NUM";
  CharCodes2[CharCodes2["SEMI"] = 59] = "SEMI";
  CharCodes2[CharCodes2["EQUALS"] = 61] = "EQUALS";
  CharCodes2[CharCodes2["ZERO"] = 48] = "ZERO";
  CharCodes2[CharCodes2["NINE"] = 57] = "NINE";
  CharCodes2[CharCodes2["LOWER_A"] = 97] = "LOWER_A";
  CharCodes2[CharCodes2["LOWER_F"] = 102] = "LOWER_F";
  CharCodes2[CharCodes2["LOWER_X"] = 120] = "LOWER_X";
  CharCodes2[CharCodes2["LOWER_Z"] = 122] = "LOWER_Z";
  CharCodes2[CharCodes2["UPPER_A"] = 65] = "UPPER_A";
  CharCodes2[CharCodes2["UPPER_F"] = 70] = "UPPER_F";
  CharCodes2[CharCodes2["UPPER_Z"] = 90] = "UPPER_Z";
})(CharCodes || (CharCodes = {}));
var TO_LOWER_BIT = 32;
function isNumber(code) {
  return code >= CharCodes.ZERO && code <= CharCodes.NINE;
}
function isHexadecimalCharacter(code) {
  return code >= CharCodes.UPPER_A && code <= CharCodes.UPPER_F || code >= CharCodes.LOWER_A && code <= CharCodes.LOWER_F;
}
function isAsciiAlphaNumeric(code) {
  return code >= CharCodes.UPPER_A && code <= CharCodes.UPPER_Z || code >= CharCodes.LOWER_A && code <= CharCodes.LOWER_Z || isNumber(code);
}
function isEntityInAttributeInvalidEnd(code) {
  return code === CharCodes.EQUALS || isAsciiAlphaNumeric(code);
}
var EntityDecoderState;
(function(EntityDecoderState2) {
  EntityDecoderState2[EntityDecoderState2["EntityStart"] = 0] = "EntityStart";
  EntityDecoderState2[EntityDecoderState2["NumericStart"] = 1] = "NumericStart";
  EntityDecoderState2[EntityDecoderState2["NumericDecimal"] = 2] = "NumericDecimal";
  EntityDecoderState2[EntityDecoderState2["NumericHex"] = 3] = "NumericHex";
  EntityDecoderState2[EntityDecoderState2["NamedEntity"] = 4] = "NamedEntity";
})(EntityDecoderState || (EntityDecoderState = {}));
var DecodingMode;
(function(DecodingMode2) {
  DecodingMode2[DecodingMode2["Legacy"] = 0] = "Legacy";
  DecodingMode2[DecodingMode2["Strict"] = 1] = "Strict";
  DecodingMode2[DecodingMode2["Attribute"] = 2] = "Attribute";
})(DecodingMode || (DecodingMode = {}));
var EntityDecoder = class {
  constructor(decodeTree, emitCodePoint, errors) {
    _defineProperty(this, "decodeTree", void 0);
    _defineProperty(this, "emitCodePoint", void 0);
    _defineProperty(this, "errors", void 0);
    _defineProperty(
      this,
      /** The current state of the decoder. */
      "state",
      EntityDecoderState.EntityStart
    );
    _defineProperty(
      this,
      /** Characters that were consumed while parsing an entity. */
      "consumed",
      1
    );
    _defineProperty(
      this,
      /**
      * The result of the entity.
      *
      * Either the result index of a numeric entity, or the codepoint of a
      * numeric entity.
      */
      "result",
      0
    );
    _defineProperty(
      this,
      /** The current index in the decode tree. */
      "treeIndex",
      0
    );
    _defineProperty(
      this,
      /** The number of characters that were consumed in excess. */
      "excess",
      1
    );
    _defineProperty(
      this,
      /** The mode in which the decoder is operating. */
      "decodeMode",
      DecodingMode.Strict
    );
    _defineProperty(
      this,
      /** The number of characters that have been consumed in the current run. */
      "runConsumed",
      0
    );
    this.decodeTree = decodeTree;
    this.emitCodePoint = emitCodePoint;
    this.errors = errors;
  }
  /**
  * Resets the instance to make it reusable.
  * @param decodeMode Entity decoding mode to use.
  */
  startEntity(decodeMode) {
    this.decodeMode = decodeMode;
    this.state = EntityDecoderState.EntityStart;
    this.result = 0;
    this.treeIndex = 0;
    this.excess = 1;
    this.consumed = 1;
    this.runConsumed = 0;
  }
  /**
  * Write an entity to the decoder. This can be called multiple times with partial entities.
  * If the entity is incomplete, the decoder will return -1.
  *
  * Mirrors the implementation of `getDecoder`, but with the ability to stop decoding if the
  * entity is incomplete, and resume when the next string is written.
  * @param input The string containing the entity (or a continuation of the entity).
  * @param offset The offset at which the entity begins. Should be 0 if this is not the first call.
  * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
  */
  write(input, offset) {
    switch (this.state) {
      case EntityDecoderState.EntityStart:
        if (input.charCodeAt(offset) === CharCodes.NUM) {
          this.state = EntityDecoderState.NumericStart;
          this.consumed += 1;
          return this.stateNumericStart(input, offset + 1);
        }
        this.state = EntityDecoderState.NamedEntity;
        return this.stateNamedEntity(input, offset);
      case EntityDecoderState.NumericStart:
        return this.stateNumericStart(input, offset);
      case EntityDecoderState.NumericDecimal:
        return this.stateNumericDecimal(input, offset);
      case EntityDecoderState.NumericHex:
        return this.stateNumericHex(input, offset);
      case EntityDecoderState.NamedEntity:
        return this.stateNamedEntity(input, offset);
    }
  }
  /**
  * Switches between the numeric decimal and hexadecimal states.
  *
  * Equivalent to the `Numeric character reference state` in the HTML spec.
  * @param input The string containing the entity (or a continuation of the entity).
  * @param offset The current offset.
  * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
  */
  stateNumericStart(input, offset) {
    if (offset >= input.length) return -1;
    if ((input.charCodeAt(offset) | TO_LOWER_BIT) === CharCodes.LOWER_X) {
      this.state = EntityDecoderState.NumericHex;
      this.consumed += 1;
      return this.stateNumericHex(input, offset + 1);
    }
    this.state = EntityDecoderState.NumericDecimal;
    return this.stateNumericDecimal(input, offset);
  }
  /**
  * Parses a hexadecimal numeric entity.
  *
  * Equivalent to the `Hexademical character reference state` in the HTML spec.
  * @param input The string containing the entity (or a continuation of the entity).
  * @param offset The current offset.
  * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
  */
  stateNumericHex(input, offset) {
    while (offset < input.length) {
      const char = input.charCodeAt(offset);
      if (isNumber(char) || isHexadecimalCharacter(char)) {
        const digit = char <= CharCodes.NINE ? char - CharCodes.ZERO : (char | TO_LOWER_BIT) - CharCodes.LOWER_A + 10;
        this.result = this.result * 16 + digit;
        this.consumed++;
        offset++;
      } else return this.emitNumericEntity(char, 3);
    }
    return -1;
  }
  /**
  * Parses a decimal numeric entity.
  *
  * Equivalent to the `Decimal character reference state` in the HTML spec.
  * @param input The string containing the entity (or a continuation of the entity).
  * @param offset The current offset.
  * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
  */
  stateNumericDecimal(input, offset) {
    while (offset < input.length) {
      const char = input.charCodeAt(offset);
      if (isNumber(char)) {
        this.result = this.result * 10 + (char - CharCodes.ZERO);
        this.consumed++;
        offset++;
      } else return this.emitNumericEntity(char, 2);
    }
    return -1;
  }
  /**
  * Validate and emit a numeric entity.
  *
  * Implements the logic from the `Hexademical character reference start
  * state` and `Numeric character reference end state` in the HTML spec.
  * @param lastCp The last code point of the entity. Used to see if the
  *               entity was terminated with a semicolon.
  * @param expectedLength The minimum number of characters that should be
  *                       consumed. Used to validate that at least one digit
  *                       was consumed.
  * @returns The number of characters that were consumed.
  */
  emitNumericEntity(lastCp, expectedLength) {
    if (this.consumed <= expectedLength) {
      var _this$errors;
      (_this$errors = this.errors) === null || _this$errors === void 0 || _this$errors.absenceOfDigitsInNumericCharacterReference(this.consumed);
      return 0;
    }
    if (lastCp === CharCodes.SEMI) this.consumed += 1;
    else if (this.decodeMode === DecodingMode.Strict) return 0;
    this.emitCodePoint(replaceCodePoint(this.result), this.consumed);
    if (this.errors) {
      if (lastCp !== CharCodes.SEMI) this.errors.missingSemicolonAfterCharacterReference();
      this.errors.validateNumericCharacterReference(this.result);
    }
    return this.consumed;
  }
  /**
  * Parses a named entity.
  *
  * Equivalent to the `Named character reference state` in the HTML spec.
  * @param input The string containing the entity (or a continuation of the entity).
  * @param offset The current offset.
  * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
  */
  stateNamedEntity(input, offset) {
    const { decodeTree } = this;
    let current = decodeTree[this.treeIndex];
    let valueLength = (current & BinTrieFlags.VALUE_LENGTH) >> 14;
    while (offset < input.length) {
      if (valueLength === 0 && (current & BinTrieFlags.FLAG13) !== 0) {
        const runLength = (current & BinTrieFlags.BRANCH_LENGTH) >> 7;
        if (this.runConsumed === 0) {
          const firstChar = current & BinTrieFlags.JUMP_TABLE;
          if (input.charCodeAt(offset) !== firstChar) return this.result === 0 ? 0 : this.emitNotTerminatedNamedEntity();
          offset++;
          this.excess++;
          this.runConsumed++;
        }
        while (this.runConsumed < runLength) {
          if (offset >= input.length) return -1;
          const charIndexInPacked = this.runConsumed - 1;
          const packedWord = decodeTree[this.treeIndex + 1 + (charIndexInPacked >> 1)];
          const expectedChar = charIndexInPacked % 2 === 0 ? packedWord & 255 : packedWord >> 8 & 255;
          if (input.charCodeAt(offset) !== expectedChar) {
            this.runConsumed = 0;
            return this.result === 0 ? 0 : this.emitNotTerminatedNamedEntity();
          }
          offset++;
          this.excess++;
          this.runConsumed++;
        }
        this.runConsumed = 0;
        this.treeIndex += 1 + (runLength >> 1);
        current = decodeTree[this.treeIndex];
        valueLength = (current & BinTrieFlags.VALUE_LENGTH) >> 14;
      }
      if (offset >= input.length) break;
      const char = input.charCodeAt(offset);
      if (char === CharCodes.SEMI && valueLength !== 0 && (current & BinTrieFlags.FLAG13) !== 0) return this.emitNamedEntityData(this.treeIndex, valueLength, this.consumed + this.excess);
      this.treeIndex = determineBranch(decodeTree, current, this.treeIndex + Math.max(1, valueLength), char);
      if (this.treeIndex < 0) return this.result === 0 || this.decodeMode === DecodingMode.Attribute && (valueLength === 0 || isEntityInAttributeInvalidEnd(char)) ? 0 : this.emitNotTerminatedNamedEntity();
      current = decodeTree[this.treeIndex];
      valueLength = (current & BinTrieFlags.VALUE_LENGTH) >> 14;
      if (valueLength !== 0) {
        if (char === CharCodes.SEMI) return this.emitNamedEntityData(this.treeIndex, valueLength, this.consumed + this.excess);
        if (this.decodeMode !== DecodingMode.Strict && (current & BinTrieFlags.FLAG13) === 0) {
          this.result = this.treeIndex;
          this.consumed += this.excess;
          this.excess = 0;
        }
      }
      offset++;
      this.excess++;
    }
    return -1;
  }
  /**
  * Emit a named entity that was not terminated with a semicolon.
  * @returns The number of characters consumed.
  */
  emitNotTerminatedNamedEntity() {
    var _this$errors2;
    const { result, decodeTree } = this;
    const valueLength = (decodeTree[result] & BinTrieFlags.VALUE_LENGTH) >> 14;
    this.emitNamedEntityData(result, valueLength, this.consumed);
    (_this$errors2 = this.errors) === null || _this$errors2 === void 0 || _this$errors2.missingSemicolonAfterCharacterReference();
    return this.consumed;
  }
  /**
  * Emit a named entity.
  * @param result The index of the entity in the decode tree.
  * @param valueLength The number of bytes in the entity.
  * @param consumed The number of characters consumed.
  * @returns The number of characters consumed.
  */
  emitNamedEntityData(result, valueLength, consumed) {
    const { decodeTree } = this;
    this.emitCodePoint(valueLength === 1 ? decodeTree[result] & ~(BinTrieFlags.VALUE_LENGTH | BinTrieFlags.FLAG13) : decodeTree[result + 1], consumed);
    if (valueLength === 3) this.emitCodePoint(decodeTree[result + 2], consumed);
    return consumed;
  }
  /**
  * Signal to the parser that the end of the input was reached.
  *
  * Remaining data will be emitted and relevant errors will be produced.
  * @returns The number of characters consumed.
  */
  end() {
    switch (this.state) {
      case EntityDecoderState.NamedEntity:
        return this.result !== 0 && (this.decodeMode !== DecodingMode.Attribute || this.result === this.treeIndex) ? this.emitNotTerminatedNamedEntity() : 0;
      case EntityDecoderState.NumericDecimal:
        return this.emitNumericEntity(0, 2);
      case EntityDecoderState.NumericHex:
        return this.emitNumericEntity(0, 3);
      case EntityDecoderState.NumericStart:
        var _this$errors3;
        (_this$errors3 = this.errors) === null || _this$errors3 === void 0 || _this$errors3.absenceOfDigitsInNumericCharacterReference(this.consumed);
        return 0;
      case EntityDecoderState.EntityStart:
        return 0;
    }
  }
};
function getDecoder(decodeTree) {
  let returnValue = "";
  const decoder = new EntityDecoder(decodeTree, (data) => returnValue += String.fromCodePoint(data));
  return function decodeWithTrie(input, decodeMode) {
    let lastIndex = 0;
    let offset = 0;
    while ((offset = input.indexOf("&", offset)) >= 0) {
      returnValue += input.slice(lastIndex, offset);
      decoder.startEntity(decodeMode);
      const length = decoder.write(input, offset + 1);
      if (length < 0) {
        lastIndex = offset + decoder.end();
        break;
      }
      lastIndex = offset + length;
      offset = length === 0 ? lastIndex + 1 : lastIndex;
    }
    const result = returnValue + input.slice(lastIndex);
    returnValue = "";
    return result;
  };
}
function determineBranch(decodeTree, current, nodeIndex, char) {
  const branchCount = (current & BinTrieFlags.BRANCH_LENGTH) >> 7;
  const jumpOffset = current & BinTrieFlags.JUMP_TABLE;
  if (branchCount === 0) return jumpOffset !== 0 && char === jumpOffset ? nodeIndex : -1;
  if (jumpOffset) {
    const value = char - jumpOffset;
    return value < 0 || value >= branchCount ? -1 : decodeTree[nodeIndex + value] - 1;
  }
  const packedKeySlots = branchCount + 1 >> 1;
  let lo = 0;
  let hi = branchCount - 1;
  while (lo <= hi) {
    const mid = lo + hi >>> 1;
    const midKey = decodeTree[nodeIndex + (mid >> 1)] >> (mid & 1) * 8 & 255;
    if (midKey < char) lo = mid + 1;
    else if (midKey > char) hi = mid - 1;
    else return decodeTree[nodeIndex + packedKeySlots + mid];
  }
  return -1;
}
var htmlDecoder = /* @__PURE__ */ getDecoder(htmlDecodeTree);
function decodeHTML(htmlString, mode = DecodingMode.Legacy) {
  return htmlDecoder(htmlString, mode);
}
function decodeHTMLAttribute(htmlAttribute) {
  return htmlDecoder(htmlAttribute, DecodingMode.Attribute);
}
var xmlCodeMap$1 = /* @__PURE__ */ new Map([
  [34, "&quot;"],
  [38, "&amp;"],
  [39, "&apos;"],
  [60, "&lt;"],
  [62, "&gt;"]
]);
var getCodePoint$1 = typeof String.prototype.codePointAt === "function" ? (input, index) => input.codePointAt(index) : (c, index) => (c.charCodeAt(index) & 64512) === 55296 ? (c.charCodeAt(index) - 55296) * 1024 + c.charCodeAt(index + 1) - 56320 + 65536 : c.charCodeAt(index);
var XML_BITSET_VALUE = 1342177476;
function encodeXML$1(input) {
  let out;
  let last = 0;
  const { length } = input;
  for (let index = 0; index < length; index++) {
    const char = input.charCodeAt(index);
    if (char < 128 && ((1342177476 >>> char & 1) === 0 || char >= 64 || char < 32)) continue;
    if (out === void 0) out = input.substring(0, index);
    else if (last !== index) out += input.substring(last, index);
    if (char < 64) {
      out += xmlCodeMap$1.get(char);
      last = index + 1;
      continue;
    }
    const cp = getCodePoint$1(input, index);
    out += `&#x${cp.toString(16)};`;
    if (cp !== char) index++;
    last = index + 1;
  }
  if (out === void 0) return input;
  if (last < length) out += input.substr(last);
  return out;
}
function getEscaper$1(regex, map) {
  return function escape(data) {
    let match;
    let lastIndex = 0;
    let result = "";
    while (match = regex.exec(data)) {
      if (lastIndex !== match.index) result += data.substring(lastIndex, match.index);
      result += map.get(match[0].charCodeAt(0));
      lastIndex = match.index + 1;
    }
    return result + data.substring(lastIndex);
  };
}
var escapeUTF8$1 = /* @__PURE__ */ getEscaper$1(/["&'<>]/g, xmlCodeMap$1);
var escapeAttribute$1 = /* @__PURE__ */ getEscaper$1(/["&\u00A0]/g, /* @__PURE__ */ new Map([
  [34, "&quot;"],
  [38, "&amp;"],
  [160, "&nbsp;"]
]));
var escapeText$1 = /* @__PURE__ */ getEscaper$1(/[&<>\u00A0]/g, /* @__PURE__ */ new Map([
  [38, "&amp;"],
  [60, "&lt;"],
  [62, "&gt;"],
  [160, "&nbsp;"]
]));
function parseEncodeTrie(serialized) {
  const top = /* @__PURE__ */ new Map();
  const totalLength = serialized.length;
  let cursor = 0;
  let lastTopKey = -1;
  function readDiff() {
    const start = cursor;
    while (cursor < totalLength) {
      const char = serialized.charAt(cursor);
      if ((char < "0" || char > "9") && (char < "a" || char > "z")) break;
      cursor++;
    }
    if (cursor === start) return 0;
    return Number.parseInt(serialized.slice(start, cursor), 36);
  }
  function readEntity() {
    if (serialized[cursor] !== "&") throw new Error(`Child entry missing value near index ${cursor}`);
    const start = cursor;
    const end = serialized.indexOf(";", cursor + 1);
    if (end === -1) throw new Error(`Unterminated entity starting at index ${start}`);
    cursor = end + 1;
    return serialized.slice(start, cursor);
  }
  while (cursor < totalLength) {
    const keyDiff = readDiff();
    const key = lastTopKey === -1 ? keyDiff : lastTopKey + keyDiff + 1;
    let value;
    if (serialized[cursor] === "&") value = readEntity();
    if (serialized[cursor] === "{") {
      cursor++;
      let diff = readDiff();
      let childKey = diff;
      const firstValue = readEntity();
      if (serialized[cursor] === "{") throw new Error("Unexpected nested '{' beyond depth 2");
      if (serialized[cursor] === "}") {
        top.set(key, {
          value,
          next: childKey,
          nextValue: firstValue
        });
        cursor++;
      } else {
        const childMap = /* @__PURE__ */ new Map([[childKey, firstValue]]);
        let lastChildKey = childKey;
        while (cursor < totalLength && serialized[cursor] !== "}") {
          diff = readDiff();
          childKey = lastChildKey + diff + 1;
          const childValue = readEntity();
          if (serialized[cursor] === "{") throw new Error("Unexpected nested '{' beyond depth 2");
          childMap.set(childKey, childValue);
          lastChildKey = childKey;
        }
        if (serialized[cursor] !== "}") throw new Error("Unterminated child block");
        cursor++;
        top.set(key, {
          value,
          next: childMap
        });
      }
    } else if (value === void 0) throw new Error(`Malformed encode trie: missing value at index ${cursor}`);
    else top.set(key, value);
    lastTopKey = key;
  }
  return top;
}
var htmlTrie = /* @__PURE__ */ parseEncodeTrie("9&Tab;&NewLine;m&excl;&quot;&num;&dollar;&percnt;&amp;&apos;&lpar;&rpar;&ast;&plus;&comma;1&period;&sol;a&colon;&semi;&lt;{6he&nvlt;}&equals;{6hx&bne;}&gt;{6he&nvgt;}&quest;&commat;q&lbrack;&bsol;&rbrack;&Hat;&lowbar;&DiacriticalGrave;5{2y&fjlig;}k&lbrace;&verbar;&rbrace;y&nbsp;&iexcl;&cent;&pound;&curren;&yen;&brvbar;&sect;&die;&copy;&ordf;&laquo;&not;&shy;&circledR;&macr;&deg;&PlusMinus;&sup2;&sup3;&acute;&micro;&para;&centerdot;&cedil;&sup1;&ordm;&raquo;&frac14;&frac12;&frac34;&iquest;&Agrave;&Aacute;&Acirc;&Atilde;&Auml;&angst;&AElig;&Ccedil;&Egrave;&Eacute;&Ecirc;&Euml;&Igrave;&Iacute;&Icirc;&Iuml;&ETH;&Ntilde;&Ograve;&Oacute;&Ocirc;&Otilde;&Ouml;&times;&Oslash;&Ugrave;&Uacute;&Ucirc;&Uuml;&Yacute;&THORN;&szlig;&agrave;&aacute;&acirc;&atilde;&auml;&aring;&aelig;&ccedil;&egrave;&eacute;&ecirc;&euml;&igrave;&iacute;&icirc;&iuml;&eth;&ntilde;&ograve;&oacute;&ocirc;&otilde;&ouml;&div;&oslash;&ugrave;&uacute;&ucirc;&uuml;&yacute;&thorn;&yuml;&Amacr;&amacr;&Abreve;&abreve;&Aogon;&aogon;&Cacute;&cacute;&Ccirc;&ccirc;&Cdot;&cdot;&Ccaron;&ccaron;&Dcaron;&dcaron;&Dstrok;&dstrok;&Emacr;&emacr;2&Edot;&edot;&Eogon;&eogon;&Ecaron;&ecaron;&Gcirc;&gcirc;&Gbreve;&gbreve;&Gdot;&gdot;&Gcedil;1&Hcirc;&hcirc;&Hstrok;&hstrok;&Itilde;&itilde;&Imacr;&imacr;2&Iogon;&iogon;&Idot;&imath;&IJlig;&ijlig;&Jcirc;&jcirc;&Kcedil;&kcedil;&kgreen;&Lacute;&lacute;&Lcedil;&lcedil;&Lcaron;&lcaron;&Lmidot;&lmidot;&Lstrok;&lstrok;&Nacute;&nacute;&Ncedil;&ncedil;&Ncaron;&ncaron;&napos;&ENG;&eng;&Omacr;&omacr;2&Odblac;&odblac;&OElig;&oelig;&Racute;&racute;&Rcedil;&rcedil;&Rcaron;&rcaron;&Sacute;&sacute;&Scirc;&scirc;&Scedil;&scedil;&Scaron;&scaron;&Tcedil;&tcedil;&Tcaron;&tcaron;&Tstrok;&tstrok;&Utilde;&utilde;&Umacr;&umacr;&Ubreve;&ubreve;&Uring;&uring;&Udblac;&udblac;&Uogon;&uogon;&Wcirc;&wcirc;&Ycirc;&ycirc;&Yuml;&Zacute;&zacute;&Zdot;&zdot;&Zcaron;&zcaron;j&fnof;y&imped;1r&gacute;1t&jmath;3y&circ;&caron;g&breve;&DiacriticalDot;&ring;&ogon;&DiacriticalTilde;&dblac;1f&DownBreve;3j&Alpha;&Beta;&Gamma;&Delta;&Epsilon;&Zeta;&Eta;&Theta;&Iota;&Kappa;&Lambda;&Mu;&Nu;&Xi;&Omicron;&Pi;&Rho;1&Sigma;&Tau;&Upsilon;&Phi;&Chi;&Psi;&ohm;7&alpha;&beta;&gamma;&delta;&epsi;&zeta;&eta;&theta;&iota;&kappa;&lambda;&mu;&nu;&xi;&omicron;&pi;&rho;&sigmaf;&sigma;&tau;&upsi;&phi;&chi;&psi;&omega;7&thetasym;&Upsi;2&phiv;&piv;5&Gammad;&digamma;i&kappav;&rhov;3&epsiv;&backepsilon;a&IOcy;&DJcy;&GJcy;&Jukcy;&DScy;&Iukcy;&YIcy;&Jsercy;&LJcy;&NJcy;&TSHcy;&KJcy;1&Ubrcy;&DZcy;&Acy;&Bcy;&Vcy;&Gcy;&Dcy;&IEcy;&ZHcy;&Zcy;&Icy;&Jcy;&Kcy;&Lcy;&Mcy;&Ncy;&Ocy;&Pcy;&Rcy;&Scy;&Tcy;&Ucy;&Fcy;&KHcy;&TScy;&CHcy;&SHcy;&SHCHcy;&HARDcy;&Ycy;&SOFTcy;&Ecy;&YUcy;&YAcy;&acy;&bcy;&vcy;&gcy;&dcy;&iecy;&zhcy;&zcy;&icy;&jcy;&kcy;&lcy;&mcy;&ncy;&ocy;&pcy;&rcy;&scy;&tcy;&ucy;&fcy;&khcy;&tscy;&chcy;&shcy;&shchcy;&hardcy;&ycy;&softcy;&ecy;&yucy;&yacy;1&iocy;&djcy;&gjcy;&jukcy;&dscy;&iukcy;&yicy;&jsercy;&ljcy;&njcy;&tshcy;&kjcy;1&ubrcy;&dzcy;5gi&ensp;&emsp;&emsp13;&emsp14;1&numsp;&puncsp;&ThinSpace;&hairsp;&NegativeMediumSpace;&zwnj;&zwj;&lrm;&rlm;&dash;2&ndash;&mdash;&horbar;&Verbar;1&lsquo;&CloseCurlyQuote;&lsquor;1&ldquo;&CloseCurlyDoubleQuote;&bdquo;1&dagger;&Dagger;&bull;2&nldr;&hellip;9&permil;&pertenk;&prime;&Prime;&tprime;&backprime;3&lsaquo;&rsaquo;3&oline;2&caret;1&hybull;&frasl;a&bsemi;7&qprime;7&MediumSpace;{6bu&ThickSpace;}&NoBreak;&af;&InvisibleTimes;&ic;20&euro;1a&tdot;&DotDot;11&complexes;2&incare;4&gscr;&hamilt;&Hfr;&Hopf;&planckh;&hbar;&imagline;&Ifr;&lagran;&ell;1&naturals;&numero;&copysr;&weierp;&Popf;&Qopf;&realine;&real;&reals;&rx;3&trade;1&integers;2&mho;&zeetrf;&iiota;2&bernou;&Cayleys;1&escr;&Escr;&Fouriertrf;1&Mellintrf;&order;&alefsym;&beth;&gimel;&daleth;c&CapitalDifferentialD;&dd;&ee;&ii;a&frac13;&frac23;&frac15;&frac25;&frac35;&frac45;&frac16;&frac56;&frac18;&frac38;&frac58;&frac78;1d&larr;&ShortUpArrow;&rarr;&darr;&harr;&updownarrow;&nwarr;&nearr;&LowerRightArrow;&LowerLeftArrow;&nlarr;&nrarr;1&rarrw;{mw&nrarrw;}&Larr;&Uarr;&Rarr;&Darr;&larrtl;&rarrtl;&LeftTeeArrow;&mapstoup;&map;&DownTeeArrow;1&hookleftarrow;&hookrightarrow;&larrlp;&looparrowright;&harrw;&nharr;1&lsh;&rsh;&ldsh;&rdsh;1&crarr;&cularr;&curarr;2&circlearrowleft;&circlearrowright;&leftharpoonup;&DownLeftVector;&RightUpVector;&LeftUpVector;&rharu;&DownRightVector;&dharr;&dharl;&RightArrowLeftArrow;&udarr;&LeftArrowRightArrow;&leftleftarrows;&upuparrows;&rightrightarrows;&ddarr;&leftrightharpoons;&Equilibrium;&nlArr;&nhArr;&nrArr;&DoubleLeftArrow;&DoubleUpArrow;&DoubleRightArrow;&dArr;&DoubleLeftRightArrow;&DoubleUpDownArrow;&nwArr;&neArr;&seArr;&swArr;&lAarr;&rAarr;1&zigrarr;6&larrb;&rarrb;f&DownArrowUpArrow;7&loarr;&roarr;&hoarr;&forall;&comp;&part;{mw&npart;}&exist;&nexist;&empty;1&Del;&Element;&NotElement;1&ni;&notni;2&prod;&coprod;&sum;&minus;&MinusPlus;&dotplus;1&Backslash;&lowast;&compfn;1&radic;2&prop;&infin;&angrt;&ang;{6he&nang;}&angmsd;&angsph;&mid;&nmid;&DoubleVerticalBar;&NotDoubleVerticalBar;&and;&or;&cap;{1e68&caps;}&cup;{1e68&cups;}&int;&Int;&iiint;&conint;&Conint;&Cconint;&cwint;&ClockwiseContourIntegral;&awconint;&there4;&becaus;&ratio;&Colon;&dotminus;1&mDDot;&homtht;&sim;{6he&nvsim;}&backsim;{mp&race;}&ac;{mr&acE;}&acd;&VerticalTilde;&NotTilde;&eqsim;{mw&nesim;}&sime;&NotTildeEqual;&cong;&simne;&ncong;&ap;&nap;&ape;&apid;{mw&napid;}&backcong;&asympeq;{6he&nvap;}&bump;{mw&nbump;}&bumpe;{mw&nbumpe;}&doteq;{mw&nedot;}&doteqdot;&efDot;&erDot;&Assign;&ecolon;&ecir;&circeq;1&wedgeq;&veeeq;1&triangleq;2&equest;&ne;&Congruent;{6hx&bnequiv;}&nequiv;1&le;{6he&nvle;}&ge;{6he&nvge;}&lE;{mw&nlE;}&gE;{mw&ngE;}&lnE;{1e68&lvertneqq;}&gnE;{1e68&gvertneqq;}&ll;{mw&nLtv;5uh&nLt;}&gg;{mw&nGtv;5uh&nGt;}&between;&NotCupCap;&nless;&ngt;&nle;&nge;&lesssim;&GreaterTilde;&nlsim;&ngsim;&LessGreater;&gl;&NotLessGreater;&NotGreaterLess;&pr;&sc;&prcue;&sccue;&PrecedesTilde;&scsim;{mw&NotSucceedsTilde;}&NotPrecedes;&NotSucceeds;&sub;{6he&NotSubset;}&sup;{6he&NotSuperset;}&nsub;&nsup;&sube;&supe;&NotSubsetEqual;&NotSupersetEqual;&subne;{1e68&varsubsetneq;}&supne;{1e68&varsupsetneq;}1&cupdot;&UnionPlus;&sqsub;{mw&NotSquareSubset;}&sqsup;{mw&NotSquareSuperset;}&sqsube;&sqsupe;&sqcap;{1e68&sqcaps;}&sqcup;{1e68&sqcups;}&CirclePlus;&CircleMinus;&CircleTimes;&osol;&CircleDot;&circledcirc;&circledast;1&circleddash;&boxplus;&boxminus;&boxtimes;&dotsquare;&RightTee;&dashv;&DownTee;&bot;1&models;&DoubleRightTee;&Vdash;&Vvdash;&VDash;&nvdash;&nvDash;&nVdash;&nVDash;&prurel;1&LeftTriangle;&RightTriangle;&LeftTriangleEqual;{6he&nvltrie;}&RightTriangleEqual;{6he&nvrtrie;}&origof;&imof;&multimap;&hercon;&intcal;&veebar;1&barvee;&angrtvb;&lrtri;&bigwedge;&bigvee;&bigcap;&bigcup;&diam;&sdot;&sstarf;&divideontimes;&bowtie;&ltimes;&rtimes;&leftthreetimes;&rightthreetimes;&backsimeq;&curlyvee;&curlywedge;&Sub;&Sup;&Cap;&Cup;&fork;&epar;&lessdot;&gtdot;&Ll;{mw&nLl;}&Gg;{mw&nGg;}&leg;{1e68&lesg;}&gel;{1e68&gesl;}2&cuepr;&cuesc;&NotPrecedesSlantEqual;&NotSucceedsSlantEqual;&NotSquareSubsetEqual;&NotSquareSupersetEqual;2&lnsim;&gnsim;&precnsim;&scnsim;&nltri;&NotRightTriangle;&nltrie;&NotRightTriangleEqual;&vellip;&ctdot;&utdot;&dtdot;&disin;&isinsv;&isins;&isindot;{mw&notindot;}&notinvc;&notinvb;1&isinE;{mw&notinE;}&nisd;&xnis;&nis;&notnivc;&notnivb;6&barwed;&Barwed;1&lceil;&rceil;&LeftFloor;&rfloor;&drcrop;&dlcrop;&urcrop;&ulcrop;&bnot;1&profline;&profsurf;1&telrec;&target;5&ulcorn;&urcorn;&dlcorn;&drcorn;2&frown;&smile;9&cylcty;&profalar;7&topbot;6&ovbar;1&solbar;1o&angzarr;1f&lmoustache;&rmoustache;2&OverBracket;&bbrk;&bbrktbrk;11&OverParenthesis;&UnderParenthesis;&OverBrace;&UnderBrace;2&trpezium;4&elinters;1n&blank;4k&circledS;1j&boxh;1&boxv;9&boxdr;3&boxdl;3&boxur;3&boxul;3&boxvr;7&boxvl;7&boxhd;7&boxhu;7&boxvh;j&boxH;&boxV;&boxdR;&boxDr;&boxDR;&boxdL;&boxDl;&boxDL;&boxuR;&boxUr;&boxUR;&boxuL;&boxUl;&boxUL;&boxvR;&boxVr;&boxVR;&boxvL;&boxVl;&boxVL;&boxHd;&boxhD;&boxHD;&boxHu;&boxhU;&boxHU;&boxvH;&boxVh;&boxVH;j&uhblk;3&lhblk;3&block;8&blk14;&blk12;&blk34;d&square;8&blacksquare;&EmptyVerySmallSquare;1&rect;&marker;2&fltns;1&bigtriangleup;&blacktriangle;&triangle;2&blacktriangleright;&rtri;3&bigtriangledown;&blacktriangledown;&dtri;2&blacktriangleleft;&ltri;6&loz;&cir;w&tridot;2&bigcirc;8&ultri;&urtri;&lltri;&EmptySmallSquare;&FilledSmallSquare;8&bigstar;&star;7&phone;1d&female;1&male;t&spades;2&clubs;1&hearts;&diamondsuit;3&sung;2&flat;&natural;&sharp;4j&check;3&cross;8&malt;l&sext;x&VerticalSeparator;p&lbbrk;&rbbrk;2c&bsolhsub;&suphsol;s&LeftDoubleBracket;&RightDoubleBracket;&lang;&rang;&Lang;&Rang;&loang;&roang;7&longleftarrow;&longrightarrow;&longleftrightarrow;&DoubleLongLeftArrow;&DoubleLongRightArrow;&DoubleLongLeftRightArrow;1&longmapsto;2&dzigrarr;76&nvlArr;&nvrArr;&nvHarr;&Map;6&lbarr;&bkarow;&lBarr;&dbkarow;&drbkarow;&DDotrahd;&UpArrowBar;&DownArrowBar;2&Rarrtl;2&latail;&ratail;&lAtail;&rAtail;&larrfs;&rarrfs;&larrbfs;&rarrbfs;2&nwarhk;&nearhk;&hksearow;&hkswarow;&nwnear;&nesear;&seswar;&swnwar;8&rarrc;{mw&nrarrc;}1&cudarrr;&ldca;&rdca;&cudarrl;&larrpl;2&curarrm;&cularrp;7&rarrpl;2&harrcir;&Uarrocir;&lurdshar;&ldrushar;2&LeftRightVector;&RightUpDownVector;&DownLeftRightVector;&LeftUpDownVector;&LeftVectorBar;&RightVectorBar;&RightUpVectorBar;&RightDownVectorBar;&DownLeftVectorBar;&DownRightVectorBar;&LeftUpVectorBar;&LeftDownVectorBar;&LeftTeeVector;&RightTeeVector;&RightUpTeeVector;&RightDownTeeVector;&DownLeftTeeVector;&DownRightTeeVector;&LeftUpTeeVector;&LeftDownTeeVector;&lHar;&uHar;&rHar;&dHar;&luruhar;&ldrdhar;&ruluhar;&rdldhar;&lharul;&llhard;&rharul;&lrhard;&udhar;&duhar;&RoundImplies;&erarr;&simrarr;&larrsim;&rarrsim;&rarrap;&ltlarr;1&gtrarr;&subrarr;1&suplarr;&lfisht;&rfisht;&ufisht;&dfisht;5&lopar;&ropar;4&lbrke;&rbrke;&lbrkslu;&rbrksld;&lbrksld;&rbrkslu;&langd;&rangd;&lparlt;&rpargt;&gtlPar;&ltrPar;3&vzigzag;1&vangrt;&angrtvbd;6&ange;&range;&dwangle;&uwangle;&angmsdaa;&angmsdab;&angmsdac;&angmsdad;&angmsdae;&angmsdaf;&angmsdag;&angmsdah;&bemptyv;&demptyv;&cemptyv;&raemptyv;&laemptyv;&ohbar;&omid;&opar;1&operp;1&olcross;&odsold;1&olcir;&ofcir;&olt;&ogt;&cirscir;&cirE;&solb;&bsolb;3&boxbox;3&trisb;&rtriltri;&LeftTriangleBar;{mw&NotLeftTriangleBar;}&RightTriangleBar;{mw&NotRightTriangleBar;}b&iinfin;&infintie;&nvinfin;4&eparsl;&smeparsl;&eqvparsl;5&blacklozenge;8&RuleDelayed;1&dsol;9&bigodot;&bigoplus;&bigotimes;1&biguplus;1&bigsqcup;5&iiiint;&fpartint;2&cirfnint;&awint;&rppolint;&scpolint;&npolint;&pointint;&quatint;&intlarhk;a&pluscir;&plusacir;&simplus;&plusdu;&plussim;&plustwo;1&mcomma;&minusdu;2&loplus;&roplus;&Cross;&timesd;&timesbar;1&smashp;&lotimes;&rotimes;&otimesas;&Otimes;&odiv;&triplus;&triminus;&tritime;&intprod;2&amalg;&capdot;1&ncup;&ncap;&capand;&cupor;&cupcap;&capcup;&cupbrcap;&capbrcup;&cupcup;&capcap;&ccups;&ccaps;2&ccupssm;2&And;&Or;&andand;&oror;&orslope;&andslope;1&andv;&orv;&andd;&ord;1&wedbar;6&sdote;3&simdot;2&congdot;{mw&ncongdot;}&easter;&apacir;&apE;{mw&napE;}&eplus;&pluse;&Esim;&Colone;&Equal;1&ddotseq;&equivDD;&ltcir;&gtcir;&ltquest;&gtquest;&leqslant;{mw&nleqslant;}&geqslant;{mw&ngeqslant;}&lesdot;&gesdot;&lesdoto;&gesdoto;&lesdotor;&gesdotol;&lap;&gap;&lne;&gne;&lnap;&gnap;&lEg;&gEl;&lsime;&gsime;&lsimg;&gsiml;&lgE;&glE;&lesges;&gesles;&els;&egs;&elsdot;&egsdot;&el;&eg;2&siml;&simg;&simlE;&simgE;&LessLess;{mw&NotNestedLessLess;}&GreaterGreater;{mw&NotNestedGreaterGreater;}1&glj;&gla;&ltcc;&gtcc;&lescc;&gescc;&smt;&lat;&smte;{1e68&smtes;}&late;{1e68&lates;}&bumpE;&PrecedesEqual;{mw&NotPrecedesEqual;}&sce;{mw&NotSucceedsEqual;}2&prE;&scE;&precneqq;&scnE;&prap;&scap;&precnapprox;&scnap;&Pr;&Sc;&subdot;&supdot;&subplus;&supplus;&submult;&supmult;&subedot;&supedot;&subE;{mw&nsubE;}&supE;{mw&nsupE;}&subsim;&supsim;2&subnE;{1e68&varsubsetneqq;}&supnE;{1e68&varsupsetneqq;}2&csub;&csup;&csube;&csupe;&subsup;&supsub;&subsub;&supsup;&suphsub;&supdsub;&forkv;&topfork;&mlcp;8&Dashv;1&Vdashl;&Barv;&vBar;&vBarv;1&Vbar;&Not;&bNot;&rnmid;&cirmid;&midcir;&topcir;&nhpar;&parsim;9&parsl;{6hx&nparsl;}y7r{17ks&Ascr;1&Cscr;&Dscr;2&Gscr;2&Jscr;&Kscr;2&Nscr;&Oscr;&Pscr;&Qscr;1&Sscr;&Tscr;&Uscr;&Vscr;&Wscr;&Xscr;&Yscr;&Zscr;&ascr;&bscr;&cscr;&dscr;1&fscr;1&hscr;&iscr;&jscr;&kscr;&lscr;&mscr;&nscr;1&pscr;&qscr;&rscr;&sscr;&tscr;&uscr;&vscr;&wscr;&xscr;&yscr;&zscr;1g&Afr;&Bfr;1&Dfr;&Efr;&Ffr;&Gfr;2&Jfr;&Kfr;&Lfr;&Mfr;&Nfr;&Ofr;&Pfr;&Qfr;1&Sfr;&Tfr;&Ufr;&Vfr;&Wfr;&Xfr;&Yfr;1&afr;&bfr;&cfr;&dfr;&efr;&ffr;&gfr;&hfr;&ifr;&jfr;&kfr;&lfr;&mfr;&nfr;&ofr;&pfr;&qfr;&rfr;&sfr;&tfr;&ufr;&vfr;&wfr;&xfr;&yfr;&zfr;&Aopf;&Bopf;1&Dopf;&Eopf;&Fopf;&Gopf;1&Iopf;&Jopf;&Kopf;&Lopf;&Mopf;1&Oopf;3&Sopf;&Topf;&Uopf;&Vopf;&Wopf;&Xopf;&Yopf;1&aopf;&bopf;&copf;&dopf;&eopf;&fopf;&gopf;&hopf;&iopf;&jopf;&kopf;&lopf;&mopf;&nopf;&oopf;&popf;&qopf;&ropf;&sopf;&topf;&uopf;&vopf;&wopf;&xopf;&yopf;&zopf;}6ve&fflig;&filig;&fllig;&ffilig;&ffllig;");
var HTML_BITSET = /* @__PURE__ */ new Uint32Array([
  5632,
  4227923966,
  4160749569,
  939524097
]);
var XML_BITSET = /* @__PURE__ */ new Uint32Array([
  0,
  XML_BITSET_VALUE,
  0,
  0
]);
function encodeHTML(input) {
  return encodeHTMLTrieRe(HTML_BITSET, input);
}
function encodeNonAsciiHTML(input) {
  return encodeHTMLTrieRe(XML_BITSET, input);
}
function encodeHTMLTrieRe(bitset, input) {
  let out;
  let last = 0;
  const { length } = input;
  for (let index = 0; index < length; index++) {
    const char = input.charCodeAt(index);
    if (char < 128 && !(bitset[char >>> 5] >>> char & 1)) continue;
    if (out === void 0) out = input.substring(0, index);
    else if (last !== index) out += input.substring(last, index);
    let node = htmlTrie.get(char);
    if (typeof node === "object") {
      if (index + 1 < length) {
        const nextChar = input.charCodeAt(index + 1);
        const value = typeof node.next === "number" ? node.next === nextChar ? node.nextValue : void 0 : node.next.get(nextChar);
        if (value !== void 0) {
          out += value;
          index++;
          last = index + 1;
          continue;
        }
      }
      node = node.value;
    }
    if (node === void 0) {
      const cp = getCodePoint$1(input, index);
      out += `&#x${cp.toString(16)};`;
      if (cp !== char) index++;
      last = index + 1;
    } else {
      out += node;
      last = index + 1;
    }
  }
  if (out === void 0) return input;
  if (last < length) out += input.substr(last);
  return out;
}
var EntityLevel;
(function(EntityLevel2) {
  EntityLevel2[EntityLevel2["XML"] = 0] = "XML";
  EntityLevel2[EntityLevel2["HTML"] = 1] = "HTML";
})(EntityLevel || (EntityLevel = {}));
var EncodingMode;
(function(EncodingMode2) {
  EncodingMode2[EncodingMode2["UTF8"] = 0] = "UTF8";
  EncodingMode2[EncodingMode2["ASCII"] = 1] = "ASCII";
  EncodingMode2[EncodingMode2["Extensive"] = 2] = "Extensive";
  EncodingMode2[EncodingMode2["Attribute"] = 3] = "Attribute";
  EncodingMode2[EncodingMode2["Text"] = 4] = "Text";
})(EncodingMode || (EncodingMode = {}));
function encode(input, options = EntityLevel.XML) {
  const { mode = EncodingMode.Extensive, level = EntityLevel.XML } = typeof options === "number" ? { level: options } : options;
  switch (mode) {
    case EncodingMode.UTF8:
      return escapeUTF8$1(input);
    case EncodingMode.Attribute:
      return escapeAttribute$1(input);
    case EncodingMode.Text:
      return escapeText$1(input);
    case EncodingMode.ASCII:
      return level === EntityLevel.HTML ? encodeNonAsciiHTML(input) : encodeXML$1(input);
    case EncodingMode.Extensive:
    default:
      return level === EntityLevel.HTML ? encodeHTML(input) : encodeXML$1(input);
  }
}
var Node = class {
  constructor(parentNode = null, range) {
    this.parentNode = parentNode;
    this.childNodes = [];
    Object.defineProperty(this, "range", {
      enumerable: false,
      writable: true,
      configurable: true,
      value: range !== null && range !== void 0 ? range : [-1, -1]
    });
  }
  /**
  * Remove current node
  */
  remove() {
    if (this.parentNode) {
      const children = this.parentNode.childNodes;
      this.parentNode.childNodes = children.filter((child) => {
        return this !== child;
      });
      this.parentNode = null;
    }
    return this;
  }
  get innerText() {
    return this.rawText;
  }
  get textContent() {
    return decodeHTML(this.rawText);
  }
  set textContent(val) {
    this.rawText = encode(val);
  }
};
var NodeType = /* @__PURE__ */ (function(NodeType2) {
  NodeType2[NodeType2["ELEMENT_NODE"] = 1] = "ELEMENT_NODE";
  NodeType2[NodeType2["TEXT_NODE"] = 3] = "TEXT_NODE";
  NodeType2[NodeType2["COMMENT_NODE"] = 8] = "COMMENT_NODE";
  return NodeType2;
})(NodeType || {});
var CommentNode = class CommentNode2 extends Node {
  clone() {
    return new CommentNode2(this.rawText, null, void 0, this.rawTagName);
  }
  constructor(rawText, parentNode = null, range, rawTagName = "!--") {
    super(parentNode, range);
    this.rawText = rawText;
    this.rawTagName = rawTagName;
    this.nodeType = 8;
  }
  /**
  * Get unescaped text value of current node and its children.
  * @return {string} text content
  */
  get text() {
    return this.rawText;
  }
  toString() {
    return `<!--${this.rawText}-->`;
  }
};
var ElementType;
(function(ElementType2) {
  ElementType2["Root"] = "root";
  ElementType2["Text"] = "text";
  ElementType2["Directive"] = "directive";
  ElementType2["Comment"] = "comment";
  ElementType2["Script"] = "script";
  ElementType2["Style"] = "style";
  ElementType2["Tag"] = "tag";
  ElementType2["CDATA"] = "cdata";
  ElementType2["Doctype"] = "doctype";
})(ElementType || (ElementType = {}));
function isTag$2(elem) {
  return elem.type === ElementType.Tag || elem.type === ElementType.Script || elem.type === ElementType.Style;
}
var Root = ElementType.Root;
var Text = ElementType.Text;
var Directive = ElementType.Directive;
var Comment = ElementType.Comment;
var Script = ElementType.Script;
var Style = ElementType.Style;
var Tag = ElementType.Tag;
var CDATA = ElementType.CDATA;
var Doctype = ElementType.Doctype;
function ownKeys(e, r) {
  var t = Object.keys(e);
  if (Object.getOwnPropertySymbols) {
    var o = Object.getOwnPropertySymbols(e);
    r && (o = o.filter(function(r2) {
      return Object.getOwnPropertyDescriptor(e, r2).enumerable;
    })), t.push.apply(t, o);
  }
  return t;
}
function _objectSpread2(e) {
  for (var r = 1; r < arguments.length; r++) {
    var t = null != arguments[r] ? arguments[r] : {};
    r % 2 ? ownKeys(Object(t), true).forEach(function(r2) {
      _defineProperty(e, r2, t[r2]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r2) {
      Object.defineProperty(e, r2, Object.getOwnPropertyDescriptor(t, r2));
    });
  }
  return e;
}
function isTag$1(node) {
  return isTag$2(node);
}
function isCDATA(node) {
  return node.type === ElementType.CDATA;
}
function isText(node) {
  return node.type === ElementType.Text;
}
function isComment(node) {
  return node.type === ElementType.Comment;
}
function isDocument(node) {
  return node.type === ElementType.Root;
}
function hasChildren(node) {
  return Object.prototype.hasOwnProperty.call(node, "children");
}
var xmlReplacer = /["&'<>$\x80-\uFFFF]/g;
var xmlCodeMap = /* @__PURE__ */ new Map([
  [34, "&quot;"],
  [38, "&amp;"],
  [39, "&apos;"],
  [60, "&lt;"],
  [62, "&gt;"]
]);
var getCodePoint = String.prototype.codePointAt != null ? (str, index) => str.codePointAt(index) : (c, index) => (c.charCodeAt(index) & 64512) === 55296 ? (c.charCodeAt(index) - 55296) * 1024 + c.charCodeAt(index + 1) - 56320 + 65536 : c.charCodeAt(index);
function encodeXML(str) {
  let ret = "";
  let lastIdx = 0;
  let match;
  while ((match = xmlReplacer.exec(str)) !== null) {
    const i = match.index;
    const char = str.charCodeAt(i);
    const next = xmlCodeMap.get(char);
    if (next !== void 0) {
      ret += str.substring(lastIdx, i) + next;
      lastIdx = i + 1;
    } else {
      ret += `${str.substring(lastIdx, i)}&#x${getCodePoint(str, i).toString(16)};`;
      lastIdx = xmlReplacer.lastIndex += Number((char & 64512) === 55296);
    }
  }
  return ret + str.substr(lastIdx);
}
function getEscaper(regex, map) {
  return function escape(data) {
    let match;
    let lastIdx = 0;
    let result = "";
    while (match = regex.exec(data)) {
      if (lastIdx !== match.index) result += data.substring(lastIdx, match.index);
      result += map.get(match[0].charCodeAt(0));
      lastIdx = match.index + 1;
    }
    return result + data.substring(lastIdx);
  };
}
var escapeAttribute = getEscaper(/["&\u00A0]/g, /* @__PURE__ */ new Map([
  [34, "&quot;"],
  [38, "&amp;"],
  [160, "&nbsp;"]
]));
var escapeText = getEscaper(/[&<>\u00A0]/g, /* @__PURE__ */ new Map([
  [38, "&amp;"],
  [60, "&lt;"],
  [62, "&gt;"],
  [160, "&nbsp;"]
]));
var elementNames = new Map([
  "altGlyph",
  "altGlyphDef",
  "altGlyphItem",
  "animateColor",
  "animateMotion",
  "animateTransform",
  "clipPath",
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feConvolveMatrix",
  "feDiffuseLighting",
  "feDisplacementMap",
  "feDistantLight",
  "feDropShadow",
  "feFlood",
  "feFuncA",
  "feFuncB",
  "feFuncG",
  "feFuncR",
  "feGaussianBlur",
  "feImage",
  "feMerge",
  "feMergeNode",
  "feMorphology",
  "feOffset",
  "fePointLight",
  "feSpecularLighting",
  "feSpotLight",
  "feTile",
  "feTurbulence",
  "foreignObject",
  "glyphRef",
  "linearGradient",
  "radialGradient",
  "textPath"
].map((val) => [val.toLowerCase(), val]));
var attributeNames = new Map([
  "definitionURL",
  "attributeName",
  "attributeType",
  "baseFrequency",
  "baseProfile",
  "calcMode",
  "clipPathUnits",
  "diffuseConstant",
  "edgeMode",
  "filterUnits",
  "glyphRef",
  "gradientTransform",
  "gradientUnits",
  "kernelMatrix",
  "kernelUnitLength",
  "keyPoints",
  "keySplines",
  "keyTimes",
  "lengthAdjust",
  "limitingConeAngle",
  "markerHeight",
  "markerUnits",
  "markerWidth",
  "maskContentUnits",
  "maskUnits",
  "numOctaves",
  "pathLength",
  "patternContentUnits",
  "patternTransform",
  "patternUnits",
  "pointsAtX",
  "pointsAtY",
  "pointsAtZ",
  "preserveAlpha",
  "preserveAspectRatio",
  "primitiveUnits",
  "refX",
  "refY",
  "repeatCount",
  "repeatDur",
  "requiredExtensions",
  "requiredFeatures",
  "specularConstant",
  "specularExponent",
  "spreadMethod",
  "startOffset",
  "stdDeviation",
  "stitchTiles",
  "surfaceScale",
  "systemLanguage",
  "tableValues",
  "targetX",
  "targetY",
  "textLength",
  "viewBox",
  "viewTarget",
  "xChannelSelector",
  "yChannelSelector",
  "zoomAndPan"
].map((val) => [val.toLowerCase(), val]));
var unencodedElements = /* @__PURE__ */ new Set([
  "style",
  "script",
  "xmp",
  "iframe",
  "noembed",
  "noframes",
  "plaintext",
  "noscript"
]);
function replaceQuotes(value) {
  return value.replace(/"/g, "&quot;");
}
function formatAttributes(attributes2, opts) {
  var _a;
  if (!attributes2) return;
  const encode2 = ((_a = opts.encodeEntities) !== null && _a !== void 0 ? _a : opts.decodeEntities) === false ? replaceQuotes : opts.xmlMode || opts.encodeEntities !== "utf8" ? encodeXML : escapeAttribute;
  return Object.keys(attributes2).map((key) => {
    var _a2, _b;
    const value = (_a2 = attributes2[key]) !== null && _a2 !== void 0 ? _a2 : "";
    if (opts.xmlMode === "foreign") key = (_b = attributeNames.get(key)) !== null && _b !== void 0 ? _b : key;
    if (!opts.emptyAttrs && !opts.xmlMode && value === "") return key;
    return `${key}="${encode2(value)}"`;
  }).join(" ");
}
var singleTag = /* @__PURE__ */ new Set([
  "area",
  "base",
  "basefont",
  "br",
  "col",
  "command",
  "embed",
  "frame",
  "hr",
  "img",
  "input",
  "isindex",
  "keygen",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr"
]);
function render(node, options = {}) {
  const nodes = "length" in node ? node : [node];
  let output = "";
  for (let i = 0; i < nodes.length; i++) output += renderNode(nodes[i], options);
  return output;
}
function renderNode(node, options) {
  switch (node.type) {
    case Root:
      return render(node.children, options);
    case Doctype:
    case Directive:
      return renderDirective(node);
    case Comment:
      return renderComment(node);
    case CDATA:
      return renderCdata(node);
    case Script:
    case Style:
    case Tag:
      return renderTag(node, options);
    case Text:
      return renderText(node, options);
  }
}
var foreignModeIntegrationPoints = /* @__PURE__ */ new Set([
  "mi",
  "mo",
  "mn",
  "ms",
  "mtext",
  "annotation-xml",
  "foreignObject",
  "desc",
  "title"
]);
var foreignElements = /* @__PURE__ */ new Set(["svg", "math"]);
function renderTag(elem, opts) {
  var _a;
  if (opts.xmlMode === "foreign") {
    elem.name = (_a = elementNames.get(elem.name)) !== null && _a !== void 0 ? _a : elem.name;
    if (elem.parent && foreignModeIntegrationPoints.has(elem.parent.name)) opts = _objectSpread2(_objectSpread2({}, opts), {}, { xmlMode: false });
  }
  if (!opts.xmlMode && foreignElements.has(elem.name)) opts = _objectSpread2(_objectSpread2({}, opts), {}, { xmlMode: "foreign" });
  let tag = `<${elem.name}`;
  const attribs = formatAttributes(elem.attribs, opts);
  if (attribs) tag += ` ${attribs}`;
  if (elem.children.length === 0 && (opts.xmlMode ? opts.selfClosingTags !== false : opts.selfClosingTags && singleTag.has(elem.name))) {
    if (!opts.xmlMode) tag += " ";
    tag += "/>";
  } else {
    tag += ">";
    if (elem.children.length > 0) tag += render(elem.children, opts);
    if (opts.xmlMode || !singleTag.has(elem.name)) tag += `</${elem.name}>`;
  }
  return tag;
}
function renderDirective(elem) {
  return `<${elem.data}>`;
}
function renderText(elem, opts) {
  var _a;
  let data = elem.data || "";
  if (((_a = opts.encodeEntities) !== null && _a !== void 0 ? _a : opts.decodeEntities) !== false && !(!opts.xmlMode && elem.parent && unencodedElements.has(elem.parent.name))) data = opts.xmlMode || opts.encodeEntities !== "utf8" ? encodeXML(data) : escapeText(data);
  return data;
}
function renderCdata(elem) {
  return `<![CDATA[${elem.children[0].data}]]>`;
}
function renderComment(elem) {
  return `<!--${elem.data}-->`;
}
function getOuterHTML(node, options) {
  return render(node, options);
}
function getInnerHTML(node, options) {
  return hasChildren(node) ? node.children.map((node2) => getOuterHTML(node2, options)).join("") : "";
}
function getText$1(node) {
  if (Array.isArray(node)) return node.map(getText$1).join("");
  if (isTag$1(node)) return node.name === "br" ? "\n" : getText$1(node.children);
  if (isCDATA(node)) return getText$1(node.children);
  if (isText(node)) return node.data;
  return "";
}
function textContent(node) {
  if (Array.isArray(node)) return node.map(textContent).join("");
  if (hasChildren(node) && !isComment(node)) return textContent(node.children);
  if (isText(node)) return node.data;
  return "";
}
function innerText(node) {
  if (Array.isArray(node)) return node.map(innerText).join("");
  if (hasChildren(node) && (node.type === ElementType.Tag || isCDATA(node))) return innerText(node.children);
  if (isText(node)) return node.data;
  return "";
}
function getChildren$1(elem) {
  return hasChildren(elem) ? elem.children : [];
}
function getParent$1(elem) {
  return elem.parent || null;
}
function getSiblings$1(elem) {
  const parent = getParent$1(elem);
  if (parent != null) return getChildren$1(parent);
  const siblings = [elem];
  let { prev, next } = elem;
  while (prev != null) {
    siblings.unshift(prev);
    ({ prev } = prev);
  }
  while (next != null) {
    siblings.push(next);
    ({ next } = next);
  }
  return siblings;
}
function getAttributeValue$1(elem, name) {
  var _a;
  return (_a = elem.attribs) === null || _a === void 0 ? void 0 : _a[name];
}
function hasAttrib$1(elem, name) {
  return elem.attribs != null && Object.prototype.hasOwnProperty.call(elem.attribs, name) && elem.attribs[name] != null;
}
function getName$1(elem) {
  return elem.name;
}
function nextElementSibling(elem) {
  let { next } = elem;
  while (next !== null && !isTag$1(next)) ({ next } = next);
  return next;
}
function prevElementSibling(elem) {
  let { prev } = elem;
  while (prev !== null && !isTag$1(prev)) ({ prev } = prev);
  return prev;
}
function removeElement(elem) {
  if (elem.prev) elem.prev.next = elem.next;
  if (elem.next) elem.next.prev = elem.prev;
  if (elem.parent) {
    const childs = elem.parent.children;
    const childsIndex = childs.lastIndexOf(elem);
    if (childsIndex >= 0) childs.splice(childsIndex, 1);
  }
  elem.next = null;
  elem.prev = null;
  elem.parent = null;
}
function replaceElement(elem, replacement) {
  const prev = replacement.prev = elem.prev;
  if (prev) prev.next = replacement;
  const next = replacement.next = elem.next;
  if (next) next.prev = replacement;
  const parent = replacement.parent = elem.parent;
  if (parent) {
    const childs = parent.children;
    childs[childs.lastIndexOf(elem)] = replacement;
    elem.parent = null;
  }
}
function appendChild(parent, child) {
  removeElement(child);
  child.next = null;
  child.parent = parent;
  if (parent.children.push(child) > 1) {
    const sibling = parent.children[parent.children.length - 2];
    sibling.next = child;
    child.prev = sibling;
  } else child.prev = null;
}
function append(elem, next) {
  removeElement(next);
  const { parent } = elem;
  const currNext = elem.next;
  next.next = currNext;
  next.prev = elem;
  elem.next = next;
  next.parent = parent;
  if (currNext) {
    currNext.prev = next;
    if (parent) {
      const childs = parent.children;
      childs.splice(childs.lastIndexOf(currNext), 0, next);
    }
  } else if (parent) parent.children.push(next);
}
function prependChild(parent, child) {
  removeElement(child);
  child.parent = parent;
  child.prev = null;
  if (parent.children.unshift(child) !== 1) {
    const sibling = parent.children[1];
    sibling.prev = child;
    child.next = sibling;
  } else child.next = null;
}
function prepend(elem, prev) {
  removeElement(prev);
  const { parent } = elem;
  if (parent) {
    const childs = parent.children;
    childs.splice(childs.indexOf(elem), 0, prev);
  }
  if (elem.prev) elem.prev.next = prev;
  prev.parent = parent;
  prev.prev = elem.prev;
  prev.next = elem;
  elem.prev = prev;
}
function filter(test, node, recurse = true, limit = Infinity) {
  return find(test, Array.isArray(node) ? node : [node], recurse, limit);
}
function find(test, nodes, recurse, limit) {
  const result = [];
  const nodeStack = [Array.isArray(nodes) ? nodes : [nodes]];
  const indexStack = [0];
  for (; ; ) {
    if (indexStack[0] >= nodeStack[0].length) {
      if (indexStack.length === 1) return result;
      nodeStack.shift();
      indexStack.shift();
      continue;
    }
    const elem = nodeStack[0][indexStack[0]++];
    if (test(elem)) {
      result.push(elem);
      if (--limit <= 0) return result;
    }
    if (recurse && hasChildren(elem) && elem.children.length > 0) {
      indexStack.unshift(0);
      nodeStack.unshift(elem.children);
    }
  }
}
function findOneChild(test, nodes) {
  return nodes.find(test);
}
function findOne$1(test, nodes, recurse = true) {
  const searchedNodes = Array.isArray(nodes) ? nodes : [nodes];
  for (let i = 0; i < searchedNodes.length; i++) {
    const node = searchedNodes[i];
    if (isTag$1(node) && test(node)) return node;
    if (recurse && hasChildren(node) && node.children.length > 0) {
      const found = findOne$1(test, node.children, true);
      if (found) return found;
    }
  }
  return null;
}
function existsOne$1(test, nodes) {
  return (Array.isArray(nodes) ? nodes : [nodes]).some((node) => isTag$1(node) && test(node) || hasChildren(node) && existsOne$1(test, node.children));
}
function findAll$1(test, nodes) {
  const result = [];
  const nodeStack = [Array.isArray(nodes) ? nodes : [nodes]];
  const indexStack = [0];
  for (; ; ) {
    if (indexStack[0] >= nodeStack[0].length) {
      if (nodeStack.length === 1) return result;
      nodeStack.shift();
      indexStack.shift();
      continue;
    }
    const elem = nodeStack[0][indexStack[0]++];
    if (isTag$1(elem) && test(elem)) result.push(elem);
    if (hasChildren(elem) && elem.children.length > 0) {
      indexStack.unshift(0);
      nodeStack.unshift(elem.children);
    }
  }
}
var Checks = {
  tag_name(name) {
    if (typeof name === "function") return (elem) => isTag$1(elem) && name(elem.name);
    else if (name === "*") return isTag$1;
    return (elem) => isTag$1(elem) && elem.name === name;
  },
  tag_type(type) {
    if (typeof type === "function") return (elem) => type(elem.type);
    return (elem) => elem.type === type;
  },
  tag_contains(data) {
    if (typeof data === "function") return (elem) => isText(elem) && data(elem.data);
    return (elem) => isText(elem) && elem.data === data;
  }
};
function getAttribCheck(attrib, value) {
  if (typeof value === "function") return (elem) => isTag$1(elem) && value(elem.attribs[attrib]);
  return (elem) => isTag$1(elem) && elem.attribs[attrib] === value;
}
function combineFuncs(a, b) {
  return (elem) => a(elem) || b(elem);
}
function compileTest(options) {
  const funcs = Object.keys(options).map((key) => {
    const value = options[key];
    return Object.prototype.hasOwnProperty.call(Checks, key) ? Checks[key](value) : getAttribCheck(key, value);
  });
  return funcs.length === 0 ? null : funcs.reduce(combineFuncs);
}
function testElement(options, node) {
  const test = compileTest(options);
  return test ? test(node) : true;
}
function getElements(options, nodes, recurse, limit = Infinity) {
  const test = compileTest(options);
  return test ? filter(test, nodes, recurse, limit) : [];
}
function getElementById(id, nodes, recurse = true) {
  if (!Array.isArray(nodes)) nodes = [nodes];
  return findOne$1(getAttribCheck("id", id), nodes, recurse);
}
function getElementsByTagName(tagName, nodes, recurse = true, limit = Infinity) {
  return filter(Checks["tag_name"](tagName), nodes, recurse, limit);
}
function getElementsByClassName(className, nodes, recurse = true, limit = Infinity) {
  return filter(getAttribCheck("class", className), nodes, recurse, limit);
}
function getElementsByTagType(type, nodes, recurse = true, limit = Infinity) {
  return filter(Checks["tag_type"](type), nodes, recurse, limit);
}
function removeSubsets$1(nodes) {
  let idx = nodes.length;
  while (--idx >= 0) {
    const node = nodes[idx];
    if (idx > 0 && nodes.lastIndexOf(node, idx - 1) >= 0) {
      nodes.splice(idx, 1);
      continue;
    }
    for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) if (nodes.includes(ancestor)) {
      nodes.splice(idx, 1);
      break;
    }
  }
  return nodes;
}
var DocumentPosition;
(function(DocumentPosition2) {
  DocumentPosition2[DocumentPosition2["DISCONNECTED"] = 1] = "DISCONNECTED";
  DocumentPosition2[DocumentPosition2["PRECEDING"] = 2] = "PRECEDING";
  DocumentPosition2[DocumentPosition2["FOLLOWING"] = 4] = "FOLLOWING";
  DocumentPosition2[DocumentPosition2["CONTAINS"] = 8] = "CONTAINS";
  DocumentPosition2[DocumentPosition2["CONTAINED_BY"] = 16] = "CONTAINED_BY";
})(DocumentPosition || (DocumentPosition = {}));
function compareDocumentPosition(nodeA, nodeB) {
  const aParents = [];
  const bParents = [];
  if (nodeA === nodeB) return 0;
  let current = hasChildren(nodeA) ? nodeA : nodeA.parent;
  while (current) {
    aParents.unshift(current);
    current = current.parent;
  }
  current = hasChildren(nodeB) ? nodeB : nodeB.parent;
  while (current) {
    bParents.unshift(current);
    current = current.parent;
  }
  const maxIdx = Math.min(aParents.length, bParents.length);
  let idx = 0;
  while (idx < maxIdx && aParents[idx] === bParents[idx]) idx++;
  if (idx === 0) return DocumentPosition.DISCONNECTED;
  const sharedParent = aParents[idx - 1];
  const siblings = sharedParent.children;
  const aSibling = aParents[idx];
  const bSibling = bParents[idx];
  if (siblings.indexOf(aSibling) > siblings.indexOf(bSibling)) {
    if (sharedParent === nodeB) return DocumentPosition.FOLLOWING | DocumentPosition.CONTAINED_BY;
    return DocumentPosition.FOLLOWING;
  }
  if (sharedParent === nodeA) return DocumentPosition.PRECEDING | DocumentPosition.CONTAINS;
  return DocumentPosition.PRECEDING;
}
function uniqueSort(nodes) {
  nodes = nodes.filter((node, i, arr) => !arr.includes(node, i + 1));
  nodes.sort((a, b) => {
    const relative = compareDocumentPosition(a, b);
    if (relative & DocumentPosition.PRECEDING) return -1;
    else if (relative & DocumentPosition.FOLLOWING) return 1;
    return 0;
  });
  return nodes;
}
function getFeed(doc) {
  const feedRoot = getOneElement(isValidFeed, doc);
  return !feedRoot ? null : feedRoot.name === "feed" ? getAtomFeed(feedRoot) : getRssFeed(feedRoot);
}
function getAtomFeed(feedRoot) {
  var _a;
  const childs = feedRoot.children;
  const feed = {
    type: "atom",
    items: getElementsByTagName("entry", childs).map((item) => {
      var _a2;
      const { children } = item;
      const entry = { media: getMediaElements(children) };
      addConditionally(entry, "id", "id", children);
      addConditionally(entry, "title", "title", children);
      const href2 = (_a2 = getOneElement("link", children)) === null || _a2 === void 0 ? void 0 : _a2.attribs["href"];
      if (href2) entry.link = href2;
      const description = fetch("summary", children) || fetch("content", children);
      if (description) entry.description = description;
      const pubDate = fetch("updated", children);
      if (pubDate) entry.pubDate = new Date(pubDate);
      return entry;
    })
  };
  addConditionally(feed, "id", "id", childs);
  addConditionally(feed, "title", "title", childs);
  const href = (_a = getOneElement("link", childs)) === null || _a === void 0 ? void 0 : _a.attribs["href"];
  if (href) feed.link = href;
  addConditionally(feed, "description", "subtitle", childs);
  const updated = fetch("updated", childs);
  if (updated) feed.updated = new Date(updated);
  addConditionally(feed, "author", "email", childs, true);
  return feed;
}
function getRssFeed(feedRoot) {
  var _a, _b;
  const childs = (_b = (_a = getOneElement("channel", feedRoot.children)) === null || _a === void 0 ? void 0 : _a.children) !== null && _b !== void 0 ? _b : [];
  const feed = {
    type: feedRoot.name.substr(0, 3),
    id: "",
    items: getElementsByTagName("item", feedRoot.children).map((item) => {
      const { children } = item;
      const entry = { media: getMediaElements(children) };
      addConditionally(entry, "id", "guid", children);
      addConditionally(entry, "title", "title", children);
      addConditionally(entry, "link", "link", children);
      addConditionally(entry, "description", "description", children);
      const pubDate = fetch("pubDate", children) || fetch("dc:date", children);
      if (pubDate) entry.pubDate = new Date(pubDate);
      return entry;
    })
  };
  addConditionally(feed, "title", "title", childs);
  addConditionally(feed, "link", "link", childs);
  addConditionally(feed, "description", "description", childs);
  const updated = fetch("lastBuildDate", childs);
  if (updated) feed.updated = new Date(updated);
  addConditionally(feed, "author", "managingEditor", childs, true);
  return feed;
}
var MEDIA_KEYS_STRING = [
  "url",
  "type",
  "lang"
];
var MEDIA_KEYS_INT = [
  "fileSize",
  "bitrate",
  "framerate",
  "samplingrate",
  "channels",
  "duration",
  "height",
  "width"
];
function getMediaElements(where) {
  return getElementsByTagName("media:content", where).map((elem) => {
    const { attribs } = elem;
    const media = {
      medium: attribs["medium"],
      isDefault: !!attribs["isDefault"]
    };
    for (const attrib of MEDIA_KEYS_STRING) if (attribs[attrib]) media[attrib] = attribs[attrib];
    for (const attrib of MEDIA_KEYS_INT) if (attribs[attrib]) media[attrib] = parseInt(attribs[attrib], 10);
    if (attribs["expression"]) media.expression = attribs["expression"];
    return media;
  });
}
function getOneElement(tagName, node) {
  return getElementsByTagName(tagName, node, true, 1)[0];
}
function fetch(tagName, where, recurse = false) {
  return textContent(getElementsByTagName(tagName, where, recurse, 1)).trim();
}
function addConditionally(obj, prop, tagName, where, recurse = false) {
  const val = fetch(tagName, where, recurse);
  if (val) obj[prop] = val;
}
function isValidFeed(value) {
  return value === "rss" || value === "feed" || value === "rdf:RDF";
}
var esm_exports = /* @__PURE__ */ __exportAll({
  DocumentPosition: () => DocumentPosition,
  append: () => append,
  appendChild: () => appendChild,
  compareDocumentPosition: () => compareDocumentPosition,
  existsOne: () => existsOne$1,
  filter: () => filter,
  find: () => find,
  findAll: () => findAll$1,
  findOne: () => findOne$1,
  findOneChild: () => findOneChild,
  getAttributeValue: () => getAttributeValue$1,
  getChildren: () => getChildren$1,
  getElementById: () => getElementById,
  getElements: () => getElements,
  getElementsByClassName: () => getElementsByClassName,
  getElementsByTagName: () => getElementsByTagName,
  getElementsByTagType: () => getElementsByTagType,
  getFeed: () => getFeed,
  getInnerHTML: () => getInnerHTML,
  getName: () => getName$1,
  getOuterHTML: () => getOuterHTML,
  getParent: () => getParent$1,
  getSiblings: () => getSiblings$1,
  getText: () => getText$1,
  hasAttrib: () => hasAttrib$1,
  hasChildren: () => hasChildren,
  innerText: () => innerText,
  isCDATA: () => isCDATA,
  isComment: () => isComment,
  isDocument: () => isDocument,
  isTag: () => isTag$1,
  isText: () => isText,
  nextElementSibling: () => nextElementSibling,
  prepend: () => prepend,
  prependChild: () => prependChild,
  prevElementSibling: () => prevElementSibling,
  removeElement: () => removeElement,
  removeSubsets: () => removeSubsets$1,
  replaceElement: () => replaceElement,
  testElement: () => testElement,
  textContent: () => textContent,
  uniqueSort: () => uniqueSort
});
var require_boolbase = /* @__PURE__ */ __commonJSMin(((exports, module) => {
  module.exports = {
    trueFunc: function trueFunc() {
      return true;
    },
    falseFunc: function falseFunc() {
      return false;
    }
  };
}));
var require_types = /* @__PURE__ */ __commonJSMin(((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.AttributeAction = exports.IgnoreCaseMode = exports.SelectorType = void 0;
  (function(SelectorType) {
    SelectorType["Attribute"] = "attribute";
    SelectorType["Pseudo"] = "pseudo";
    SelectorType["PseudoElement"] = "pseudo-element";
    SelectorType["Tag"] = "tag";
    SelectorType["Universal"] = "universal";
    SelectorType["Adjacent"] = "adjacent";
    SelectorType["Child"] = "child";
    SelectorType["Descendant"] = "descendant";
    SelectorType["Parent"] = "parent";
    SelectorType["Sibling"] = "sibling";
    SelectorType["ColumnCombinator"] = "column-combinator";
  })(exports.SelectorType || (exports.SelectorType = {}));
  exports.IgnoreCaseMode = {
    Unknown: null,
    QuirksMode: "quirks",
    IgnoreCase: true,
    CaseSensitive: false
  };
  (function(AttributeAction) {
    AttributeAction["Any"] = "any";
    AttributeAction["Element"] = "element";
    AttributeAction["End"] = "end";
    AttributeAction["Equals"] = "equals";
    AttributeAction["Exists"] = "exists";
    AttributeAction["Hyphen"] = "hyphen";
    AttributeAction["Not"] = "not";
    AttributeAction["Start"] = "start";
  })(exports.AttributeAction || (exports.AttributeAction = {}));
}));
var require_parse = /* @__PURE__ */ __commonJSMin(((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.parse = exports.isTraversal = void 0;
  var types_1 = require_types();
  var reName = /^[^\\#]?(?:\\(?:[\da-f]{1,6}\s?|.)|[\w\-\u00b0-\uFFFF])+/;
  var reEscape = /\\([\da-f]{1,6}\s?|(\s)|.)/gi;
  var actionTypes = /* @__PURE__ */ new Map([
    [126, types_1.AttributeAction.Element],
    [94, types_1.AttributeAction.Start],
    [36, types_1.AttributeAction.End],
    [42, types_1.AttributeAction.Any],
    [33, types_1.AttributeAction.Not],
    [124, types_1.AttributeAction.Hyphen]
  ]);
  var unpackPseudos = /* @__PURE__ */ new Set([
    "has",
    "not",
    "matches",
    "is",
    "where",
    "host",
    "host-context"
  ]);
  function isTraversal2(selector) {
    switch (selector.type) {
      case types_1.SelectorType.Adjacent:
      case types_1.SelectorType.Child:
      case types_1.SelectorType.Descendant:
      case types_1.SelectorType.Parent:
      case types_1.SelectorType.Sibling:
      case types_1.SelectorType.ColumnCombinator:
        return true;
      default:
        return false;
    }
  }
  exports.isTraversal = isTraversal2;
  var stripQuotesFromPseudos = /* @__PURE__ */ new Set(["contains", "icontains"]);
  function funescape(_, escaped, escapedWhitespace) {
    var high = parseInt(escaped, 16) - 65536;
    return high !== high || escapedWhitespace ? escaped : high < 0 ? String.fromCharCode(high + 65536) : String.fromCharCode(high >> 10 | 55296, high & 1023 | 56320);
  }
  function unescapeCSS(str) {
    return str.replace(reEscape, funescape);
  }
  function isQuote(c) {
    return c === 39 || c === 34;
  }
  function isWhitespace3(c) {
    return c === 32 || c === 9 || c === 10 || c === 12 || c === 13;
  }
  function parse2(selector) {
    var subselects2 = [];
    var endIndex = parseSelector2(subselects2, "".concat(selector), 0);
    if (endIndex < selector.length) throw new Error("Unmatched selector: ".concat(selector.slice(endIndex)));
    return subselects2;
  }
  exports.parse = parse2;
  function parseSelector2(subselects2, selector, selectorIndex) {
    var tokens = [];
    function getName2(offset) {
      var match = selector.slice(selectorIndex + offset).match(reName);
      if (!match) throw new Error("Expected name, found ".concat(selector.slice(selectorIndex)));
      var name = match[0];
      selectorIndex += offset + name.length;
      return unescapeCSS(name);
    }
    function stripWhitespace(offset) {
      selectorIndex += offset;
      while (selectorIndex < selector.length && isWhitespace3(selector.charCodeAt(selectorIndex))) selectorIndex++;
    }
    function readValueWithParenthesis() {
      selectorIndex += 1;
      var start = selectorIndex;
      var counter = 1;
      for (; counter > 0 && selectorIndex < selector.length; selectorIndex++) if (selector.charCodeAt(selectorIndex) === 40 && !isEscaped(selectorIndex)) counter++;
      else if (selector.charCodeAt(selectorIndex) === 41 && !isEscaped(selectorIndex)) counter--;
      if (counter) throw new Error("Parenthesis not matched");
      return unescapeCSS(selector.slice(start, selectorIndex - 1));
    }
    function isEscaped(pos) {
      var slashCount = 0;
      while (selector.charCodeAt(--pos) === 92) slashCount++;
      return (slashCount & 1) === 1;
    }
    function ensureNotTraversal() {
      if (tokens.length > 0 && isTraversal2(tokens[tokens.length - 1])) throw new Error("Did not expect successive traversals.");
    }
    function addTraversal(type) {
      if (tokens.length > 0 && tokens[tokens.length - 1].type === types_1.SelectorType.Descendant) {
        tokens[tokens.length - 1].type = type;
        return;
      }
      ensureNotTraversal();
      tokens.push({ type });
    }
    function addSpecialAttribute(name, action2) {
      tokens.push({
        type: types_1.SelectorType.Attribute,
        name,
        action: action2,
        value: getName2(1),
        namespace: null,
        ignoreCase: "quirks"
      });
    }
    function finalizeSubselector() {
      if (tokens.length && tokens[tokens.length - 1].type === types_1.SelectorType.Descendant) tokens.pop();
      if (tokens.length === 0) throw new Error("Empty sub-selector");
      subselects2.push(tokens);
    }
    stripWhitespace(0);
    if (selector.length === selectorIndex) return selectorIndex;
    loop: while (selectorIndex < selector.length) {
      var firstChar = selector.charCodeAt(selectorIndex);
      switch (firstChar) {
        case 32:
        case 9:
        case 10:
        case 12:
        case 13:
          if (tokens.length === 0 || tokens[0].type !== types_1.SelectorType.Descendant) {
            ensureNotTraversal();
            tokens.push({ type: types_1.SelectorType.Descendant });
          }
          stripWhitespace(1);
          break;
        case 62:
          addTraversal(types_1.SelectorType.Child);
          stripWhitespace(1);
          break;
        case 60:
          addTraversal(types_1.SelectorType.Parent);
          stripWhitespace(1);
          break;
        case 126:
          addTraversal(types_1.SelectorType.Sibling);
          stripWhitespace(1);
          break;
        case 43:
          addTraversal(types_1.SelectorType.Adjacent);
          stripWhitespace(1);
          break;
        case 46:
          addSpecialAttribute("class", types_1.AttributeAction.Element);
          break;
        case 35:
          addSpecialAttribute("id", types_1.AttributeAction.Equals);
          break;
        case 91:
          stripWhitespace(1);
          var name_1 = void 0;
          var namespace = null;
          if (selector.charCodeAt(selectorIndex) === 124) name_1 = getName2(1);
          else if (selector.startsWith("*|", selectorIndex)) {
            namespace = "*";
            name_1 = getName2(2);
          } else {
            name_1 = getName2(0);
            if (selector.charCodeAt(selectorIndex) === 124 && selector.charCodeAt(selectorIndex + 1) !== 61) {
              namespace = name_1;
              name_1 = getName2(1);
            }
          }
          stripWhitespace(0);
          var action = types_1.AttributeAction.Exists;
          var possibleAction = actionTypes.get(selector.charCodeAt(selectorIndex));
          if (possibleAction) {
            action = possibleAction;
            if (selector.charCodeAt(selectorIndex + 1) !== 61) throw new Error("Expected `=`");
            stripWhitespace(2);
          } else if (selector.charCodeAt(selectorIndex) === 61) {
            action = types_1.AttributeAction.Equals;
            stripWhitespace(1);
          }
          var value = "";
          var ignoreCase = null;
          if (action !== "exists") {
            if (isQuote(selector.charCodeAt(selectorIndex))) {
              var quote = selector.charCodeAt(selectorIndex);
              var sectionEnd = selectorIndex + 1;
              while (sectionEnd < selector.length && (selector.charCodeAt(sectionEnd) !== quote || isEscaped(sectionEnd))) sectionEnd += 1;
              if (selector.charCodeAt(sectionEnd) !== quote) throw new Error("Attribute value didn't end");
              value = unescapeCSS(selector.slice(selectorIndex + 1, sectionEnd));
              selectorIndex = sectionEnd + 1;
            } else {
              var valueStart = selectorIndex;
              while (selectorIndex < selector.length && (!isWhitespace3(selector.charCodeAt(selectorIndex)) && selector.charCodeAt(selectorIndex) !== 93 || isEscaped(selectorIndex))) selectorIndex += 1;
              value = unescapeCSS(selector.slice(valueStart, selectorIndex));
            }
            stripWhitespace(0);
            var forceIgnore = selector.charCodeAt(selectorIndex) | 32;
            if (forceIgnore === 115) {
              ignoreCase = false;
              stripWhitespace(1);
            } else if (forceIgnore === 105) {
              ignoreCase = true;
              stripWhitespace(1);
            }
          }
          if (selector.charCodeAt(selectorIndex) !== 93) throw new Error("Attribute selector didn't terminate");
          selectorIndex += 1;
          var attributeSelector = {
            type: types_1.SelectorType.Attribute,
            name: name_1,
            action,
            value,
            namespace,
            ignoreCase
          };
          tokens.push(attributeSelector);
          break;
        case 58:
          if (selector.charCodeAt(selectorIndex + 1) === 58) {
            tokens.push({
              type: types_1.SelectorType.PseudoElement,
              name: getName2(2).toLowerCase(),
              data: selector.charCodeAt(selectorIndex) === 40 ? readValueWithParenthesis() : null
            });
            continue;
          }
          var name_2 = getName2(1).toLowerCase();
          var data = null;
          if (selector.charCodeAt(selectorIndex) === 40) {
            if (unpackPseudos.has(name_2)) {
              if (isQuote(selector.charCodeAt(selectorIndex + 1))) throw new Error("Pseudo-selector ".concat(name_2, " cannot be quoted"));
              data = [];
              selectorIndex = parseSelector2(data, selector, selectorIndex + 1);
              if (selector.charCodeAt(selectorIndex) !== 41) throw new Error("Missing closing parenthesis in :".concat(name_2, " (").concat(selector, ")"));
              selectorIndex += 1;
            } else {
              data = readValueWithParenthesis();
              if (stripQuotesFromPseudos.has(name_2)) {
                var quot = data.charCodeAt(0);
                if (quot === data.charCodeAt(data.length - 1) && isQuote(quot)) data = data.slice(1, -1);
              }
              data = unescapeCSS(data);
            }
          }
          tokens.push({
            type: types_1.SelectorType.Pseudo,
            name: name_2,
            data
          });
          break;
        case 44:
          finalizeSubselector();
          tokens = [];
          stripWhitespace(1);
          break;
        default:
          if (selector.startsWith("/*", selectorIndex)) {
            var endIndex = selector.indexOf("*/", selectorIndex + 2);
            if (endIndex < 0) throw new Error("Comment was not terminated");
            selectorIndex = endIndex + 2;
            if (tokens.length === 0) stripWhitespace(0);
            break;
          }
          var namespace = null;
          var name_3 = void 0;
          if (firstChar === 42) {
            selectorIndex += 1;
            name_3 = "*";
          } else if (firstChar === 124) {
            name_3 = "";
            if (selector.charCodeAt(selectorIndex + 1) === 124) {
              addTraversal(types_1.SelectorType.ColumnCombinator);
              stripWhitespace(2);
              break;
            }
          } else if (reName.test(selector.slice(selectorIndex))) name_3 = getName2(0);
          else break loop;
          if (selector.charCodeAt(selectorIndex) === 124 && selector.charCodeAt(selectorIndex + 1) !== 124) {
            namespace = name_3;
            if (selector.charCodeAt(selectorIndex + 1) === 42) {
              name_3 = "*";
              selectorIndex += 2;
            } else name_3 = getName2(1);
          }
          tokens.push(name_3 === "*" ? {
            type: types_1.SelectorType.Universal,
            namespace
          } : {
            type: types_1.SelectorType.Tag,
            name: name_3,
            namespace
          });
      }
    }
    finalizeSubselector();
    return selectorIndex;
  }
}));
var require_stringify = /* @__PURE__ */ __commonJSMin(((exports) => {
  var __spreadArray = exports && exports.__spreadArray || function(to, from, pack) {
    if (pack || arguments.length === 2) {
      for (var i = 0, l = from.length, ar; i < l; i++) if (ar || !(i in from)) {
        if (!ar) ar = Array.prototype.slice.call(from, 0, i);
        ar[i] = from[i];
      }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
  };
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.stringify = void 0;
  var types_1 = require_types();
  var attribValChars = ["\\", '"'];
  var pseudoValChars = __spreadArray(__spreadArray([], attribValChars, true), ["(", ")"], false);
  var charsToEscapeInAttributeValue = new Set(attribValChars.map(function(c) {
    return c.charCodeAt(0);
  }));
  var charsToEscapeInPseudoValue = new Set(pseudoValChars.map(function(c) {
    return c.charCodeAt(0);
  }));
  var charsToEscapeInName = new Set(__spreadArray(__spreadArray([], pseudoValChars, true), [
    "~",
    "^",
    "$",
    "*",
    "+",
    "!",
    "|",
    ":",
    "[",
    "]",
    " ",
    "."
  ], false).map(function(c) {
    return c.charCodeAt(0);
  }));
  function stringify(selector) {
    return selector.map(function(token) {
      return token.map(stringifyToken).join("");
    }).join(", ");
  }
  exports.stringify = stringify;
  function stringifyToken(token, index, arr) {
    switch (token.type) {
      case types_1.SelectorType.Child:
        return index === 0 ? "> " : " > ";
      case types_1.SelectorType.Parent:
        return index === 0 ? "< " : " < ";
      case types_1.SelectorType.Sibling:
        return index === 0 ? "~ " : " ~ ";
      case types_1.SelectorType.Adjacent:
        return index === 0 ? "+ " : " + ";
      case types_1.SelectorType.Descendant:
        return " ";
      case types_1.SelectorType.ColumnCombinator:
        return index === 0 ? "|| " : " || ";
      case types_1.SelectorType.Universal:
        return token.namespace === "*" && index + 1 < arr.length && "name" in arr[index + 1] ? "" : "".concat(getNamespace(token.namespace), "*");
      case types_1.SelectorType.Tag:
        return getNamespacedName(token);
      case types_1.SelectorType.PseudoElement:
        return "::".concat(escapeName(token.name, charsToEscapeInName)).concat(token.data === null ? "" : "(".concat(escapeName(token.data, charsToEscapeInPseudoValue), ")"));
      case types_1.SelectorType.Pseudo:
        return ":".concat(escapeName(token.name, charsToEscapeInName)).concat(token.data === null ? "" : "(".concat(typeof token.data === "string" ? escapeName(token.data, charsToEscapeInPseudoValue) : stringify(token.data), ")"));
      case types_1.SelectorType.Attribute:
        if (token.name === "id" && token.action === types_1.AttributeAction.Equals && token.ignoreCase === "quirks" && !token.namespace) return "#".concat(escapeName(token.value, charsToEscapeInName));
        if (token.name === "class" && token.action === types_1.AttributeAction.Element && token.ignoreCase === "quirks" && !token.namespace) return ".".concat(escapeName(token.value, charsToEscapeInName));
        var name_1 = getNamespacedName(token);
        if (token.action === types_1.AttributeAction.Exists) return "[".concat(name_1, "]");
        return "[".concat(name_1).concat(getActionValue(token.action), '="').concat(escapeName(token.value, charsToEscapeInAttributeValue), '"').concat(token.ignoreCase === null ? "" : token.ignoreCase ? " i" : " s", "]");
    }
  }
  function getActionValue(action) {
    switch (action) {
      case types_1.AttributeAction.Equals:
        return "";
      case types_1.AttributeAction.Element:
        return "~";
      case types_1.AttributeAction.Start:
        return "^";
      case types_1.AttributeAction.End:
        return "$";
      case types_1.AttributeAction.Any:
        return "*";
      case types_1.AttributeAction.Not:
        return "!";
      case types_1.AttributeAction.Hyphen:
        return "|";
      case types_1.AttributeAction.Exists:
        throw new Error("Shouldn't be here");
    }
  }
  function getNamespacedName(token) {
    return "".concat(getNamespace(token.namespace)).concat(escapeName(token.name, charsToEscapeInName));
  }
  function getNamespace(namespace) {
    return namespace !== null ? "".concat(namespace === "*" ? "*" : escapeName(namespace, charsToEscapeInName), "|") : "";
  }
  function escapeName(str, charsToEscape) {
    var lastIdx = 0;
    var ret = "";
    for (var i = 0; i < str.length; i++) if (charsToEscape.has(str.charCodeAt(i))) {
      ret += "".concat(str.slice(lastIdx, i), "\\").concat(str.charAt(i));
      lastIdx = i + 1;
    }
    return ret.length > 0 ? ret + str.slice(lastIdx) : str;
  }
}));
var require_commonjs = /* @__PURE__ */ __commonJSMin(((exports) => {
  var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
    if (k2 === void 0) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) desc = {
      enumerable: true,
      get: function() {
        return m[k];
      }
    };
    Object.defineProperty(o, k2, desc);
  }) : (function(o, m, k, k2) {
    if (k2 === void 0) k2 = k;
    o[k2] = m[k];
  }));
  var __exportStar = exports && exports.__exportStar || function(m, exports$1) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports$1, p)) __createBinding(exports$1, m, p);
  };
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.stringify = exports.parse = exports.isTraversal = void 0;
  __exportStar(require_types(), exports);
  var parse_1 = require_parse();
  Object.defineProperty(exports, "isTraversal", {
    enumerable: true,
    get: function() {
      return parse_1.isTraversal;
    }
  });
  Object.defineProperty(exports, "parse", {
    enumerable: true,
    get: function() {
      return parse_1.parse;
    }
  });
  var stringify_1 = require_stringify();
  Object.defineProperty(exports, "stringify", {
    enumerable: true,
    get: function() {
      return stringify_1.stringify;
    }
  });
}));
var import_boolbase = /* @__PURE__ */ __toESM(require_boolbase(), 1);
var import_commonjs = require_commonjs();
var procedure = /* @__PURE__ */ new Map([
  [import_commonjs.SelectorType.Universal, 50],
  [import_commonjs.SelectorType.Tag, 30],
  [import_commonjs.SelectorType.Attribute, 1],
  [import_commonjs.SelectorType.Pseudo, 0]
]);
function isTraversal(token) {
  return !procedure.has(token.type);
}
var attributes = /* @__PURE__ */ new Map([
  [import_commonjs.AttributeAction.Exists, 10],
  [import_commonjs.AttributeAction.Equals, 8],
  [import_commonjs.AttributeAction.Not, 7],
  [import_commonjs.AttributeAction.Start, 6],
  [import_commonjs.AttributeAction.End, 6],
  [import_commonjs.AttributeAction.Any, 5]
]);
function sortByProcedure(arr) {
  const procs = arr.map(getProcedure);
  for (let i = 1; i < arr.length; i++) {
    const procNew = procs[i];
    if (procNew < 0) continue;
    for (let j = i - 1; j >= 0 && procNew < procs[j]; j--) {
      const token = arr[j + 1];
      arr[j + 1] = arr[j];
      arr[j] = token;
      procs[j + 1] = procs[j];
      procs[j] = procNew;
    }
  }
}
function getProcedure(token) {
  var _a, _b;
  let proc = (_a = procedure.get(token.type)) !== null && _a !== void 0 ? _a : -1;
  if (token.type === import_commonjs.SelectorType.Attribute) {
    proc = (_b = attributes.get(token.action)) !== null && _b !== void 0 ? _b : 4;
    if (token.action === import_commonjs.AttributeAction.Equals && token.name === "id") proc = 9;
    if (token.ignoreCase) proc >>= 1;
  } else if (token.type === import_commonjs.SelectorType.Pseudo) {
    if (!token.data) proc = 3;
    else if (token.name === "has" || token.name === "contains") proc = 0;
    else if (Array.isArray(token.data)) {
      proc = Math.min(...token.data.map((d) => Math.min(...d.map(getProcedure))));
      if (proc < 0) proc = 0;
    } else proc = 2;
  }
  return proc;
}
var reChars = /[-[\]{}()*+?.,\\^$|#\s]/g;
function escapeRegex(value) {
  return value.replace(reChars, "\\$&");
}
var caseInsensitiveAttributes = /* @__PURE__ */ new Set([
  "accept",
  "accept-charset",
  "align",
  "alink",
  "axis",
  "bgcolor",
  "charset",
  "checked",
  "clear",
  "codetype",
  "color",
  "compact",
  "declare",
  "defer",
  "dir",
  "direction",
  "disabled",
  "enctype",
  "face",
  "frame",
  "hreflang",
  "http-equiv",
  "lang",
  "language",
  "link",
  "media",
  "method",
  "multiple",
  "nohref",
  "noresize",
  "noshade",
  "nowrap",
  "readonly",
  "rel",
  "rev",
  "rules",
  "scope",
  "scrolling",
  "selected",
  "shape",
  "target",
  "text",
  "type",
  "valign",
  "valuetype",
  "vlink"
]);
function shouldIgnoreCase(selector, options) {
  return typeof selector.ignoreCase === "boolean" ? selector.ignoreCase : selector.ignoreCase === "quirks" ? !!options.quirksMode : !options.xmlMode && caseInsensitiveAttributes.has(selector.name);
}
var attributeRules = {
  equals(next, data, options) {
    const { adapter } = options;
    const { name } = data;
    let { value } = data;
    if (shouldIgnoreCase(data, options)) {
      value = value.toLowerCase();
      return (elem) => {
        const attr = adapter.getAttributeValue(elem, name);
        return attr != null && attr.length === value.length && attr.toLowerCase() === value && next(elem);
      };
    }
    return (elem) => adapter.getAttributeValue(elem, name) === value && next(elem);
  },
  hyphen(next, data, options) {
    const { adapter } = options;
    const { name } = data;
    let { value } = data;
    const len = value.length;
    if (shouldIgnoreCase(data, options)) {
      value = value.toLowerCase();
      return function hyphenIC(elem) {
        const attr = adapter.getAttributeValue(elem, name);
        return attr != null && (attr.length === len || attr.charAt(len) === "-") && attr.substr(0, len).toLowerCase() === value && next(elem);
      };
    }
    return function hyphen(elem) {
      const attr = adapter.getAttributeValue(elem, name);
      return attr != null && (attr.length === len || attr.charAt(len) === "-") && attr.substr(0, len) === value && next(elem);
    };
  },
  element(next, data, options) {
    const { adapter } = options;
    const { name, value } = data;
    if (/\s/.test(value)) return import_boolbase.default.falseFunc;
    const regex = new RegExp(`(?:^|\\s)${escapeRegex(value)}(?:$|\\s)`, shouldIgnoreCase(data, options) ? "i" : "");
    return function element(elem) {
      const attr = adapter.getAttributeValue(elem, name);
      return attr != null && attr.length >= value.length && regex.test(attr) && next(elem);
    };
  },
  exists(next, { name }, { adapter }) {
    return (elem) => adapter.hasAttrib(elem, name) && next(elem);
  },
  start(next, data, options) {
    const { adapter } = options;
    const { name } = data;
    let { value } = data;
    const len = value.length;
    if (len === 0) return import_boolbase.default.falseFunc;
    if (shouldIgnoreCase(data, options)) {
      value = value.toLowerCase();
      return (elem) => {
        const attr = adapter.getAttributeValue(elem, name);
        return attr != null && attr.length >= len && attr.substr(0, len).toLowerCase() === value && next(elem);
      };
    }
    return (elem) => {
      var _a;
      return !!((_a = adapter.getAttributeValue(elem, name)) === null || _a === void 0 ? void 0 : _a.startsWith(value)) && next(elem);
    };
  },
  end(next, data, options) {
    const { adapter } = options;
    const { name } = data;
    let { value } = data;
    const len = -value.length;
    if (len === 0) return import_boolbase.default.falseFunc;
    if (shouldIgnoreCase(data, options)) {
      value = value.toLowerCase();
      return (elem) => {
        var _a;
        return ((_a = adapter.getAttributeValue(elem, name)) === null || _a === void 0 ? void 0 : _a.substr(len).toLowerCase()) === value && next(elem);
      };
    }
    return (elem) => {
      var _a;
      return !!((_a = adapter.getAttributeValue(elem, name)) === null || _a === void 0 ? void 0 : _a.endsWith(value)) && next(elem);
    };
  },
  any(next, data, options) {
    const { adapter } = options;
    const { name, value } = data;
    if (value === "") return import_boolbase.default.falseFunc;
    if (shouldIgnoreCase(data, options)) {
      const regex = new RegExp(escapeRegex(value), "i");
      return function anyIC(elem) {
        const attr = adapter.getAttributeValue(elem, name);
        return attr != null && attr.length >= value.length && regex.test(attr) && next(elem);
      };
    }
    return (elem) => {
      var _a;
      return !!((_a = adapter.getAttributeValue(elem, name)) === null || _a === void 0 ? void 0 : _a.includes(value)) && next(elem);
    };
  },
  not(next, data, options) {
    const { adapter } = options;
    const { name } = data;
    let { value } = data;
    if (value === "") return (elem) => !!adapter.getAttributeValue(elem, name) && next(elem);
    else if (shouldIgnoreCase(data, options)) {
      value = value.toLowerCase();
      return (elem) => {
        const attr = adapter.getAttributeValue(elem, name);
        return (attr == null || attr.length !== value.length || attr.toLowerCase() !== value) && next(elem);
      };
    }
    return (elem) => adapter.getAttributeValue(elem, name) !== value && next(elem);
  }
};
var whitespace = /* @__PURE__ */ new Set([
  9,
  10,
  12,
  13,
  32
]);
var ZERO = "0".charCodeAt(0);
var NINE = "9".charCodeAt(0);
function parse$4(formula) {
  formula = formula.trim().toLowerCase();
  if (formula === "even") return [2, 0];
  else if (formula === "odd") return [2, 1];
  let idx = 0;
  let a = 0;
  let sign = readSign();
  let number2 = readNumber();
  if (idx < formula.length && formula.charAt(idx) === "n") {
    idx++;
    a = sign * (number2 !== null && number2 !== void 0 ? number2 : 1);
    skipWhitespace3();
    if (idx < formula.length) {
      sign = readSign();
      skipWhitespace3();
      number2 = readNumber();
    } else sign = number2 = 0;
  }
  if (number2 === null || idx < formula.length) throw new Error(`n-th rule couldn't be parsed ('${formula}')`);
  return [a, sign * number2];
  function readSign() {
    if (formula.charAt(idx) === "-") {
      idx++;
      return -1;
    }
    if (formula.charAt(idx) === "+") idx++;
    return 1;
  }
  function readNumber() {
    const start = idx;
    let value = 0;
    while (idx < formula.length && formula.charCodeAt(idx) >= ZERO && formula.charCodeAt(idx) <= NINE) {
      value = value * 10 + (formula.charCodeAt(idx) - ZERO);
      idx++;
    }
    return idx === start ? null : value;
  }
  function skipWhitespace3() {
    while (idx < formula.length && whitespace.has(formula.charCodeAt(idx))) idx++;
  }
}
function compile$2(parsed) {
  const a = parsed[0];
  const b = parsed[1] - 1;
  if (b < 0 && a <= 0) return import_boolbase.default.falseFunc;
  if (a === -1) return (index) => index <= b;
  if (a === 0) return (index) => index === b;
  if (a === 1) return b < 0 ? import_boolbase.default.trueFunc : (index) => index >= b;
  const absA = Math.abs(a);
  const bMod = (b % absA + absA) % absA;
  return a > 1 ? (index) => index >= b && index % absA === bMod : (index) => index <= b && index % absA === bMod;
}
function nthCheck(formula) {
  return compile$2(parse$4(formula));
}
function getChildFunc(next, adapter) {
  return (elem) => {
    const parent = adapter.getParent(elem);
    return parent != null && adapter.isTag(parent) && next(elem);
  };
}
var filters = {
  contains(next, text, { adapter }) {
    return function contains(elem) {
      return next(elem) && adapter.getText(elem).includes(text);
    };
  },
  icontains(next, text, { adapter }) {
    const itext = text.toLowerCase();
    return function icontains(elem) {
      return next(elem) && adapter.getText(elem).toLowerCase().includes(itext);
    };
  },
  "nth-child"(next, rule, { adapter, equals }) {
    const func = nthCheck(rule);
    if (func === import_boolbase.default.falseFunc) return import_boolbase.default.falseFunc;
    if (func === import_boolbase.default.trueFunc) return getChildFunc(next, adapter);
    return function nthChild(elem) {
      const siblings = adapter.getSiblings(elem);
      let pos = 0;
      for (let i = 0; i < siblings.length; i++) {
        if (equals(elem, siblings[i])) break;
        if (adapter.isTag(siblings[i])) pos++;
      }
      return func(pos) && next(elem);
    };
  },
  "nth-last-child"(next, rule, { adapter, equals }) {
    const func = nthCheck(rule);
    if (func === import_boolbase.default.falseFunc) return import_boolbase.default.falseFunc;
    if (func === import_boolbase.default.trueFunc) return getChildFunc(next, adapter);
    return function nthLastChild(elem) {
      const siblings = adapter.getSiblings(elem);
      let pos = 0;
      for (let i = siblings.length - 1; i >= 0; i--) {
        if (equals(elem, siblings[i])) break;
        if (adapter.isTag(siblings[i])) pos++;
      }
      return func(pos) && next(elem);
    };
  },
  "nth-of-type"(next, rule, { adapter, equals }) {
    const func = nthCheck(rule);
    if (func === import_boolbase.default.falseFunc) return import_boolbase.default.falseFunc;
    if (func === import_boolbase.default.trueFunc) return getChildFunc(next, adapter);
    return function nthOfType(elem) {
      const siblings = adapter.getSiblings(elem);
      let pos = 0;
      for (let i = 0; i < siblings.length; i++) {
        const currentSibling = siblings[i];
        if (equals(elem, currentSibling)) break;
        if (adapter.isTag(currentSibling) && adapter.getName(currentSibling) === adapter.getName(elem)) pos++;
      }
      return func(pos) && next(elem);
    };
  },
  "nth-last-of-type"(next, rule, { adapter, equals }) {
    const func = nthCheck(rule);
    if (func === import_boolbase.default.falseFunc) return import_boolbase.default.falseFunc;
    if (func === import_boolbase.default.trueFunc) return getChildFunc(next, adapter);
    return function nthLastOfType(elem) {
      const siblings = adapter.getSiblings(elem);
      let pos = 0;
      for (let i = siblings.length - 1; i >= 0; i--) {
        const currentSibling = siblings[i];
        if (equals(elem, currentSibling)) break;
        if (adapter.isTag(currentSibling) && adapter.getName(currentSibling) === adapter.getName(elem)) pos++;
      }
      return func(pos) && next(elem);
    };
  },
  root(next, _rule, { adapter }) {
    return (elem) => {
      const parent = adapter.getParent(elem);
      return (parent == null || !adapter.isTag(parent)) && next(elem);
    };
  },
  scope(next, rule, options, context) {
    const { equals } = options;
    if (!context || context.length === 0) return filters["root"](next, rule, options);
    if (context.length === 1) return (elem) => equals(context[0], elem) && next(elem);
    return (elem) => context.includes(elem) && next(elem);
  },
  hover: dynamicStatePseudo("isHovered"),
  visited: dynamicStatePseudo("isVisited"),
  active: dynamicStatePseudo("isActive")
};
function dynamicStatePseudo(name) {
  return function dynamicPseudo(next, _rule, { adapter }) {
    const func = adapter[name];
    if (typeof func !== "function") return import_boolbase.default.falseFunc;
    return function active(elem) {
      return func(elem) && next(elem);
    };
  };
}
var pseudos = {
  empty(elem, { adapter }) {
    return !adapter.getChildren(elem).some((elem2) => adapter.isTag(elem2) || adapter.getText(elem2) !== "");
  },
  "first-child"(elem, { adapter, equals }) {
    if (adapter.prevElementSibling) return adapter.prevElementSibling(elem) == null;
    const firstChild = adapter.getSiblings(elem).find((elem2) => adapter.isTag(elem2));
    return firstChild != null && equals(elem, firstChild);
  },
  "last-child"(elem, { adapter, equals }) {
    const siblings = adapter.getSiblings(elem);
    for (let i = siblings.length - 1; i >= 0; i--) {
      if (equals(elem, siblings[i])) return true;
      if (adapter.isTag(siblings[i])) break;
    }
    return false;
  },
  "first-of-type"(elem, { adapter, equals }) {
    const siblings = adapter.getSiblings(elem);
    const elemName = adapter.getName(elem);
    for (let i = 0; i < siblings.length; i++) {
      const currentSibling = siblings[i];
      if (equals(elem, currentSibling)) return true;
      if (adapter.isTag(currentSibling) && adapter.getName(currentSibling) === elemName) break;
    }
    return false;
  },
  "last-of-type"(elem, { adapter, equals }) {
    const siblings = adapter.getSiblings(elem);
    const elemName = adapter.getName(elem);
    for (let i = siblings.length - 1; i >= 0; i--) {
      const currentSibling = siblings[i];
      if (equals(elem, currentSibling)) return true;
      if (adapter.isTag(currentSibling) && adapter.getName(currentSibling) === elemName) break;
    }
    return false;
  },
  "only-of-type"(elem, { adapter, equals }) {
    const elemName = adapter.getName(elem);
    return adapter.getSiblings(elem).every((sibling) => equals(elem, sibling) || !adapter.isTag(sibling) || adapter.getName(sibling) !== elemName);
  },
  "only-child"(elem, { adapter, equals }) {
    return adapter.getSiblings(elem).every((sibling) => equals(elem, sibling) || !adapter.isTag(sibling));
  }
};
function verifyPseudoArgs(func, name, subselect, argIndex) {
  if (subselect === null) {
    if (func.length > argIndex) throw new Error(`Pseudo-class :${name} requires an argument`);
  } else if (func.length === argIndex) throw new Error(`Pseudo-class :${name} doesn't have any arguments`);
}
var aliases = {
  "any-link": ":is(a, area, link)[href]",
  link: ":any-link:not(:visited)",
  disabled: `:is(
        :is(button, input, select, textarea, optgroup, option)[disabled],
        optgroup[disabled] > option,
        fieldset[disabled]:not(fieldset[disabled] legend:first-of-type *)
    )`,
  enabled: ":not(:disabled)",
  checked: ":is(:is(input[type=radio], input[type=checkbox])[checked], option:selected)",
  required: ":is(input, select, textarea)[required]",
  optional: ":is(input, select, textarea):not([required])",
  selected: "option:is([selected], select:not([multiple]):not(:has(> option[selected])) > :first-of-type)",
  checkbox: "[type=checkbox]",
  file: "[type=file]",
  password: "[type=password]",
  radio: "[type=radio]",
  reset: "[type=reset]",
  image: "[type=image]",
  submit: "[type=submit]",
  parent: ":not(:empty)",
  header: ":is(h1, h2, h3, h4, h5, h6)",
  button: ":is(button, input[type=button])",
  input: ":is(input, textarea, select, button)",
  text: "input:is(:not([type!='']), [type=text])"
};
var PLACEHOLDER_ELEMENT = {};
function ensureIsTag(next, adapter) {
  if (next === import_boolbase.default.falseFunc) return import_boolbase.default.falseFunc;
  return (elem) => adapter.isTag(elem) && next(elem);
}
function getNextSiblings(elem, adapter) {
  const siblings = adapter.getSiblings(elem);
  if (siblings.length <= 1) return [];
  const elemIndex = siblings.indexOf(elem);
  if (elemIndex < 0 || elemIndex === siblings.length - 1) return [];
  return siblings.slice(elemIndex + 1).filter(adapter.isTag);
}
function copyOptions(options) {
  return {
    xmlMode: !!options.xmlMode,
    lowerCaseAttributeNames: !!options.lowerCaseAttributeNames,
    lowerCaseTags: !!options.lowerCaseTags,
    quirksMode: !!options.quirksMode,
    cacheResults: !!options.cacheResults,
    pseudos: options.pseudos,
    adapter: options.adapter,
    equals: options.equals
  };
}
var is$1 = (next, token, options, context, compileToken2) => {
  const func = compileToken2(token, copyOptions(options), context);
  return func === import_boolbase.default.trueFunc ? next : func === import_boolbase.default.falseFunc ? import_boolbase.default.falseFunc : (elem) => func(elem) && next(elem);
};
var subselects = {
  is: is$1,
  /**
  * `:matches` and `:where` are aliases for `:is`.
  */
  matches: is$1,
  where: is$1,
  not(next, token, options, context, compileToken2) {
    const func = compileToken2(token, copyOptions(options), context);
    return func === import_boolbase.default.falseFunc ? next : func === import_boolbase.default.trueFunc ? import_boolbase.default.falseFunc : (elem) => !func(elem) && next(elem);
  },
  has(next, subselect, options, _context, compileToken2) {
    const { adapter } = options;
    const opts = copyOptions(options);
    opts.relativeSelector = true;
    const context = subselect.some((s) => s.some(isTraversal)) ? [PLACEHOLDER_ELEMENT] : void 0;
    const compiled = compileToken2(subselect, opts, context);
    if (compiled === import_boolbase.default.falseFunc) return import_boolbase.default.falseFunc;
    const hasElement = ensureIsTag(compiled, adapter);
    if (context && compiled !== import_boolbase.default.trueFunc) {
      const { shouldTestNextSiblings = false } = compiled;
      return (elem) => {
        if (!next(elem)) return false;
        context[0] = elem;
        const childs = adapter.getChildren(elem);
        const nextElements = shouldTestNextSiblings ? [...childs, ...getNextSiblings(elem, adapter)] : childs;
        return adapter.existsOne(hasElement, nextElements);
      };
    }
    return (elem) => next(elem) && adapter.existsOne(hasElement, adapter.getChildren(elem));
  }
};
function compilePseudoSelector(next, selector, options, context, compileToken2) {
  var _a;
  const { name, data } = selector;
  if (Array.isArray(data)) {
    if (!(name in subselects)) throw new Error(`Unknown pseudo-class :${name}(${data})`);
    return subselects[name](next, data, options, context, compileToken2);
  }
  const userPseudo = (_a = options.pseudos) === null || _a === void 0 ? void 0 : _a[name];
  const stringPseudo = typeof userPseudo === "string" ? userPseudo : aliases[name];
  if (typeof stringPseudo === "string") {
    if (data != null) throw new Error(`Pseudo ${name} doesn't have any arguments`);
    const alias = (0, import_commonjs.parse)(stringPseudo);
    return subselects["is"](next, alias, options, context, compileToken2);
  }
  if (typeof userPseudo === "function") {
    verifyPseudoArgs(userPseudo, name, data, 1);
    return (elem) => userPseudo(elem, data) && next(elem);
  }
  if (name in filters) return filters[name](next, data, options, context);
  if (name in pseudos) {
    const pseudo = pseudos[name];
    verifyPseudoArgs(pseudo, name, data, 2);
    return (elem) => pseudo(elem, options, data) && next(elem);
  }
  throw new Error(`Unknown pseudo-class :${name}`);
}
function getElementParent(node, adapter) {
  const parent = adapter.getParent(node);
  if (parent && adapter.isTag(parent)) return parent;
  return null;
}
function compileGeneralSelector(next, selector, options, context, compileToken2) {
  const { adapter, equals } = options;
  switch (selector.type) {
    case import_commonjs.SelectorType.PseudoElement:
      throw new Error("Pseudo-elements are not supported by css-select");
    case import_commonjs.SelectorType.ColumnCombinator:
      throw new Error("Column combinators are not yet supported by css-select");
    case import_commonjs.SelectorType.Attribute:
      if (selector.namespace != null) throw new Error("Namespaced attributes are not yet supported by css-select");
      if (!options.xmlMode || options.lowerCaseAttributeNames) selector.name = selector.name.toLowerCase();
      return attributeRules[selector.action](next, selector, options);
    case import_commonjs.SelectorType.Pseudo:
      return compilePseudoSelector(next, selector, options, context, compileToken2);
    case import_commonjs.SelectorType.Tag: {
      if (selector.namespace != null) throw new Error("Namespaced tag names are not yet supported by css-select");
      let { name } = selector;
      if (!options.xmlMode || options.lowerCaseTags) name = name.toLowerCase();
      return function tag(elem) {
        return adapter.getName(elem) === name && next(elem);
      };
    }
    case import_commonjs.SelectorType.Descendant: {
      if (options.cacheResults === false || typeof WeakSet === "undefined") return function descendant(elem) {
        let current = elem;
        while (current = getElementParent(current, adapter)) if (next(current)) return true;
        return false;
      };
      const isFalseCache = /* @__PURE__ */ new WeakSet();
      return function cachedDescendant(elem) {
        let current = elem;
        while (current = getElementParent(current, adapter)) if (!isFalseCache.has(current)) {
          if (adapter.isTag(current) && next(current)) return true;
          isFalseCache.add(current);
        }
        return false;
      };
    }
    case "_flexibleDescendant":
      return function flexibleDescendant(elem) {
        let current = elem;
        do
          if (next(current)) return true;
        while (current = getElementParent(current, adapter));
        return false;
      };
    case import_commonjs.SelectorType.Parent:
      return function parent(elem) {
        return adapter.getChildren(elem).some((elem2) => adapter.isTag(elem2) && next(elem2));
      };
    case import_commonjs.SelectorType.Child:
      return function child(elem) {
        const parent = adapter.getParent(elem);
        return parent != null && adapter.isTag(parent) && next(parent);
      };
    case import_commonjs.SelectorType.Sibling:
      return function sibling(elem) {
        const siblings = adapter.getSiblings(elem);
        for (let i = 0; i < siblings.length; i++) {
          const currentSibling = siblings[i];
          if (equals(elem, currentSibling)) break;
          if (adapter.isTag(currentSibling) && next(currentSibling)) return true;
        }
        return false;
      };
    case import_commonjs.SelectorType.Adjacent:
      if (adapter.prevElementSibling) return function adjacent(elem) {
        const previous = adapter.prevElementSibling(elem);
        return previous != null && next(previous);
      };
      return function adjacent(elem) {
        const siblings = adapter.getSiblings(elem);
        let lastElement;
        for (let i = 0; i < siblings.length; i++) {
          const currentSibling = siblings[i];
          if (equals(elem, currentSibling)) break;
          if (adapter.isTag(currentSibling)) lastElement = currentSibling;
        }
        return !!lastElement && next(lastElement);
      };
    case import_commonjs.SelectorType.Universal:
      if (selector.namespace != null && selector.namespace !== "*") throw new Error("Namespaced universal selectors are not yet supported by css-select");
      return next;
  }
}
function compile$1(selector, options, context) {
  return ensureIsTag(compileUnsafe(selector, options, context), options.adapter);
}
function compileUnsafe(selector, options, context) {
  return compileToken(typeof selector === "string" ? (0, import_commonjs.parse)(selector) : selector, options, context);
}
function includesScopePseudo(t) {
  return t.type === import_commonjs.SelectorType.Pseudo && (t.name === "scope" || Array.isArray(t.data) && t.data.some((data) => data.some(includesScopePseudo)));
}
var DESCENDANT_TOKEN = { type: import_commonjs.SelectorType.Descendant };
var FLEXIBLE_DESCENDANT_TOKEN = { type: "_flexibleDescendant" };
var SCOPE_TOKEN = {
  type: import_commonjs.SelectorType.Pseudo,
  name: "scope",
  data: null
};
function absolutize(token, { adapter }, context) {
  const hasContext = !!(context === null || context === void 0 ? void 0 : context.every((e) => {
    const parent = adapter.isTag(e) && adapter.getParent(e);
    return e === PLACEHOLDER_ELEMENT || parent && adapter.isTag(parent);
  }));
  for (const t of token) {
    if (t.length > 0 && isTraversal(t[0]) && t[0].type !== import_commonjs.SelectorType.Descendant) {
    } else if (hasContext && !t.some(includesScopePseudo)) t.unshift(DESCENDANT_TOKEN);
    else continue;
    t.unshift(SCOPE_TOKEN);
  }
}
function compileToken(token, options, context) {
  var _a;
  token.forEach(sortByProcedure);
  context = (_a = options.context) !== null && _a !== void 0 ? _a : context;
  const isArrayContext = Array.isArray(context);
  const finalContext = context && (Array.isArray(context) ? context : [context]);
  if (options.relativeSelector !== false) absolutize(token, options, finalContext);
  else if (token.some((t) => t.length > 0 && isTraversal(t[0]))) throw new Error("Relative selectors are not allowed when the `relativeSelector` option is disabled");
  let shouldTestNextSiblings = false;
  const query = token.map((rules) => {
    if (rules.length >= 2) {
      const [first, second] = rules;
      if (first.type !== import_commonjs.SelectorType.Pseudo || first.name !== "scope") {
      } else if (isArrayContext && second.type === import_commonjs.SelectorType.Descendant) rules[1] = FLEXIBLE_DESCENDANT_TOKEN;
      else if (second.type === import_commonjs.SelectorType.Adjacent || second.type === import_commonjs.SelectorType.Sibling) shouldTestNextSiblings = true;
    }
    return compileRules(rules, options, finalContext);
  }).reduce(reduceRules, import_boolbase.default.falseFunc);
  query.shouldTestNextSiblings = shouldTestNextSiblings;
  return query;
}
function compileRules(rules, options, context) {
  var _a;
  return rules.reduce((previous, rule) => previous === import_boolbase.default.falseFunc ? import_boolbase.default.falseFunc : compileGeneralSelector(previous, rule, options, context, compileToken), (_a = options.rootFunc) !== null && _a !== void 0 ? _a : import_boolbase.default.trueFunc);
}
function reduceRules(a, b) {
  if (b === import_boolbase.default.falseFunc || a === import_boolbase.default.trueFunc) return a;
  if (a === import_boolbase.default.falseFunc || b === import_boolbase.default.trueFunc) return b;
  return function combine(elem) {
    return a(elem) || b(elem);
  };
}
var defaultEquals = (a, b) => a === b;
var defaultOptions = {
  adapter: esm_exports,
  equals: defaultEquals
};
function convertOptionFormats(options) {
  var _a, _b, _c, _d;
  const opts = options !== null && options !== void 0 ? options : defaultOptions;
  (_a = opts.adapter) !== null && _a !== void 0 || (opts.adapter = esm_exports);
  (_b = opts.equals) !== null && _b !== void 0 || (opts.equals = (_d = (_c = opts.adapter) === null || _c === void 0 ? void 0 : _c.equals) !== null && _d !== void 0 ? _d : defaultEquals);
  return opts;
}
function getSelectorFunc(searchFunc) {
  return function select(query, elements, options) {
    const opts = convertOptionFormats(options);
    if (typeof query !== "function") query = compileUnsafe(query, opts, elements);
    const filteredElements = prepareContext(elements, opts.adapter, query.shouldTestNextSiblings);
    return searchFunc(query, filteredElements, opts);
  };
}
function prepareContext(elems, adapter, shouldTestNextSiblings = false) {
  if (shouldTestNextSiblings) elems = appendNextSiblings(elems, adapter);
  return Array.isArray(elems) ? adapter.removeSubsets(elems) : adapter.getChildren(elems);
}
function appendNextSiblings(elem, adapter) {
  const elems = Array.isArray(elem) ? elem.slice(0) : [elem];
  const elemsLength = elems.length;
  for (let i = 0; i < elemsLength; i++) {
    const nextSiblings = getNextSiblings(elems[i], adapter);
    elems.push(...nextSiblings);
  }
  return elems;
}
var selectAll = getSelectorFunc((query, elems, options) => query === import_boolbase.default.falseFunc || !elems || elems.length === 0 ? [] : options.adapter.findAll(query, elems));
var selectOne = getSelectorFunc((query, elems, options) => query === import_boolbase.default.falseFunc || !elems || elems.length === 0 ? null : options.adapter.findOne(query, elems));
function is(elem, query, options) {
  const opts = convertOptionFormats(options);
  return (typeof query === "function" ? query : compile$1(query, opts))(elem);
}
function arr_back(arr) {
  return arr[arr.length - 1];
}
function isTag(node) {
  return node && node.nodeType === 1;
}
function getAttributeValue(elem, name) {
  return isTag(elem) ? elem.getAttribute(name) : void 0;
}
function getName(elem) {
  return (elem && elem.rawTagName || "").toLowerCase();
}
function getChildren(node) {
  return node && node.childNodes;
}
function getParent(node) {
  return node ? node.parentNode : null;
}
function getText(node) {
  return node.text;
}
function removeSubsets(nodes) {
  let idx = nodes.length;
  let node;
  let ancestor;
  let replace;
  while (--idx > -1) {
    node = ancestor = nodes[idx];
    nodes[idx] = null;
    replace = true;
    while (ancestor) {
      if (nodes.indexOf(ancestor) > -1) {
        replace = false;
        nodes.splice(idx, 1);
        break;
      }
      ancestor = getParent(ancestor);
    }
    if (replace) nodes[idx] = node;
  }
  return nodes;
}
function existsOne(test, elems) {
  return elems.some((elem) => {
    return isTag(elem) ? test(elem) || existsOne(test, getChildren(elem)) : false;
  });
}
function getSiblings(node) {
  const parent = getParent(node);
  return parent ? getChildren(parent) : [];
}
function hasAttrib(elem, name) {
  return getAttributeValue(elem, name) !== void 0;
}
function findOne(test, elems) {
  let elem = null;
  for (let i = 0, l = elems === null || elems === void 0 ? void 0 : elems.length; i < l && !elem; i++) {
    const el = elems[i];
    if (test(el)) elem = el;
    else {
      const childs = getChildren(el);
      if (childs && childs.length > 0) elem = findOne(test, childs);
    }
  }
  return elem;
}
function findAll(test, nodes) {
  const result = [];
  const stack = [];
  for (let i = nodes.length - 1; i >= 0; i--) stack.push(nodes[i]);
  while (stack.length > 0) {
    const node = stack.pop();
    if (!isTag(node)) continue;
    if (test(node)) result.push(node);
    const childs = getChildren(node);
    if (childs) for (let i = childs.length - 1; i >= 0; i--) stack.push(childs[i]);
  }
  return result;
}
var matcher = {
  isTag,
  getAttributeValue,
  getName,
  getChildren,
  getParent,
  getText,
  removeSubsets,
  existsOne,
  getSiblings,
  hasAttrib,
  findOne,
  findAll
};
var VoidTag = class {
  constructor(addClosingSlash = false, tags) {
    this.addClosingSlash = addClosingSlash;
    if (Array.isArray(tags)) this.voidTags = tags.reduce((set, tag) => {
      return set.add(tag.toLowerCase()).add(tag.toUpperCase()).add(tag);
    }, /* @__PURE__ */ new Set());
    else this.voidTags = [
      "area",
      "base",
      "br",
      "col",
      "embed",
      "hr",
      "img",
      "input",
      "link",
      "meta",
      "param",
      "source",
      "track",
      "wbr"
    ].reduce((set, tag) => {
      return set.add(tag.toLowerCase()).add(tag.toUpperCase()).add(tag);
    }, /* @__PURE__ */ new Set());
  }
  formatNode(tag, attrs, innerHTML) {
    const addClosingSlash = this.addClosingSlash;
    const closingSpace = addClosingSlash && attrs && !attrs.endsWith(" ") ? " " : "";
    const closingSlash = addClosingSlash ? `${closingSpace}/` : "";
    return this.isVoidElement(tag.toLowerCase()) ? `<${tag}${attrs}${closingSlash}>` : `<${tag}${attrs}>${innerHTML}</${tag}>`;
  }
  isVoidElement(tag) {
    return this.voidTags.has(tag);
  }
};
var TextNode = class TextNode2 extends Node {
  clone() {
    return new TextNode2(this._rawText, null);
  }
  constructor(rawText, parentNode = null, range) {
    super(parentNode, range);
    this.nodeType = 3;
    this.rawTagName = "";
    this._rawText = rawText;
  }
  get rawText() {
    return this._rawText;
  }
  /**
  * Set rawText and invalidate trimmed caches
  */
  set rawText(text) {
    this._rawText = text;
    this._trimmedRawText = void 0;
    this._trimmedText = void 0;
  }
  /**
  * Returns raw text with all whitespace trimmed except single leading/trailing non-breaking space
  */
  get trimmedRawText() {
    if (this._trimmedRawText !== void 0) return this._trimmedRawText;
    this._trimmedRawText = trimText(this.rawText);
    return this._trimmedRawText;
  }
  /**
  * Returns text with all whitespace trimmed except single leading/trailing non-breaking space
  */
  get trimmedText() {
    if (this._trimmedText !== void 0) return this._trimmedText;
    this._trimmedText = trimText(this.text);
    return this._trimmedText;
  }
  /**
  * Get unescaped text value of current node and its children.
  * @return {string} text content
  */
  get text() {
    var _this$parentNode$rawT, _this$parentNode;
    if (/^(script|style)$/i.test((_this$parentNode$rawT = (_this$parentNode = this.parentNode) === null || _this$parentNode === void 0 ? void 0 : _this$parentNode.rawTagName) !== null && _this$parentNode$rawT !== void 0 ? _this$parentNode$rawT : "")) return this.rawText;
    return decodeHTML(this.rawText);
  }
  get textContent() {
    return this.text;
  }
  set textContent(val) {
    var _this$parentNode$rawT2, _this$parentNode2;
    this.rawText = /^(script|style)$/i.test((_this$parentNode$rawT2 = (_this$parentNode2 = this.parentNode) === null || _this$parentNode2 === void 0 ? void 0 : _this$parentNode2.rawTagName) !== null && _this$parentNode$rawT2 !== void 0 ? _this$parentNode$rawT2 : "") ? val : encode(val);
  }
  /**
  * Detect if the node contains only white space.
  * @return {boolean}
  */
  get isWhitespace() {
    return /^(\s|&nbsp;)*$/.test(this.rawText);
  }
  toString() {
    return this.rawText;
  }
};
function trimText(text) {
  let i = 0;
  let startPos;
  let endPos;
  while (i >= 0 && i < text.length) {
    if (/\S/.test(text[i])) {
      if (startPos === void 0) {
        startPos = i;
        i = text.length;
      } else {
        endPos = i;
        i = void 0;
      }
    }
    if (startPos === void 0) i++;
    else i--;
  }
  if (startPos === void 0) startPos = 0;
  if (endPos === void 0) endPos = text.length - 1;
  const hasLeadingSpace = startPos > 0 && /[^\S\r\n]/.test(text[startPos - 1]);
  const hasTrailingSpace = endPos < text.length - 1 && /[^\S\r\n]/.test(text[endPos + 1]);
  return (hasLeadingSpace ? " " : "") + text.slice(startPos, endPos + 1) + (hasTrailingSpace ? " " : "");
}
function decode(val) {
  return decodeHTML(val);
}
function isRawTextElement(el) {
  return /^(script|style)$/i.test(el.rawTagName);
}
function textOf(el) {
  if (isRawTextElement(el)) return el.rawText;
  if (/^br$/i.test(el.rawTagName)) return "\n";
  let text = "";
  let raw = "";
  for (const child of el.childNodes) if (child instanceof HTMLElement) {
    text += decode(raw) + textOf(child);
    raw = "";
  } else if (child.nodeType === 8) {
    text += decode(raw);
    raw = "";
  } else raw += child.rawText;
  return text + decode(raw);
}
var hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
function decodeAttribute(val) {
  return decodeHTMLAttribute(val);
}
var Htags = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hgroup"
];
var Dtags = [
  "details",
  "dialog",
  "dd",
  "div",
  "dt"
];
var Ftags = [
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form"
];
var tableTags = [
  "table",
  "td",
  "tr"
];
var htmlTags = [
  "address",
  "article",
  "aside",
  "blockquote",
  "br",
  "hr",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "ul"
];
var kBlockElements = /* @__PURE__ */ new Set();
function addToKBlockElement(...args) {
  const addToSet = (array2) => {
    for (let index = 0; index < array2.length; index++) {
      const element = array2[index];
      kBlockElements.add(element);
      kBlockElements.add(element.toUpperCase());
    }
  };
  for (const arg of args) addToSet(arg);
}
addToKBlockElement(Htags, Dtags, Ftags, tableTags, htmlTags);
var DOMTokenList = class {
  _validate(c) {
    if (/\s/.test(c)) throw new Error(`DOMException in DOMTokenList.add: The token '${c}' contains HTML space characters, which are not valid in tokens.`);
  }
  constructor(valuesInit = [], afterUpdate = () => null) {
    this._set = new Set(valuesInit);
    this._afterUpdate = afterUpdate;
  }
  add(c) {
    this._validate(c);
    this._set.add(c);
    this._afterUpdate(this);
  }
  /**
  * Replace c1 with c2, keeping its position. Adds c2 if c1 is not in the list.
  */
  replace(c1, c2) {
    this._validate(c2);
    if (this._set.has(c1) && c1 !== c2) {
      const values = Array.from(this._set);
      this._set.clear();
      for (const c of values) this._set.add(c === c1 ? c2 : c);
    } else this._set.add(c2);
    this._afterUpdate(this);
  }
  remove(c) {
    this._set.delete(c) && this._afterUpdate(this);
  }
  toggle(c) {
    this._validate(c);
    if (this._set.has(c)) this._set.delete(c);
    else this._set.add(c);
    this._afterUpdate(this);
  }
  contains(c) {
    return this._set.has(c);
  }
  get length() {
    return this._set.size;
  }
  values() {
    return this._set.values();
  }
  get value() {
    return Array.from(this._set.values());
  }
  toString() {
    return Array.from(this._set.values()).join(" ");
  }
  /**
  * Replace the tokens without notifying the element
  * @internal
  */
  _reset(values) {
    this._set = new Set(values);
  }
};
function splitClassNames(value) {
  return value.split(/\s+/).filter(Boolean);
}
var HTMLElement = class HTMLElement2 extends Node {
  /**
  * Quote attribute values
  * @param attr attribute value
  * @returns {string} quoted value
  */
  quoteAttribute(attr) {
    if (attr == null) return "null";
    return `"${attr.replace(/"/g, "&quot;")}"`;
  }
  /**
  * Creates an instance of HTMLElement.
  * @param keyAttrs	id and class attribute
  * @param [rawAttrs]	attributes in string
  *
  * @memberof HTMLElement
  */
  constructor(tagName, keyAttrs, rawAttrs = "", parentNode = null, range, voidTag = new VoidTag(), _parseOptions = {}) {
    super(parentNode, range);
    this.rawAttrs = rawAttrs;
    this.voidTag = voidTag;
    this._rawAttrsSeparator = " ";
    this.nodeType = 1;
    this.rawTagName = tagName;
    this.rawAttrs = rawAttrs || "";
    this._id = keyAttrs.id || "";
    this.childNodes = [];
    this._parseOptions = _parseOptions;
    this.classList = new DOMTokenList(keyAttrs.class ? splitClassNames(keyAttrs.class) : [], (classList) => this.setAttribute("class", classList.toString()));
    if (keyAttrs.id) {
      if (!rawAttrs) this.rawAttrs = `id="${keyAttrs.id}"`;
    }
    if (keyAttrs.class) {
      if (!rawAttrs) {
        const cls = `class="${this.classList.toString()}"`;
        if (this.rawAttrs) this.rawAttrs += ` ${cls}`;
        else this.rawAttrs = cls;
      }
    }
  }
  /**
  * Remove Child element from childNodes array
  * @param {HTMLElement} node     node to remove
  */
  removeChild(node) {
    this.childNodes = this.childNodes.filter((child) => {
      return child !== node;
    });
    return this;
  }
  /**
  * Exchanges given child with new child
  * @param {HTMLElement} oldNode     node to exchange
  * @param {HTMLElement} newNode     new node
  */
  exchangeChild(oldNode, newNode) {
    const children = this.childNodes;
    this.childNodes = children.map((child) => {
      if (child === oldNode) return newNode;
      return child;
    });
    return this;
  }
  get tagName() {
    return this.rawTagName ? this.rawTagName.toUpperCase() : this.rawTagName;
  }
  set tagName(newname) {
    this.rawTagName = newname.toLowerCase();
  }
  get localName() {
    return this.rawTagName.toLowerCase();
  }
  get isVoidElement() {
    return this.voidTag.isVoidElement(this.localName);
  }
  get id() {
    return this._id;
  }
  set id(newid) {
    this.setAttribute("id", newid);
  }
  /**
  * Get escpaed (as-it) text value of current node and its children.
  * @return {string} text content
  */
  get rawText() {
    if (/^br$/i.test(this.rawTagName)) return "\n";
    return this.childNodes.reduce((pre, cur) => {
      return pre += cur.rawText;
    }, "");
  }
  get textContent() {
    return textOf(this);
  }
  set textContent(val) {
    const content = [new TextNode(isRawTextElement(this) ? val : encode(val), this)];
    this.childNodes = content;
  }
  /**
  * Get unescaped text value of current node and its children.
  * @return {string} text content
  */
  get text() {
    return textOf(this);
  }
  /**
  * Get structured Text (with '\n' etc.)
  * @return {string} structured text
  */
  get structuredText() {
    let currentBlock = [];
    const blocks = [currentBlock];
    function dfs(node) {
      if (node.nodeType === 1) {
        if (kBlockElements.has(node.rawTagName)) {
          if (currentBlock.length > 0) blocks.push(currentBlock = []);
          node.childNodes.forEach(dfs);
          if (currentBlock.length > 0) blocks.push(currentBlock = []);
        } else node.childNodes.forEach(dfs);
      } else if (node.nodeType === 3) {
        if (node.isWhitespace) {
          if (currentBlock.length > 0) currentBlock.prependWhitespace = true;
        } else {
          let text = node.trimmedText;
          if (currentBlock.prependWhitespace) {
            text = ` ${text}`;
            currentBlock.prependWhitespace = false;
          }
          currentBlock.push(text);
        }
      }
    }
    dfs(this);
    return blocks.map((block) => {
      return block.join("").replace(/\s{2,}/g, " ").trim();
    }).join("\n").replace(/\s+$/, "");
  }
  toString() {
    return this.serialize([this]);
  }
  get innerHTML() {
    return this.serialize(this.childNodes);
  }
  serialize(nodes) {
    const out = [];
    const stack = [...nodes].reverse();
    while (stack.length > 0) {
      const item = stack.pop();
      if (typeof item === "string") out.push(item);
      else if (item instanceof HTMLElement2) {
        const tag = item.rawTagName;
        if (tag) {
          const rawAttrs = item.rawAttrs;
          const attrs = rawAttrs ? `${item._rawAttrsSeparator}${rawAttrs}` : "";
          if (item.voidTag.isVoidElement(tag.toLowerCase())) {
            out.push(item.voidTag.formatNode(tag, attrs, ""));
            continue;
          }
          out.push(`<${tag}${attrs}>`);
          stack.push(`</${tag}>`);
        }
        for (let i = item.childNodes.length - 1; i >= 0; i--) stack.push(item.childNodes[i]);
      } else out.push(item.toString());
    }
    return out.join("");
  }
  set innerHTML(content) {
    const r = parse$1(content, this._parseOptions);
    const nodes = r.childNodes.length ? r.childNodes : [new TextNode(content, this)];
    resetParent(nodes, this);
    resetParent(this.childNodes, null);
    this.childNodes = nodes;
  }
  set_content(content, options = {}) {
    if (content instanceof Node) content = [content];
    else if (typeof content == "string") {
      options = _objectSpread2(_objectSpread2({}, this._parseOptions), options);
      const r = parse$1(content, options);
      content = r.childNodes.length ? r.childNodes : [new TextNode(r.innerHTML, this)];
    }
    resetParent(this.childNodes, null);
    resetParent(content, this);
    this.childNodes = content;
    return this;
  }
  replaceWith(...nodes) {
    const parent = this.parentNode;
    const content = nodes.map((node) => {
      if (node instanceof Node) return [node];
      else if (typeof node == "string") {
        const r = parse$1(node, this._parseOptions);
        return r.childNodes.length ? r.childNodes : [new TextNode(node, this)];
      }
      return [];
    }).flat();
    const idx = parent.childNodes.findIndex((child) => {
      return child === this;
    });
    resetParent([this], null);
    parent.childNodes = [
      ...parent.childNodes.slice(0, idx),
      ...resetParent(content, parent),
      ...parent.childNodes.slice(idx + 1)
    ];
    return this;
  }
  get outerHTML() {
    return this.toString();
  }
  /**
  * Trim element from right (in block) after seeing pattern in a TextNode.
  * @param  {RegExp} pattern pattern to find
  * @return {HTMLElement}    reference to current node
  */
  trimRight(pattern) {
    for (let i = 0; i < this.childNodes.length; i++) {
      const childNode = this.childNodes[i];
      if (childNode.nodeType === 1) childNode.trimRight(pattern);
      else {
        const index = childNode.rawText.search(pattern);
        if (index > -1) {
          childNode.rawText = childNode.rawText.substr(0, index);
          this.childNodes.length = i + 1;
        }
      }
    }
    return this;
  }
  /**
  * Get DOM structure
  * @return {string} structure
  */
  get structure() {
    const res = [];
    let indention = 0;
    function write(str) {
      res.push("  ".repeat(indention) + str);
    }
    function dfs(node) {
      const idStr = node._id ? `#${node._id}` : "";
      const classStr = node.classList.length ? `.${node.classList.value.join(".")}` : "";
      write(`${node.rawTagName}${idStr}${classStr}`);
      indention++;
      node.childNodes.forEach((childNode) => {
        if (childNode.nodeType === 1) dfs(childNode);
        else if (childNode.nodeType === 3) {
          if (!childNode.isWhitespace) write("#text");
        }
      });
      indention--;
    }
    dfs(this);
    return res.join("\n");
  }
  /**
  * Remove whitespaces in this sub tree.
  * @return {HTMLElement} pointer to this
  */
  removeWhitespace() {
    let o = 0;
    this.childNodes.forEach((node) => {
      if (node.nodeType === 3) {
        if (node.isWhitespace) return;
        node.rawText = node.trimmedRawText;
      } else if (node.nodeType === 1) node.removeWhitespace();
      this.childNodes[o++] = node;
    });
    this.childNodes.length = o;
    const attrs = Object.keys(this.rawAttributes).map((key) => {
      const val = this.quoteAttribute(this.rawAttributes[key]);
      if (val === "null" || val === '""') return key;
      return `${key}=${val}`;
    }).join(" ");
    this.rawAttrs = attrs;
    this._rawAttrsSeparator = " ";
    delete this._rawAttrs;
    return this;
  }
  /**
  * Query CSS selector to find matching nodes.
  * @param  {string}         selector Simplified CSS selector
  * @return {HTMLElement[]}  matching elements
  */
  querySelectorAll(selector) {
    return selectAll(selector, this, {
      xmlMode: true,
      adapter: matcher
    });
  }
  /**
  * Query CSS Selector to find matching node.
  * @param  {string}         selector Simplified CSS selector
  * @return {(HTMLElement|null)}    matching node
  */
  querySelector(selector) {
    return selectOne(selector, this, {
      xmlMode: true,
      adapter: matcher
    });
  }
  /**
  * Tests whether the node matches a given CSS selector.
  * @param  {string}   selector Simplified CSS selector
  * @return {boolean}
  */
  matches(selector) {
    return is(this, selector, {
      xmlMode: true,
      adapter: matcher
    });
  }
  /**
  * find elements by their tagName
  * @param {string} tagName the tagName of the elements to select
  */
  getElementsByTagName(tagName) {
    const upperCasedTagName = tagName.toUpperCase();
    const re = [];
    const stack = [];
    let currentNodeReference = this;
    let index = 0;
    while (index !== void 0) {
      let child;
      do
        child = currentNodeReference.childNodes[index++];
      while (index < currentNodeReference.childNodes.length && child === void 0);
      if (child === void 0) {
        currentNodeReference = currentNodeReference.parentNode;
        index = stack.pop();
        continue;
      }
      if (child.nodeType === 1) {
        if (tagName === "*" || child.tagName === upperCasedTagName) re.push(child);
        if (child.childNodes.length > 0) {
          stack.push(index);
          currentNodeReference = child;
          index = 0;
        }
      }
    }
    return re;
  }
  /**
  * find element by it's id
  * @param {string} id the id of the element to select
  * @returns {HTMLElement | null} the element with the given id or null if not found
  */
  getElementById(id) {
    const stack = [];
    let currentNodeReference = this;
    let index = 0;
    while (index !== void 0) {
      let child;
      do
        child = currentNodeReference.childNodes[index++];
      while (index < currentNodeReference.childNodes.length && child === void 0);
      if (child === void 0) {
        currentNodeReference = currentNodeReference.parentNode;
        index = stack.pop();
        continue;
      }
      if (child.nodeType === 1) {
        if (child._id === id) return child;
        if (child.childNodes.length > 0) {
          stack.push(index);
          currentNodeReference = child;
          index = 0;
        }
      }
    }
    return null;
  }
  /**
  * traverses the Element and its parents (heading toward the document root) until it finds a node that matches the provided selector string. Will return itself or the matching ancestor. If no such element exists, it returns null.
  * @param selector a DOMString containing a selector list
  * @returns {HTMLElement | null} the element with the given id or null if not found
  */
  closest(selector) {
    const mapChild = /* @__PURE__ */ new Map();
    let el = this;
    let old = null;
    function findOne2(test, elems) {
      let elem = null;
      for (let i = 0, l = elems.length; i < l && !elem; i++) {
        const el2 = elems[i];
        if (test(el2)) elem = el2;
        else {
          const child = mapChild.get(el2);
          if (child) elem = findOne2(test, [child]);
        }
      }
      return elem;
    }
    while (el) {
      mapChild.set(el, old);
      old = el;
      el = el.parentNode;
    }
    el = this;
    while (el) {
      const e = selectOne(selector, el, {
        xmlMode: true,
        adapter: _objectSpread2(_objectSpread2({}, matcher), {}, {
          getChildren(node) {
            const child = mapChild.get(node);
            return child && [child];
          },
          getSiblings(node) {
            return [node];
          },
          findOne: findOne2,
          findAll() {
            return [];
          }
        })
      });
      if (e) return e;
      el = el.parentNode;
    }
    return null;
  }
  /**
  * Append a child node to childNodes
  * @param  {Node} node node to append
  * @return {Node}      node appended
  */
  appendChild(node) {
    this.append(node);
    return node;
  }
  /**
  * Get attributes
  * @access private
  * @return {Object} parsed and unescaped attributes
  */
  get attrs() {
    if (this._attrs) return this._attrs;
    this._attrs = {};
    const attrs = this.rawAttributes;
    for (const key in attrs) {
      const val = attrs[key] || "";
      this._attrs[key.toLowerCase()] = decodeAttribute(val);
    }
    return this._attrs;
  }
  get attributes() {
    const ret_attrs = {};
    const attrs = this.rawAttributes;
    for (const key in attrs) ret_attrs[key] = decodeAttribute(attrs[key] || "");
    return ret_attrs;
  }
  /**
  * Get escaped (as-is) attributes
  * @return {Object} parsed attributes
  */
  get rawAttributes() {
    if (this._rawAttrs) return this._rawAttrs;
    const attrs = {};
    if (this.rawAttrs) {
      const re = /([_a-zA-Z()[\]#@$.?:][a-zA-Z0-9-._:()[\]#]*)(?:\s*=\s*((?:'[^']*')|(?:"[^"]*")|\S+))?/g;
      let match;
      while (match = re.exec(this.rawAttrs)) {
        const key = match[1];
        if (key === "__proto__") continue;
        let val = match[2] || null;
        if (val && (val[0] === `'` || val[0] === `"`)) val = val.slice(1, val.length - 1);
        attrs[key] = hasOwn(attrs, key) && attrs[key] || val;
      }
    }
    this._rawAttrs = attrs;
    return attrs;
  }
  removeAttribute(key) {
    const k2 = key.toLowerCase();
    const attrs = this.rawAttributes;
    for (const k of Object.keys(attrs)) if (k.toLowerCase() === k2) delete attrs[k];
    if (this._attrs) delete this._attrs[k2];
    this._rawAttrsSeparator = " ";
    this.rawAttrs = Object.keys(attrs).map((name) => {
      const val = this.quoteAttribute(attrs[name]);
      if (val === "null" || val === '""') return name;
      return `${name}=${val}`;
    }).join(" ");
    if (k2 === "id") this._id = "";
    if (key.toLowerCase() === "class") this.syncClassList();
    return this;
  }
  /**
  * Rebuild classList from the current class attribute
  */
  syncClassList() {
    const attrs = this.rawAttributes;
    const key = Object.keys(attrs).find((k) => k.toLowerCase() === "class");
    const value = key ? decodeAttribute(attrs[key] || "") : "";
    this.classList._reset(splitClassNames(value));
  }
  hasAttribute(key) {
    return hasOwn(this.attrs, key.toLowerCase());
  }
  /**
  * Get an attribute
  * @return {string | undefined} value of the attribute; or undefined if not exist
  */
  getAttribute(key) {
    const k = key.toLowerCase();
    return hasOwn(this.attrs, k) ? this.attrs[k] : void 0;
  }
  /**
  * Set an attribute value to the HTMLElement
  * @param {string} key The attribute name
  * @param {string} value The value to set, or null / undefined to remove an attribute
  */
  setAttribute(key, value) {
    if (arguments.length < 2) throw new Error("Failed to execute 'setAttribute' on 'Element'");
    const k2 = key.toLowerCase();
    const attrs = this.rawAttributes;
    for (const k in attrs) if (k.toLowerCase() === k2) {
      key = k;
      break;
    }
    attrs[key] = String(value);
    if (this._attrs) this._attrs[k2] = decodeAttribute(attrs[key]);
    this._rawAttrsSeparator = " ";
    this.rawAttrs = Object.keys(attrs).map((name) => {
      const val = this.quoteAttribute(attrs[name]);
      if (val === "null" || val === '""') return name;
      return `${name}=${val}`;
    }).join(" ");
    if (k2 === "id") this._id = value;
    if (k2 === "class") this.syncClassList();
    return this;
  }
  /**
  * Replace all the attributes of the HTMLElement by the provided attributes
  * @param {Attributes} attributes the new attribute set
  */
  setAttributes(attributes2) {
    if (this._attrs) delete this._attrs;
    if (this._rawAttrs) delete this._rawAttrs;
    this._rawAttrsSeparator = " ";
    this.rawAttrs = Object.keys(attributes2).map((name) => {
      const val = attributes2[name];
      if (val === "null" || val === '""') return name;
      return `${name}=${this.quoteAttribute(String(val))}`;
    }).join(" ");
    if ("id" in attributes2) this._id = attributes2["id"];
    this.syncClassList();
    return this;
  }
  insertAdjacentHTML(where, html) {
    if (arguments.length < 2) throw new Error("2 arguments required");
    const p = parse$1(html, this._parseOptions);
    if (where === "afterend") this.after(...p.childNodes);
    else if (where === "afterbegin") this.prepend(...p.childNodes);
    else if (where === "beforeend") this.append(...p.childNodes);
    else if (where === "beforebegin") this.before(...p.childNodes);
    else throw new Error(`The value provided ('${where}') is not one of 'beforebegin', 'afterbegin', 'beforeend', or 'afterend'`);
    return this;
  }
  /** Prepend nodes or strings to this node's children. */
  prepend(...insertable) {
    const nodes = resolveInsertable(insertable);
    resetParent(nodes, this);
    this.childNodes.unshift(...nodes);
  }
  /** Append nodes or strings to this node's children. */
  append(...insertable) {
    const nodes = resolveInsertable(insertable);
    resetParent(nodes, this);
    this.childNodes.push(...nodes);
  }
  /** Insert nodes or strings before this node. */
  before(...insertable) {
    const nodes = resolveInsertable(insertable);
    const siblings = this.parentNode.childNodes;
    resetParent(nodes, this.parentNode);
    siblings.splice(siblings.indexOf(this), 0, ...nodes);
  }
  /** Insert nodes or strings after this node. */
  after(...insertable) {
    const nodes = resolveInsertable(insertable);
    const siblings = this.parentNode.childNodes;
    resetParent(nodes, this.parentNode);
    siblings.splice(siblings.indexOf(this) + 1, 0, ...nodes);
  }
  get nextSibling() {
    if (this.parentNode) {
      const children = this.parentNode.childNodes;
      let i = 0;
      while (i < children.length) {
        const child = children[i++];
        if (this === child) return children[i] || null;
      }
      return null;
    }
  }
  get nextElementSibling() {
    if (this.parentNode) {
      const children = this.parentNode.childNodes;
      let i = 0;
      let find2 = false;
      while (i < children.length) {
        const child = children[i++];
        if (find2) {
          if (child instanceof HTMLElement2) return child || null;
        } else if (this === child) find2 = true;
      }
      return null;
    }
  }
  get previousSibling() {
    if (this.parentNode) {
      const children = this.parentNode.childNodes;
      let i = children.length;
      while (i > 0) {
        const child = children[--i];
        if (this === child) return children[i - 1] || null;
      }
      return null;
    }
  }
  get previousElementSibling() {
    if (this.parentNode) {
      const children = this.parentNode.childNodes;
      let i = children.length;
      let find2 = false;
      while (i > 0) {
        const child = children[--i];
        if (find2) {
          if (child instanceof HTMLElement2) return child || null;
        } else if (this === child) find2 = true;
      }
      return null;
    }
  }
  /** Get all childNodes of type {@link HTMLElement}. */
  get children() {
    const children = [];
    for (const childNode of this.childNodes) if (childNode instanceof HTMLElement2) children.push(childNode);
    return children;
  }
  /**
  * Get the first child node.
  * @return The first child or undefined if none exists.
  */
  get firstChild() {
    return this.childNodes[0];
  }
  /**
  * Get the first child node of type {@link HTMLElement}.
  * @return The first child element or undefined if none exists.
  */
  get firstElementChild() {
    return this.children[0];
  }
  /**
  * Get the last child node.
  * @return The last child or undefined if none exists.
  */
  get lastChild() {
    return arr_back(this.childNodes);
  }
  /**
  * Get the last child node of type {@link HTMLElement}.
  * @return The last child element or undefined if none exists.
  */
  get lastElementChild() {
    return this.children[this.children.length - 1];
  }
  get childElementCount() {
    return this.children.length;
  }
  get classNames() {
    return this.classList.toString();
  }
  /** Clone this Node */
  clone() {
    return parse$1(this.toString(), this._parseOptions).firstChild;
  }
};
var kMarkupPattern = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][-.:0-9_a-zA-Z@\xB7\xC0-\xD6\xD8-\xF6\u00F8-\u03A1\u03A3-\u03D9\u03DB-\u03EF\u03F7-\u03FF\u0400-\u04FF\u0500-\u052F\u1D00-\u1D2B\u1D6B-\u1D77\u1D79-\u1D9A\u1E00-\u1E9B\u1F00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2126\u212A-\u212B\u2132\u214E\u2160-\u2188\u2C60-\u2C7F\uA722-\uA787\uA78B-\uA78E\uA790-\uA7AD\uA7B0-\uA7B7\uA7F7-\uA7FF\uAB30-\uAB5A\uAB5C-\uAB5F\uAB64-\uAB65\uFB00-\uFB06\uFB13-\uFB17\uFF21-\uFF3A\uFF41-\uFF5A\x37F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]*)((?:\s+[^>]*?(?:(?:'[^']*')|(?:"[^"]*"))?)*)\s*(\/?)>/gu;
var kMarkupPatternWithCDATA = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([a-zA-Z][-.:0-9_a-zA-Z@\xB7\xC0-\xD6\xD8-\xF6\u00F8-\u03A1\u03A3-\u03D9\u03DB-\u03EF\u03F7-\u03FF\u0400-\u04FF\u0500-\u052F\u1D00-\u1D2B\u1D6B-\u1D77\u1D79-\u1D9A\u1E00-\u1E9B\u1F00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2126\u212A-\u212B\u2132\u214E\u2160-\u2188\u2C60-\u2C7F\uA722-\uA787\uA78B-\uA78E\uA790-\uA7AD\uA7B0-\uA7B7\uA7F7-\uA7FF\uAB30-\uAB5A\uAB5C-\uAB5F\uAB64-\uAB65\uFB00-\uFB06\uFB13-\uFB17\uFF21-\uFF3A\uFF41-\uFF5A\x37F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]*)((?:\s+[^>]*?(?:(?:'[^']*')|(?:"[^"]*"))?)*)\s*(\/?)>/gu;
var kUnquotedAttributeValueAtEnd = /(?:^|\s)[^\s"'<>=\/]+\s*=\s*[^\s"'<>`]+$/;
var kIdOrClassPattern = /(?:^|\s)(?:id|class)\s*=/i;
var kAttributePattern = /([_a-zA-Z()[\]#@$.?:][a-zA-Z0-9-._:()[\]#]*)(?:\s*=\s*((?:'[^']*')|(?:"[^"]*")|\S+))?/g;
var kClosesParagraph = {
  address: true,
  article: true,
  aside: true,
  blockquote: true,
  details: true,
  dialog: true,
  div: true,
  dl: true,
  fieldset: true,
  figcaption: true,
  figure: true,
  footer: true,
  form: true,
  h1: true,
  h2: true,
  h3: true,
  h4: true,
  h5: true,
  h6: true,
  header: true,
  hgroup: true,
  hr: true,
  main: true,
  menu: true,
  nav: true,
  ol: true,
  p: true,
  pre: true,
  search: true,
  section: true,
  ul: true,
  ADDRESS: true,
  ARTICLE: true,
  ASIDE: true,
  BLOCKQUOTE: true,
  DETAILS: true,
  DIALOG: true,
  DIV: true,
  DL: true,
  FIELDSET: true,
  FIGCAPTION: true,
  FIGURE: true,
  FOOTER: true,
  FORM: true,
  H1: true,
  H2: true,
  H3: true,
  H4: true,
  H5: true,
  H6: true,
  HEADER: true,
  HGROUP: true,
  HR: true,
  MAIN: true,
  MENU: true,
  NAV: true,
  OL: true,
  P: true,
  PRE: true,
  SEARCH: true,
  SECTION: true,
  UL: true
};
var kElementsClosedByOpening = {
  li: {
    li: true,
    LI: true
  },
  LI: {
    li: true,
    LI: true
  },
  p: kClosesParagraph,
  P: kClosesParagraph,
  b: {
    div: true,
    DIV: true
  },
  B: {
    div: true,
    DIV: true
  },
  td: {
    td: true,
    th: true,
    tr: true,
    tbody: true,
    tfoot: true,
    TD: true,
    TH: true,
    TR: true,
    TBODY: true,
    TFOOT: true
  },
  TD: {
    td: true,
    th: true,
    tr: true,
    tbody: true,
    tfoot: true,
    TD: true,
    TH: true,
    TR: true,
    TBODY: true,
    TFOOT: true
  },
  th: {
    td: true,
    th: true,
    tr: true,
    tbody: true,
    tfoot: true,
    TD: true,
    TH: true,
    TR: true,
    TBODY: true,
    TFOOT: true
  },
  TH: {
    td: true,
    th: true,
    tr: true,
    tbody: true,
    tfoot: true,
    TD: true,
    TH: true,
    TR: true,
    TBODY: true,
    TFOOT: true
  },
  tr: {
    tr: true,
    tbody: true,
    tfoot: true,
    TR: true,
    TBODY: true,
    TFOOT: true
  },
  TR: {
    tr: true,
    tbody: true,
    tfoot: true,
    TR: true,
    TBODY: true,
    TFOOT: true
  },
  thead: {
    tbody: true,
    tfoot: true,
    TBODY: true,
    TFOOT: true
  },
  THEAD: {
    tbody: true,
    tfoot: true,
    TBODY: true,
    TFOOT: true
  },
  tbody: {
    tbody: true,
    tfoot: true,
    TBODY: true,
    TFOOT: true
  },
  TBODY: {
    tbody: true,
    tfoot: true,
    TBODY: true,
    TFOOT: true
  },
  h1: {
    h1: true,
    H1: true
  },
  H1: {
    h1: true,
    H1: true
  },
  h2: {
    h2: true,
    H2: true
  },
  H2: {
    h2: true,
    H2: true
  },
  h3: {
    h3: true,
    H3: true
  },
  H3: {
    h3: true,
    H3: true
  },
  h4: {
    h4: true,
    H4: true
  },
  H4: {
    h4: true,
    H4: true
  },
  h5: {
    h5: true,
    H5: true
  },
  H5: {
    h5: true,
    H5: true
  },
  h6: {
    h6: true,
    H6: true
  },
  H6: {
    h6: true,
    H6: true
  },
  dt: {
    dt: true,
    dd: true,
    DT: true,
    DD: true
  },
  DT: {
    dt: true,
    dd: true,
    DT: true,
    DD: true
  },
  dd: {
    dt: true,
    dd: true,
    DT: true,
    DD: true
  },
  DD: {
    dt: true,
    dd: true,
    DT: true,
    DD: true
  },
  option: {
    option: true,
    optgroup: true,
    OPTION: true,
    OPTGROUP: true
  },
  OPTION: {
    option: true,
    optgroup: true,
    OPTION: true,
    OPTGROUP: true
  },
  optgroup: {
    optgroup: true,
    OPTGROUP: true
  },
  OPTGROUP: {
    optgroup: true,
    OPTGROUP: true
  }
};
var kElementsClosedByClosing = {
  li: {
    ul: true,
    ol: true,
    UL: true,
    OL: true
  },
  LI: {
    ul: true,
    ol: true,
    UL: true,
    OL: true
  },
  a: {
    div: true,
    DIV: true
  },
  A: {
    div: true,
    DIV: true
  },
  b: {
    div: true,
    DIV: true
  },
  B: {
    div: true,
    DIV: true
  },
  i: {
    div: true,
    DIV: true
  },
  I: {
    div: true,
    DIV: true
  },
  p: {
    div: true,
    DIV: true
  },
  P: {
    div: true,
    DIV: true
  },
  td: {
    tr: true,
    table: true,
    thead: true,
    tbody: true,
    tfoot: true,
    TR: true,
    TABLE: true,
    THEAD: true,
    TBODY: true,
    TFOOT: true
  },
  TD: {
    tr: true,
    table: true,
    thead: true,
    tbody: true,
    tfoot: true,
    TR: true,
    TABLE: true,
    THEAD: true,
    TBODY: true,
    TFOOT: true
  },
  th: {
    tr: true,
    table: true,
    thead: true,
    tbody: true,
    tfoot: true,
    TR: true,
    TABLE: true,
    THEAD: true,
    TBODY: true,
    TFOOT: true
  },
  TH: {
    tr: true,
    table: true,
    thead: true,
    tbody: true,
    tfoot: true,
    TR: true,
    TABLE: true,
    THEAD: true,
    TBODY: true,
    TFOOT: true
  },
  tr: {
    table: true,
    thead: true,
    tbody: true,
    tfoot: true,
    TABLE: true,
    THEAD: true,
    TBODY: true,
    TFOOT: true
  },
  TR: {
    table: true,
    thead: true,
    tbody: true,
    tfoot: true,
    TABLE: true,
    THEAD: true,
    TBODY: true,
    TFOOT: true
  },
  tbody: {
    table: true,
    TABLE: true
  },
  TBODY: {
    table: true,
    TABLE: true
  },
  tfoot: {
    table: true,
    TABLE: true
  },
  TFOOT: {
    table: true,
    TABLE: true
  },
  dt: {
    dl: true,
    body: true,
    html: true,
    DL: true,
    BODY: true,
    HTML: true
  },
  DT: {
    dl: true,
    body: true,
    html: true,
    DL: true,
    BODY: true,
    HTML: true
  },
  dd: {
    dl: true,
    body: true,
    html: true,
    DL: true,
    BODY: true,
    HTML: true
  },
  DD: {
    dl: true,
    body: true,
    html: true,
    DL: true,
    BODY: true,
    HTML: true
  },
  option: {
    select: true,
    optgroup: true,
    datalist: true,
    SELECT: true,
    OPTGROUP: true,
    DATALIST: true
  },
  OPTION: {
    select: true,
    optgroup: true,
    datalist: true,
    SELECT: true,
    OPTGROUP: true,
    DATALIST: true
  },
  optgroup: {
    select: true,
    SELECT: true
  },
  OPTGROUP: {
    select: true,
    SELECT: true
  }
};
var kElementsClosedByClosingExcept = { p: {
  a: true,
  audio: true,
  del: true,
  ins: true,
  map: true,
  noscript: true,
  video: true
} };
var frameflag = "documentfragmentcontainer";
var kDefaultBlockTextElements = /^(?:script|noscript|style|pre|textarea|title|iframe|xmp|noembed|noframes)$/i;
var kPlaintextElement = /^plaintext$/i;
var kWhitespace = /^\s$/;
var kElementsKeptAtEOF = /* @__PURE__ */ new Set([
  "plaintext",
  "textarea",
  "title",
  "iframe",
  "xmp",
  "noembed",
  "noframes",
  "script",
  "style",
  "noscript",
  "template",
  "math",
  "svg",
  "frameset"
]);
function findBlockTextClose(data, tagName, start) {
  let closeIndex = data.indexOf("</", start);
  while (closeIndex !== -1) {
    let offset = 0;
    while (offset < tagName.length) {
      let charCode = data.charCodeAt(closeIndex + 2 + offset);
      if (charCode >= 65 && charCode <= 90) charCode += 32;
      if (charCode !== tagName.charCodeAt(offset)) break;
      offset++;
    }
    const delimiter = data.charAt(closeIndex + 2 + tagName.length);
    if (offset === tagName.length && (delimiter === "/" || delimiter === ">" || kWhitespace.test(delimiter))) return closeIndex;
    closeIndex = data.indexOf("</", closeIndex + 2);
  }
  return -1;
}
function escapeRegExp2(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function base_parse(data, options = {}) {
  var _options$voidTag, _options$voidTag2;
  const voidTag = new VoidTag(options === null || options === void 0 || (_options$voidTag = options.voidTag) === null || _options$voidTag === void 0 ? void 0 : _options$voidTag.closingSlash, options === null || options === void 0 || (_options$voidTag2 = options.voidTag) === null || _options$voidTag2 === void 0 ? void 0 : _options$voidTag2.tags);
  const hasCDATA = data.includes("<![CDATA[");
  const markupPattern = hasCDATA ? kMarkupPatternWithCDATA : kMarkupPattern;
  const configuredBlockTextElements = options.blockTextElements;
  const kBlockTextElements = configuredBlockTextElements ? new RegExp(`^(?:${Object.keys(configuredBlockTextElements).map(escapeRegExp2).join("|")})$`, "i") : kDefaultBlockTextElements;
  const kIgnoreElements = configuredBlockTextElements ? new Set(Object.keys(configuredBlockTextElements).filter((tag) => configuredBlockTextElements[tag]).map((tag) => tag.toLowerCase())) : void 0;
  function element_should_be_ignore(tag) {
    return !kIgnoreElements || kIgnoreElements.has(tag);
  }
  function is_block_text_element(tag) {
    return kBlockTextElements.test(tag);
  }
  const createRange = (startPos, endPos) => [startPos - frameFlagOffset, endPos - frameFlagOffset];
  const root = new HTMLElement(null, {}, "", null, [0, data.length], voidTag, options);
  let currentParent = root;
  const stack = [root];
  let lastTextPos = -1;
  let noNestedTagIndex = void 0;
  let match;
  data = `<${frameflag}>${data}</${frameflag}>`;
  const { lowerCaseTagName, fixNestedATags } = options;
  const dataEndPos = data.length - 28;
  const frameFlagOffset = 27;
  markupPattern.lastIndex = 0;
  while (match = markupPattern.exec(data)) {
    let { 0: matchText, 1: leadingSlash, 2: tagName, 3: attributes2, 4: closingSlash } = match;
    const matchLength = matchText.length;
    const tagStartPos = markupPattern.lastIndex - matchLength;
    const tagEndPos = markupPattern.lastIndex;
    if (closingSlash && !leadingSlash && kUnquotedAttributeValueAtEnd.test(attributes2) && !voidTag.isVoidElement(tagName)) {
      attributes2 += closingSlash;
      closingSlash = "";
    }
    if (lastTextPos > -1) {
      if (lastTextPos + matchLength < tagEndPos) {
        const text = data.substring(lastTextPos, tagStartPos);
        currentParent.appendChild(new TextNode(text, null, createRange(lastTextPos, tagStartPos)));
      }
    }
    lastTextPos = markupPattern.lastIndex;
    if (hasCDATA && matchText.startsWith("<![CDATA[")) {
      currentParent.appendChild(new TextNode(matchText, null, createRange(tagStartPos, tagEndPos)));
      continue;
    }
    if (tagName === frameflag) continue;
    if (matchText[1] === "!") {
      if (options.comment) {
        const text = data.substring(tagStartPos + 4, tagEndPos - 3);
        currentParent.appendChild(new CommentNode(text, null, createRange(tagStartPos, tagEndPos)));
      }
      continue;
    }
    if (lowerCaseTagName) tagName = tagName.toLowerCase();
    if (!leadingSlash) {
      const attrs = {};
      if (kIdOrClassPattern.test(attributes2)) for (let attMatch; attMatch = kAttributePattern.exec(attributes2); ) {
        const { 1: key, 2: val } = attMatch;
        if (key.length !== 2 && key.length !== 5) continue;
        const name = key.toLowerCase();
        if ((name === "id" || name === "class") && !hasOwn(attrs, name)) {
          const value = val !== void 0 && (val[0] === `'` || val[0] === `"`) ? val.slice(1, val.length - 1) : val || "";
          attrs[name] = value.includes("&") ? decodeAttribute(value) : value;
        }
      }
      if (!closingSlash && !options.preserveTagNesting) {
        var _kElementsClosedByOpe;
        while ((_kElementsClosedByOpe = kElementsClosedByOpening[currentParent.rawTagName]) === null || _kElementsClosedByOpe === void 0 ? void 0 : _kElementsClosedByOpe[tagName]) {
          stack.pop();
          currentParent = arr_back(stack);
        }
      }
      if (fixNestedATags && (tagName === "a" || tagName === "A")) {
        if (noNestedTagIndex !== void 0) {
          stack.splice(noNestedTagIndex);
          currentParent = arr_back(stack);
        }
        noNestedTagIndex = stack.length;
      }
      const tagEndPos2 = markupPattern.lastIndex;
      const tagStartPos2 = tagEndPos2 - matchLength;
      const element = new HTMLElement(tagName, attrs, attributes2.slice(1), null, createRange(tagStartPos2, tagEndPos2), voidTag, options);
      if (attributes2 && attributes2[0] !== " ") element._rawAttrsSeparator = attributes2[0];
      currentParent = currentParent.appendChild(element);
      stack.push(currentParent);
      if (kPlaintextElement.test(tagName)) {
        const text = data.substring(tagEndPos2, dataEndPos);
        if (text.length > 0) currentParent.appendChild(new TextNode(text, null, createRange(tagEndPos2, dataEndPos)));
        lastTextPos = markupPattern.lastIndex = data.length + 1;
      } else if (is_block_text_element(tagName)) {
        const normalizedTagName = lowerCaseTagName ? tagName : tagName.toLowerCase();
        const closeIndex = findBlockTextClose(data, normalizedTagName, markupPattern.lastIndex);
        const closeTagEnd = closeIndex === -1 ? -1 : data.indexOf(">", closeIndex) + 1;
        const textEndPos = closeIndex === -1 || closeTagEnd === 0 ? dataEndPos : closeIndex;
        if (element_should_be_ignore(normalizedTagName)) {
          const text = data.substring(tagEndPos2, textEndPos);
          if (text.length > 0) currentParent.appendChild(new TextNode(text, null, createRange(tagEndPos2, textEndPos)));
        }
        if (closeIndex === -1 || closeTagEnd === 0) lastTextPos = markupPattern.lastIndex = data.length + 1;
        else {
          lastTextPos = markupPattern.lastIndex = closeTagEnd;
          leadingSlash = "/";
        }
      }
    }
    if (leadingSlash || closingSlash || voidTag.isVoidElement(tagName)) while (true) {
      if (noNestedTagIndex != null && (tagName === "a" || tagName === "A")) noNestedTagIndex = void 0;
      if (currentParent.rawTagName === tagName) {
        currentParent.range[1] = createRange(-1, Math.max(lastTextPos, tagEndPos))[1];
        stack.pop();
        currentParent = arr_back(stack);
        break;
      } else {
        const parentTagName = currentParent.tagName;
        if (kElementsClosedByClosing[parentTagName]) {
          if (kElementsClosedByClosing[parentTagName][tagName]) {
            stack.pop();
            currentParent = arr_back(stack);
            continue;
          }
        }
        const openTag = currentParent.rawTagName ? currentParent.rawTagName.toLowerCase() : "";
        if (kElementsClosedByClosingExcept[openTag]) {
          const closingTag = tagName.toLowerCase();
          if (stack.length > 1) {
            const possibleContainer = stack[stack.length - 2];
            if (possibleContainer && possibleContainer.rawTagName && possibleContainer.rawTagName.toLowerCase() === closingTag && !kElementsClosedByClosingExcept[openTag][closingTag]) {
              currentParent.range[1] = createRange(-1, Math.max(lastTextPos, tagEndPos))[1];
              stack.pop();
              currentParent = arr_back(stack);
              continue;
            }
          }
        }
        if (options.closeAllByClosing === true) {
          let i;
          for (i = stack.length - 2; i >= 0; i--) if (stack[i].rawTagName === tagName) break;
          if (i >= 0) {
            while (stack.length > i) {
              currentParent.range[1] = createRange(-1, Math.max(lastTextPos, tagEndPos))[1];
              stack.pop();
              currentParent = arr_back(stack);
            }
            continue;
          }
        }
        break;
      }
    }
  }
  return stack;
}
function parse$1(data, options = {}) {
  const stack = base_parse(data, options);
  const [root] = stack;
  while (stack.length > 1) {
    const last = stack.pop();
    const oneBefore = arr_back(stack);
    if (last && kElementsKeptAtEOF.has(options.lowerCaseTagName ? last.rawTagName : last.rawTagName.toLowerCase())) continue;
    if (last.parentNode && last.parentNode.parentNode) {
      if (last.parentNode === oneBefore && last.tagName === oneBefore.tagName) {
        if (options.parseNoneClosedTags !== true) {
          oneBefore.removeChild(last);
          reparentChildren(last, oneBefore.parentNode);
          stack.pop();
        }
      } else if (options.parseNoneClosedTags !== true) {
        oneBefore.removeChild(last);
        reparentChildren(last, oneBefore);
      }
    }
  }
  return root;
}
function reparentChildren(source, parent) {
  const children = source.childNodes;
  source.childNodes = [];
  for (const child of children) {
    child.parentNode = null;
    parent.appendChild(child);
  }
}
function resolveInsertable(insertable) {
  return insertable.map((val) => {
    if (typeof val === "string") return new TextNode(val);
    val.remove();
    return val;
  });
}
function resetParent(nodes, parent) {
  return nodes.map((node) => {
    node.parentNode = parent;
    return node;
  });
}
function valid(data, options = {}) {
  const stack = base_parse(data, options);
  return Boolean(stack.length === 1);
}
function parse(data, options = {}) {
  return parse$1(data, options);
}
parse.parse = parse$1;
parse.HTMLElement = HTMLElement;
parse.CommentNode = CommentNode;
parse.valid = valid;
parse.Node = Node;
parse.TextNode = TextNode;
parse.NodeType = NodeType;

// packages/extensions-sdk/dist/parse-html.js
function parseHtml(html) {
  try {
    const root = parse(html, { lowerCaseTagName: true });
    return ok(root);
  } catch (e) {
    return err(createAppError({
      code: "extensions.sdk.parse.invalid_html",
      message: "Could not parse HTML.",
      cause: e
    }));
  }
}
function parseHtmlText(node, selector) {
  const target = selector ? node.querySelector(selector) : node;
  if (!target) {
    return err(createAppError({
      code: "extensions.sdk.parse.missing_node",
      message: "Selector matched no nodes.",
      details: { selector: selector ?? "" }
    }));
  }
  return ok(target.text.trim());
}
function parseHtmlAttr(node, selector, attr) {
  const el = node.querySelector(selector);
  if (!el) {
    return err(createAppError({
      code: "extensions.sdk.parse.missing_node",
      message: "Selector matched no nodes.",
      details: { selector }
    }));
  }
  const v = el.getAttribute(attr);
  if (v == null || v === "") {
    return err(createAppError({
      code: "extensions.sdk.parse.missing_attr",
      message: "Attribute missing on selected node.",
      details: { selector, attr }
    }));
  }
  return ok(v);
}
function resolveUrl(baseUrl, href) {
  try {
    const resolved = new URL(href, baseUrl).toString();
    return ok(resolved);
  } catch (e) {
    return err(createAppError({
      code: "extensions.sdk.parse.bad_url",
      message: "Could not resolve URL.",
      cause: e,
      details: { baseUrl, href }
    }));
  }
}
function querySelectorAllNodes(root, selector) {
  return root.querySelectorAll(selector);
}

// packages/extensions-sdk/dist/mock-provider.js
var stubSearch = async (_ctx, _input) => ({
  items: [],
  hasMore: false
});
var stubPages = async (_ctx, _mangaId, _chapterId) => [];
var stubDownload = async (_ctx, _mangaId, chapterId) => ({
  chapterId,
  urls: []
});
var stubTags = async (_ctx) => [];
var stubAuth = async () => ({ kind: "anonymous" });
function createMockProvider(options) {
  const methodSet = options.methods ?? new Set(getRequiredMethodsForCapabilities(options.manifest));
  const m = options.manifest;
  const has = (name) => methodSet.has(name);
  const provider = {
    manifest: m,
    ...has("search") ? { search: stubSearch } : {},
    ...has("advancedSearch") ? { advancedSearch: stubSearch } : {},
    ...has("browseLatest") ? { browseLatest: async (ctx) => stubSearch(ctx, { query: "" }) } : {},
    ...has("browsePopular") ? { browsePopular: async (ctx) => stubSearch(ctx, { query: "" }) } : {},
    ...has("getDetails") ? {
      getDetails: async (_ctx, mangaId) => ({
        providerMangaId: mangaId,
        titles: [{ value: "Mock", locale: "en" }]
      })
    } : {},
    ...has("getChapters") ? {
      getChapters: async () => []
    } : {},
    ...has("getPages") ? { getPages: stubPages } : {},
    ...has("getRecommendations") ? { getRecommendations: async (ctx) => stubSearch(ctx, { query: "" }) } : {},
    ...has("getRelatedTitles") ? { getRelatedTitles: async (ctx) => stubSearch(ctx, { query: "" }) } : {},
    ...has("getTags") ? { getTags: stubTags } : {},
    ...has("login") ? { login: stubAuth } : {},
    ...has("logout") ? { logout: stubAuth } : {},
    ...has("getDownloadInfo") ? { getDownloadInfo: stubDownload } : {}
  };
  return defineProvider(provider);
}

// packages/extensions-sdk/dist/contract-tests.js
var SEARCH_FIXTURE = { query: "test", page: 1, limit: 10 };
function buildContext(manifest) {
  return { manifest, providerId: String(manifest.id) };
}
async function invokeRequiredMethod(manifest, provider, method) {
  const ctx = buildContext(manifest);
  const guard = providerMethodGuard(manifest, provider, method);
  if (!guard.ok) {
    throw new Error(guard.error.message);
  }
  const mangaId = toProviderMangaId("contract-test-manga");
  switch (method) {
    case "search":
      await provider.search(ctx, SEARCH_FIXTURE);
      return;
    case "advancedSearch":
      await provider.advancedSearch(ctx, { ...SEARCH_FIXTURE });
      return;
    case "browseLatest":
      await provider.browseLatest(ctx, { page: 1 });
      return;
    case "browsePopular":
      await provider.browsePopular(ctx, { page: 1 });
      return;
    case "getDetails":
      await provider.getDetails(ctx, mangaId);
      return;
    case "getChapters":
      await provider.getChapters(ctx, mangaId);
      return;
    case "getPages":
      await provider.getPages(ctx, mangaId, "chapter-1");
      return;
    case "getRecommendations":
      await provider.getRecommendations(ctx, mangaId);
      return;
    case "getRelatedTitles":
      await provider.getRelatedTitles(ctx, mangaId);
      return;
    case "getTags":
      await provider.getTags(ctx);
      return;
    case "login":
      await provider.login(ctx, {});
      return;
    case "logout":
      await provider.logout(ctx);
      return;
    case "getDownloadInfo":
      await provider.getDownloadInfo(ctx, mangaId, "chapter-1");
      return;
    default:
      return;
  }
}
async function runProviderContractTests(options) {
  const res = validateProviderContract(options.manifest, options.provider);
  if (!res.ok) {
    const methodRaw = res.error.details?.method;
    const method = typeof methodRaw === "string" ? methodRaw : void 0;
    return {
      ok: false,
      failures: [
        method !== void 0 ? { method, code: res.error.code, message: res.error.message } : { code: res.error.code, message: res.error.message }
      ]
    };
  }
  const failures = [];
  const required = getRequiredMethodsForCapabilities(options.manifest);
  let chain = Promise.resolve();
  for (const method of required) {
    chain = chain.then(async () => {
      try {
        await invokeRequiredMethod(options.manifest, options.provider, method);
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        failures.push({
          method,
          code: "extensions.sdk.contract.runtime_error",
          message
        });
      }
    });
  }
  await chain;
  return failures.length === 0 ? { ok: true, failures: [] } : { ok: false, failures };
}

// packages/extensions-sdk/dist/manifest-url.js
var CODE_URL_PATH = /\.(mjs|cjs|js|wasm)(\?|#|$)/i;
function validateRemoteManifestUrlForFetch(raw) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return err(createAppError({
      code: "extensions.sdk.manifest.bad_url",
      message: "Manifest URL is not a valid URL."
    }));
  }
  if (parsed.protocol !== "https:") {
    return err(createAppError({
      code: "extensions.sdk.manifest.unsafe_scheme",
      message: "Manifest URL must use https."
    }));
  }
  if (CODE_URL_PATH.test(parsed.pathname)) {
    return err(createAppError({
      code: "extensions.sdk.manifest.code_url",
      message: "Executable code URLs cannot be used as manifest installs in this phase."
    }));
  }
  return ok(parsed.toString());
}

// packages/extensions-sdk/dist/recipe/constants.js
var RECIPE_SCHEMA_VERSION = 2;
var RECIPE_SCHEMA_VERSION_V1 = 1;
var RECIPE_SUPPORTED_SCHEMA_VERSIONS = [
  RECIPE_SCHEMA_VERSION_V1,
  RECIPE_SCHEMA_VERSION
];
var RECIPE_ENGINE_VERSION = 2;
var RECIPE_RPC_VERSION = 1;
var RECIPE_BROWSE_OPERATIONS = [
  "browseLatest",
  "browsePopular",
  "browseTrending",
  "browseRecent",
  "browseTopRated",
  "browseFinished",
  "browseGenre"
];
var RECIPE_SECTIONS = [
  "latest",
  "popular",
  "trending",
  "recent",
  "topRated",
  "finished"
];
var RECIPE_OPERATIONS = [
  "search",
  "detail",
  "chapters",
  "pages",
  ...RECIPE_BROWSE_OPERATIONS
];
function isRecipeBrowseOperation(operation) {
  return RECIPE_BROWSE_OPERATIONS.includes(operation);
}
function isRecipeSearchShapedOperation(operation) {
  return operation === "search" || isRecipeBrowseOperation(operation);
}
var RECIPE_LANGUAGE_MODES = ["none", "one", "repeated", "full-feed"];
var RECIPE_CHAPTER_FEED_REASONS = [
  "page-limit",
  "row-limit",
  "no-progress",
  "partial",
  "cancelled",
  "continuation-too-long"
];
var RECIPE_TRANSFORMS_V1 = [
  "trim",
  "absolute-url",
  "number",
  "date-iso",
  "strip-html",
  "decode-entities"
];
var RECIPE_TRANSFORMS = [
  ...RECIPE_TRANSFORMS_V1,
  "path-segment",
  "split",
  "replace",
  "base64",
  "base64-decode"
];
var RECIPE_TRANSFORM_STRING_NAMES_V2 = [
  ...RECIPE_TRANSFORMS_V1,
  "path-segment",
  "base64",
  "base64-decode"
];
var RECIPE_RESPONSE_FORMATS = ["json", "html"];
var RECIPE_PARAM_TYPES = ["string", "integer", "boolean"];
var RECIPE_ALLOWED_HEADERS = ["accept", "accept-language", "user-agent"];
var RECIPE_REQUEST_METHODS = ["GET", "HEAD", "POST"];
var RECIPE_CONTEXT_HEADERS = ["referer", "origin", "user-agent"];
var RECIPE_BODY_KINDS = ["form", "json", "graphql"];
var RECIPE_REQUEST_CONTENT_TYPES = [
  "application/x-www-form-urlencoded",
  "application/json"
];
var RECIPE_BODY_CONTENT_TYPES = {
  form: "application/x-www-form-urlencoded",
  json: "application/json",
  graphql: "application/json"
};
var RECIPE_LIMITS = {
  /** Serialized recipe documents larger than this are rejected before parsing. */
  documentBytes: 64 * 1024,
  /** A response body larger than this is not parsed at all. */
  responseBytes: 4 * 1024 * 1024,
  /** Items a browse/search operation may return. More means the recipe selected wrong. */
  items: 250,
  /** Chapters one response may return (single-page HTML chapter lists can exceed 250). */
  chaptersItems: 2e3,
  /** Page images one chapter response may return (long webtoons can exceed 250 slices). */
  pagesItems: 1e3,
  /** Longest string a map field may produce. */
  stringLength: 8 * 1024,
  /** Longest stable release id a chapter map may produce. */
  releaseIdLength: 256,
  /** Path steps (`.key`, `[0]`, `[]`) in one expression. */
  pathSteps: 24,
  /** Characters in a CSS selector. */
  selectorLength: 512,
  /** Compounds (+ separators) in one selector. */
  selectorSteps: 16,
  /** DOM elements a selector walk may visit before it stops. */
  selectorNodes: 1e5,
  /** Total characters a bounded `:contains` predicate may inspect per walk. */
  selectorTextChars: 1e6,
  /** Pseudo-classes allowed in one v2 selector / one compound. */
  selectorPseudos: 8,
  selectorPseudosPerCompound: 4,
  /** Elements a relationship/selection list (`firstWhere`/`sortBy`) may inspect. */
  selectionList: 1e3,
  /** Path/key comparisons one selection expression may make before it fails. */
  selectionComparisons: 2e4,
  /** Characters in a map template. */
  templateLength: 2048,
  /** Named context entries one operation may declare. */
  contextEntries: 16,
  /** Most ordered request steps one v2 operation page may declare (default one). */
  steps: 3,
  /** Longest request URL built from a template. */
  urlLength: 2048,
  /** Longest request header value. */
  headerLength: 512,
  /** Largest POST body a reviewed v2 operation may send. */
  requestBodyBytes: 16 * 1024,
  /** Most fields or GraphQL variables a declared POST body may carry. */
  requestBodyFields: 32,
  /** Longest body field literal or GraphQL document. */
  bodyValueLength: 1024,
  graphqlDocumentLength: 8 * 1024,
  /** Requested result page. */
  page: 1e4,
  /** Requested results per page. */
  pageLimit: 100,
  /**
   * Most repeated values one v2 language grant may put on a request. A larger
   * selection is a typed unsupported mode before any request is made.
   */
  languageValues: 16,
  /**
   * Chapter pages one v2 feed job may fetch. It is the proposal's 20-request
   * per-pass budget and shares the same host request accounting.
   */
  chapterPages: 20,
  /**
   * Raw chapter rows one v2 feed job may map across pages, before release
   * dedupe. An explicit cap is not an error and never permanently disables the
   * provider; the feed reports `complete: false` with a continuation.
   */
  chapterRows: 2e3,
  /** Longest opaque chapter continuation token. */
  continuationLength: 512,
  /** Most genre items one recipe's `sections.genres` may declare. */
  genres: 24,
  /** Longest genre parameter value accepted by `browseGenre`. */
  genreParamLength: 128,
  /** Longest input string a bounded v2 transform will inspect. */
  transformInputLength: 16 * 1024,
  /** Longest string a bounded v2 transform may produce. */
  transformOutputLength: 8 * 1024,
  /** Longest separator literal an indexed `split` transform may declare. */
  transformSeparatorLength: 32,
  /** Longest literal search pattern a `replace` transform may declare. */
  transformPatternLength: 64,
  /** Longest literal replacement text a `replace` transform may declare. */
  transformReplacementLength: 1024,
  /** Most indexed parts (`split` / `path-segment` index bound, 0-based). */
  transformParts: 64,
  /**
   * Cooperative budget for the synchronous part of one operation (JSON parse,
   * selection, mapping). It is checked between steps; the network wait is
   * bounded separately by `request.timeoutMs`.
   */
  timeBudgetMs: 1500
};
var RECIPE_DEFAULT_TIMEOUT_MS = 15e3;
var RECIPE_MAX_TIMEOUT_MS = 3e4;
var RECIPE_V2_MAP_FIELDS = ["communityScore", "chapterCount"];
var RECIPE_SCORE_SCALES = [5, 10, 100];
var SEARCH_OPTIONAL_FIELDS = ["coverUrl", ...RECIPE_V2_MAP_FIELDS];
var RECIPE_MAP_FIELDS = {
  search: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browseLatest: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browsePopular: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browseTrending: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browseRecent: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browseTopRated: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browseFinished: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browseGenre: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  detail: {
    required: ["mangaId", "title"],
    optional: ["description", "coverUrl", "contentRating", "tags"]
  },
  chapters: {
    required: ["chapterId", "title", "index"],
    optional: ["publishedAt", "language", "releaseId"]
  },
  pages: { required: ["imageUrl"], optional: [] }
};

// packages/extensions-sdk/dist/recipe/domain.js
import { parse as parseHost } from "tldts";
function isAsciiLabel(label) {
  if (label.length === 0 || label.length > 63)
    return false;
  const first = label.charCodeAt(0);
  const last = label.charCodeAt(label.length - 1);
  const isAlnum = (code) => code >= 97 && code <= 122 || code >= 48 && code <= 57;
  if (!isAlnum(first) || !isAlnum(last))
    return false;
  for (let index = 0; index < label.length; index += 1) {
    const code = label.charCodeAt(index);
    if (isAlnum(code) || code === 45)
      continue;
    return false;
  }
  return true;
}
function isPublicHostname(raw) {
  if (raw.length === 0 || raw.length > 253)
    return false;
  if (raw.endsWith("."))
    return false;
  const labels = raw.split(".");
  if (labels.length < 2)
    return false;
  for (const label of labels) {
    if (!isAsciiLabel(label))
      return false;
  }
  const parsed = parseHost(raw, { allowPrivateDomains: true });
  if (parsed.isIp === true)
    return false;
  return parsed.domain !== null;
}
function normalizeRecipeDomain(raw) {
  if (typeof raw !== "string")
    return { ok: false, reason: "must be a string" };
  if (raw.trim() !== raw)
    return { ok: false, reason: "must not have surrounding whitespace" };
  const value = raw.toLowerCase();
  if (value.startsWith("*.")) {
    const base = value.slice(2);
    if (!isPublicHostname(base)) {
      return {
        ok: false,
        reason: "wildcard must sit at or below a registrable public domain"
      };
    }
    return { ok: true, value };
  }
  if (value.includes("*")) {
    return { ok: false, reason: "only a leading * wildcard is allowed" };
  }
  if (!isPublicHostname(value)) {
    return { ok: false, reason: "must be a public hostname (not an IP or a public suffix)" };
  }
  return { ok: true, value };
}
function isDeclaredRecipeHost(domains, host) {
  return providerDomainsAllowHost(domains, host);
}

// packages/extensions-sdk/dist/recipe/errors.js
var RECIPE_ERROR_CODES = {
  invalid: "extensions.recipe.invalid",
  unsupportedVersion: "extensions.recipe.unsupported_version",
  documentTooLarge: "extensions.recipe.document_too_large",
  domainUndeclared: "extensions.recipe.domain.undeclared",
  paramsMissing: "extensions.recipe.params.missing",
  paramsInvalid: "extensions.recipe.params.invalid",
  requestInvalid: "extensions.recipe.request.invalid",
  parseInvalid: "extensions.recipe.parse.invalid",
  parseMissing: "extensions.recipe.parse.missing",
  parseAmbiguous: "extensions.recipe.parse.ambiguous",
  itemLimit: "extensions.recipe.limit.items",
  responseLimit: "extensions.recipe.limit.response",
  stringLimit: "extensions.recipe.limit.string",
  selectorLimit: "extensions.recipe.limit.selector",
  timeLimit: "extensions.recipe.limit.time",
  operationUnsupported: "extensions.recipe.operation.unsupported",
  grantDenied: "extensions.recipe.grant.denied",
  languageUnsupported: "extensions.recipe.language.unsupported",
  continuationInvalid: "extensions.recipe.continuation.invalid",
  continuationLimit: "extensions.recipe.continuation.limit",
  budgetLimit: "extensions.recipe.limit.budget",
  transportFailed: "extensions.recipe.transport.failed",
  rpcVersionMismatch: "extensions.recipe.rpc.version_mismatch",
  rpcProtocol: "extensions.recipe.rpc.protocol",
  rpcMessageTooLarge: "extensions.recipe.rpc.message_too_large",
  rpcPayloadInvalid: "extensions.recipe.rpc.payload_invalid",
  rpcDigestMismatch: "extensions.recipe.rpc.digest_mismatch",
  rpcRequestDenied: "extensions.recipe.rpc.request_denied",
  rpcRequestLimit: "extensions.recipe.rpc.request_limit",
  rpcLoadFailed: "extensions.recipe.rpc.load_failed",
  rpcCancelled: "extensions.recipe.rpc.cancelled",
  rpcTimeout: "extensions.recipe.rpc.timeout",
  rpcStale: "extensions.recipe.rpc.stale",
  rpcWorkerUnavailable: "extensions.recipe.rpc.worker_unavailable",
  rpcWorkerCrashed: "extensions.recipe.rpc.worker_crashed"
};
function recipeError(code, message, details) {
  return createAppError({
    code,
    message,
    ...details !== void 0 ? { details } : {}
  });
}

// packages/extensions-sdk/dist/recipe/schema.js
import * as z3 from "zod";

// packages/extensions-sdk/dist/recipe/path.js
function isKeyStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 36;
}
function isKeyPart(code) {
  return isKeyStart(code) || code >= 48 && code <= 57 || code === 45;
}
function isDigit2(code) {
  return code >= 48 && code <= 57;
}
function parseJsonPath(expression, root) {
  if (expression.length === 0)
    return { ok: false, reason: "syntax", at: 0 };
  if (expression.length > RECIPE_LIMITS.templateLength) {
    return { ok: false, reason: "too_long", at: 0 };
  }
  let index = 0;
  if (root) {
    if (!expression.startsWith("json"))
      return { ok: false, reason: "root", at: 0 };
    index = 4;
  }
  const steps = [];
  if (!root && isKeyStart(expression.charCodeAt(0))) {
    const start = index;
    index += 1;
    while (index < expression.length && isKeyPart(expression.charCodeAt(index))) {
      index += 1;
    }
    steps.push({ kind: "key", key: expression.slice(start, index) });
  }
  while (index < expression.length) {
    const code = expression.charCodeAt(index);
    if (code === 46) {
      index += 1;
      const start = index;
      if (index >= expression.length || !isKeyStart(expression.charCodeAt(index))) {
        return { ok: false, reason: "syntax", at: start };
      }
      index += 1;
      while (index < expression.length && isKeyPart(expression.charCodeAt(index))) {
        index += 1;
      }
      steps.push({ kind: "key", key: expression.slice(start, index) });
    } else if (code === 91) {
      index += 1;
      if (index >= expression.length)
        return { ok: false, reason: "syntax", at: index };
      if (expression.charCodeAt(index) === 93) {
        steps.push({ kind: "flatten" });
        index += 1;
      } else if (expression.charCodeAt(index) === 34) {
        index += 1;
        const start = index;
        while (index < expression.length && expression.charCodeAt(index) !== 34) {
          index += 1;
        }
        if (index >= expression.length || index === start) {
          return { ok: false, reason: "syntax", at: start };
        }
        steps.push({ kind: "key", key: expression.slice(start, index) });
        index += 1;
        if (index >= expression.length || expression.charCodeAt(index) !== 93) {
          return { ok: false, reason: "syntax", at: index };
        }
        index += 1;
      } else if (isDigit2(expression.charCodeAt(index))) {
        const start = index;
        while (index < expression.length && isDigit2(expression.charCodeAt(index))) {
          index += 1;
        }
        if (index >= expression.length || expression.charCodeAt(index) !== 93) {
          return { ok: false, reason: "syntax", at: index };
        }
        const parsed = Number(expression.slice(start, index));
        steps.push({ kind: "index", index: parsed });
        index += 1;
      } else {
        return { ok: false, reason: "syntax", at: index };
      }
    } else {
      return { ok: false, reason: "syntax", at: index };
    }
    if (steps.length > RECIPE_LIMITS.pathSteps) {
      return { ok: false, reason: "too_long", at: index };
    }
  }
  return { ok: true, steps };
}
function isJsonRootPath(expression) {
  return parseJsonPath(expression, true).ok;
}
function isJsonItemPath(expression) {
  return parseJsonPath(expression, false).ok;
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function hasOwn2(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}
function evaluateJsonPath(root, steps, cap = RECIPE_LIMITS.items * 4) {
  let current = [root];
  for (const step of steps) {
    const next = [];
    if (step.kind === "key") {
      for (const value of current) {
        if (isRecord(value) && hasOwn2(value, step.key)) {
          next.push(value[step.key]);
        }
      }
    } else if (step.kind === "index") {
      for (const value of current) {
        if (Array.isArray(value) && step.index < value.length) {
          next.push(value[step.index]);
        }
      }
    } else {
      for (const value of current) {
        if (Array.isArray(value)) {
          for (const entry of value)
            next.push(entry);
        }
      }
    }
    if (next.length > cap)
      return { values: next.slice(0, cap), overflow: true };
    current = next;
    if (current.length === 0)
      break;
  }
  return { values: current, overflow: false };
}

// packages/extensions-sdk/dist/recipe/selectors.js
function isIdentStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 45;
}
function isIdentPart(code) {
  return isIdentStart(code) || code >= 48 && code <= 57;
}
function isWhitespace2(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function skipWhitespace2(selector, start) {
  let index = start;
  while (index < selector.length && isWhitespace2(selector.charCodeAt(index)))
    index += 1;
  return index;
}
function readIdent(selector, start) {
  if (start >= selector.length || !isIdentStart(selector.charCodeAt(start))) {
    return { ok: false, at: start };
  }
  let index = start + 1;
  while (index < selector.length && isIdentPart(selector.charCodeAt(index)))
    index += 1;
  return { ok: true, value: selector.slice(start, index).toLowerCase(), next: index };
}
function readAttributeValue(selector, start) {
  if (start >= selector.length)
    return { ok: false, at: start };
  const quote = selector.charCodeAt(start);
  if (quote === 34 || quote === 39) {
    let index2 = start + 1;
    while (index2 < selector.length && selector.charCodeAt(index2) !== quote)
      index2 += 1;
    if (index2 >= selector.length)
      return { ok: false, at: start };
    return { ok: true, value: selector.slice(start + 1, index2), next: index2 + 1 };
  }
  let index = start;
  while (index < selector.length && !isWhitespace2(selector.charCodeAt(index)) && selector.charCodeAt(index) !== 93) {
    index += 1;
  }
  if (index === start)
    return { ok: false, at: start };
  return { ok: true, value: selector.slice(start, index), next: index };
}
function parseNthFormula(raw) {
  let formula = "";
  for (let index = 0; index < raw.length; index += 1) {
    const code = raw.charCodeAt(index);
    if (!isWhitespace2(code))
      formula += raw.charAt(index).toLowerCase();
  }
  if (formula.length === 0)
    return void 0;
  if (formula === "odd")
    return { kind: "odd" };
  if (formula === "even")
    return { kind: "even" };
  let allDigits = true;
  for (let index = 0; index < formula.length; index += 1) {
    const code = formula.charCodeAt(index);
    if (code < 48 || code > 57) {
      allDigits = false;
      break;
    }
  }
  if (allDigits) {
    if (formula.length > 9)
      return void 0;
    const index = Number(formula);
    if (!Number.isSafeInteger(index) || index < 1)
      return void 0;
    return { kind: "index", index };
  }
  const nIndex = formula.indexOf("n");
  if (nIndex < 0 || formula.indexOf("n", nIndex + 1) >= 0)
    return void 0;
  const aText = formula.slice(0, nIndex);
  const bText = formula.slice(nIndex + 1);
  let a;
  if (aText === "" || aText === "+")
    a = 1;
  else if (aText === "-")
    a = -1;
  else {
    if (aText.length > 5)
      return void 0;
    const digits = aText.startsWith("+") || aText.startsWith("-") ? aText.slice(1) : aText;
    if (digits.length === 0)
      return void 0;
    for (let index = 0; index < digits.length; index += 1) {
      const code = digits.charCodeAt(index);
      if (code < 48 || code > 57)
        return void 0;
    }
    a = Number(aText);
    if (!Number.isSafeInteger(a) || a === 0)
      return void 0;
  }
  let b = 0;
  if (bText.length > 0) {
    if (bText.charCodeAt(0) !== 43 && bText.charCodeAt(0) !== 45)
      return void 0;
    if (bText.length > 6)
      return void 0;
    for (let index = 1; index < bText.length; index += 1) {
      const code = bText.charCodeAt(index);
      if (code < 48 || code > 57)
        return void 0;
    }
    b = Number(bText);
    if (!Number.isSafeInteger(b))
      return void 0;
  }
  return { kind: "anb", a, b };
}
function parseRestrictedCompound(selector, start, state) {
  const parsed = parseCompound(selector, start, state, false);
  if (!parsed.ok)
    return parsed;
  if (parsed.compound.tag === null && parsed.compound.id === null && parsed.compound.classes.length === 0 && parsed.compound.attributes.length === 0) {
    return { ok: false, reason: "empty pseudo-class argument", at: start };
  }
  return parsed;
}
function readContainsArgument(selector, start) {
  if (start >= selector.length) {
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  const quote = selector.charCodeAt(start);
  if (quote === 34 || quote === 39) {
    let text2 = "";
    let index2 = start + 1;
    while (index2 < selector.length) {
      const code = selector.charCodeAt(index2);
      if (code === quote) {
        index2 += 1;
        const after = skipWhitespace2(selector, index2);
        if (after >= selector.length || selector.charCodeAt(after) !== 41) {
          return { ok: false, reason: "unterminated :contains argument", at: index2 };
        }
        if (text2.length === 0) {
          return { ok: false, reason: "empty :contains argument", at: start };
        }
        return { ok: true, text: text2, next: after + 1 };
      }
      if (code === 92) {
        index2 += 1;
        if (index2 >= selector.length) {
          return { ok: false, reason: "unterminated :contains escape", at: index2 };
        }
        text2 += selector.charAt(index2);
        index2 += 1;
        continue;
      }
      text2 += selector.charAt(index2);
      index2 += 1;
    }
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  let index = start;
  while (index < selector.length && selector.charCodeAt(index) !== 41)
    index += 1;
  if (index >= selector.length) {
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  const text = selector.slice(start, index).trim();
  if (text.length === 0) {
    return { ok: false, reason: "empty :contains argument", at: start };
  }
  return { ok: true, text, next: index + 1 };
}
function parsePseudo(selector, start, state) {
  if (!state.extended) {
    return { ok: false, reason: "unsupported selector syntax", at: start };
  }
  const ident = readIdent(selector, start + 1);
  if (!ident.ok)
    return { ok: false, reason: "invalid pseudo-class", at: ident.at };
  let index = ident.next;
  if (index >= selector.length || selector.charCodeAt(index) !== 40) {
    return { ok: false, reason: "pseudo-class requires parentheses", at: index };
  }
  index += 1;
  index = skipWhitespace2(selector, index);
  let pseudo;
  if (ident.value === "not") {
    const inner = parseRestrictedCompound(selector, index, state);
    if (!inner.ok)
      return inner;
    index = skipWhitespace2(selector, inner.next);
    if (index >= selector.length || selector.charCodeAt(index) !== 41) {
      return { ok: false, reason: "unterminated :not argument", at: index };
    }
    index += 1;
    pseudo = { kind: "not", compound: inner.compound };
  } else if (ident.value === "has") {
    const inner = parseRestrictedCompound(selector, index, state);
    if (!inner.ok)
      return inner;
    index = skipWhitespace2(selector, inner.next);
    if (index >= selector.length || selector.charCodeAt(index) !== 41) {
      return { ok: false, reason: "unterminated :has argument", at: index };
    }
    index += 1;
    pseudo = { kind: "has", compound: inner.compound };
  } else if (ident.value === "nth-child") {
    const close = selector.indexOf(")", index);
    if (close < 0) {
      return { ok: false, reason: "unterminated :nth-child argument", at: index };
    }
    const formula = parseNthFormula(selector.slice(index, close));
    if (formula === void 0) {
      return { ok: false, reason: "unsupported :nth-child formula", at: index };
    }
    index = close + 1;
    pseudo = { kind: "nth-child", formula };
  } else if (ident.value === "contains") {
    const argument = readContainsArgument(selector, index);
    if (!argument.ok)
      return argument;
    index = argument.next;
    pseudo = { kind: "contains", text: argument.text };
  } else {
    return { ok: false, reason: "unsupported pseudo-class", at: start };
  }
  state.pseudos += 1;
  if (state.pseudos > RECIPE_LIMITS.selectorPseudos) {
    return { ok: false, reason: "selector has too many pseudo-classes", at: start };
  }
  return { ok: true, pseudo, next: index };
}
function parseCompound(selector, start, state, allowPseudos) {
  let index = start;
  let tag = null;
  const classes = [];
  let id = null;
  const attributes2 = [];
  const pseudos2 = [];
  let compoundPseudos = 0;
  const code = selector.charCodeAt(index);
  if (code === 42) {
    tag = "*";
    index += 1;
  } else if (isIdentStart(code)) {
    const ident = readIdent(selector, index);
    if (!ident.ok)
      return { ok: false, reason: "invalid tag name", at: ident.at };
    tag = ident.value;
    index = ident.next;
  }
  while (index < selector.length) {
    const marker = selector.charCodeAt(index);
    if (marker === 46 || marker === 35) {
      const ident = readIdent(selector, index + 1);
      if (!ident.ok)
        return { ok: false, reason: "invalid class or id", at: ident.at };
      if (marker === 46)
        classes.push(ident.value);
      else
        id = ident.value;
      index = ident.next;
      continue;
    }
    if (marker === 91) {
      index += 1;
      index = skipWhitespace2(selector, index);
      const name = readIdent(selector, index);
      if (!name.ok)
        return { ok: false, reason: "invalid attribute name", at: name.at };
      index = skipWhitespace2(selector, name.next);
      if (index >= selector.length) {
        return { ok: false, reason: "unterminated attribute selector", at: index };
      }
      if (selector.charCodeAt(index) === 93) {
        attributes2.push({ name: name.value, operator: "exists" });
        index += 1;
        continue;
      }
      let operator;
      const opCode = selector.charCodeAt(index);
      if (opCode === 61) {
        operator = "equals";
        index += 1;
      } else if ((opCode === 42 || opCode === 94 || opCode === 36) && selector.charCodeAt(index + 1) === 61) {
        operator = opCode === 42 ? "contains" : opCode === 94 ? "startsWith" : "endsWith";
        index += 2;
      } else {
        return { ok: false, reason: "unsupported attribute operator", at: index };
      }
      index = skipWhitespace2(selector, index);
      const value = readAttributeValue(selector, index);
      if (!value.ok)
        return { ok: false, reason: "invalid attribute value", at: value.at };
      index = skipWhitespace2(selector, value.next);
      if (index >= selector.length || selector.charCodeAt(index) !== 93) {
        return { ok: false, reason: "unterminated attribute selector", at: index };
      }
      attributes2.push({ name: name.value, operator, value: value.value });
      index += 1;
      continue;
    }
    if (marker === 58) {
      if (!allowPseudos || !state.extended) {
        return { ok: false, reason: "unsupported selector syntax", at: index };
      }
      const pseudo = parsePseudo(selector, index, state);
      if (!pseudo.ok)
        return pseudo;
      compoundPseudos += 1;
      if (compoundPseudos > RECIPE_LIMITS.selectorPseudosPerCompound) {
        return { ok: false, reason: "compound has too many pseudo-classes", at: index };
      }
      pseudos2.push(pseudo.pseudo);
      index = pseudo.next;
      continue;
    }
    break;
  }
  if (tag === null && id === null && classes.length === 0 && attributes2.length === 0) {
    return { ok: false, reason: "empty compound selector", at: start };
  }
  return {
    ok: true,
    compound: { tag, id, classes, attributes: attributes2, pseudos: pseudos2 },
    next: index
  };
}
function parseSelector(selector, options = {}) {
  if (selector.length === 0)
    return { ok: false, reason: "empty selector", at: 0 };
  if (selector.length > RECIPE_LIMITS.selectorLength) {
    return { ok: false, reason: "selector too long", at: 0 };
  }
  const state = { extended: options.extended === true, pseudos: 0 };
  const groups = [];
  let compounds = [];
  let combinators = [];
  let index = 0;
  let steps = 0;
  while (index < selector.length) {
    index = skipWhitespace2(selector, index);
    if (index >= selector.length)
      break;
    if (selector.charCodeAt(index) === 44) {
      return { ok: false, reason: "empty selector group", at: index };
    }
    const compound = parseCompound(selector, index, state, true);
    if (!compound.ok)
      return compound;
    compounds.push(compound.compound);
    steps += 1;
    if (steps > RECIPE_LIMITS.selectorSteps) {
      return { ok: false, reason: "selector has too many steps", at: index };
    }
    index = compound.next;
    const beforeWhitespace = index;
    index = skipWhitespace2(selector, index);
    const hadWhitespace = index > beforeWhitespace;
    if (index >= selector.length)
      break;
    const code = selector.charCodeAt(index);
    if (code === 44) {
      groups.push({ compounds, combinators });
      compounds = [];
      combinators = [];
      index += 1;
      continue;
    }
    if (code === 62) {
      combinators.push("child");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length)
        return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (state.extended && code === 43) {
      combinators.push("adjacent");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length)
        return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (state.extended && code === 126) {
      combinators.push("sibling");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length)
        return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (hadWhitespace) {
      combinators.push("descendant");
      continue;
    }
    return { ok: false, reason: "unsupported selector syntax", at: index };
  }
  if (compounds.length === 0)
    return { ok: false, reason: "empty selector", at: index };
  groups.push({ compounds, combinators });
  return { ok: true, groups };
}
function attributeMatches(element, attribute) {
  const value = element.getAttribute(attribute.name);
  if (attribute.operator === "exists")
    return value !== void 0;
  if (value === void 0 || attribute.value === void 0)
    return false;
  switch (attribute.operator) {
    case "equals":
      return value === attribute.value;
    case "contains":
      return value.includes(attribute.value);
    case "startsWith":
      return value.startsWith(attribute.value);
    case "endsWith":
      return value.endsWith(attribute.value);
  }
  return false;
}
function consumeNode(state) {
  if (state.budget.exhausted)
    return false;
  if (!state.countVisits)
    return true;
  if (state.budget.nodes <= 0) {
    state.budget.exhausted = true;
    return false;
  }
  state.budget.nodes -= 1;
  return true;
}
function consumeOuterNode(state) {
  if (state.budget.exhausted)
    return false;
  if (state.budget.nodes <= 0) {
    state.budget.exhausted = true;
    return false;
  }
  state.budget.nodes -= 1;
  return true;
}
function parentElement(element) {
  const parent = element.parentNode;
  if (parent === null || parent.nodeType !== NodeType.ELEMENT_NODE || parent.tagName === null) {
    return null;
  }
  return parent;
}
function elementChildren(element) {
  const out = [];
  for (const child of element.childNodes) {
    if (child.nodeType === NodeType.ELEMENT_NODE)
      out.push(child);
  }
  return out;
}
function siblingInfoFor(element, state) {
  const cached = state.siblings.get(element);
  if (cached !== void 0)
    return cached;
  const rawParent = element.parentNode;
  const parent = rawParent !== null && rawParent.nodeType === NodeType.ELEMENT_NODE ? rawParent : null;
  if (parent === null) {
    const info = { elements: [element], index: 0 };
    state.siblings.set(element, info);
    return info;
  }
  const elements = [];
  let found = -1;
  for (const child of parent.childNodes) {
    if (child.nodeType !== NodeType.ELEMENT_NODE)
      continue;
    if (!consumeNode(state))
      return void 0;
    if (child === element)
      found = elements.length;
    elements.push(child);
  }
  if (found < 0)
    found = 0;
  for (let index = 0; index < elements.length; index += 1) {
    const sibling = elements[index];
    if (sibling !== void 0)
      state.siblings.set(sibling, { elements, index });
  }
  return state.siblings.get(element);
}
function nthFormulaMatches(formula, position) {
  switch (formula.kind) {
    case "index":
      return position === formula.index;
    case "odd":
      return position % 2 === 1;
    case "even":
      return position % 2 === 0;
    case "anb": {
      const delta = position - formula.b;
      if (delta % formula.a !== 0)
        return false;
      const k = delta / formula.a;
      return Number.isInteger(k) && k >= 0;
    }
  }
}
function containsText(element, needle, state) {
  let tail = "";
  const stack = [];
  for (let index = element.childNodes.length - 1; index >= 0; index -= 1) {
    const first = element.childNodes[index];
    if (first !== void 0)
      stack.push(first);
  }
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === void 0)
      break;
    if (!consumeNode(state))
      return false;
    if (current.nodeType === NodeType.TEXT_NODE) {
      const text = current.text;
      if (text.length === 0)
        continue;
      if (state.budget.textChars <= 0) {
        state.budget.exhausted = true;
        return false;
      }
      if (text.length > state.budget.textChars) {
        state.budget.exhausted = true;
        return false;
      }
      state.budget.textChars -= text.length;
      const windowText = tail + text;
      if (windowText.includes(needle))
        return true;
      const keep = needle.length - 1;
      tail = keep > 0 ? windowText.slice(Math.max(0, windowText.length - keep)) : "";
      continue;
    }
    if (current.nodeType === NodeType.ELEMENT_NODE) {
      for (let index = current.childNodes.length - 1; index >= 0; index -= 1) {
        const child = current.childNodes[index];
        if (child !== void 0)
          stack.push(child);
      }
    }
  }
  return false;
}
function elementMatches(element, compound, state) {
  if (compound.tag !== null && compound.tag !== "*") {
    if (element.tagName.toLowerCase() !== compound.tag)
      return false;
  }
  if (compound.id !== null && element.getAttribute("id") !== compound.id)
    return false;
  for (const className of compound.classes) {
    if (!element.classList.contains(className))
      return false;
  }
  for (const attribute of compound.attributes) {
    if (!attributeMatches(element, attribute))
      return false;
  }
  for (const pseudo of compound.pseudos) {
    if (state.budget.exhausted)
      return false;
    switch (pseudo.kind) {
      case "not":
        if (elementMatches(element, pseudo.compound, state))
          return false;
        break;
      case "nth-child": {
        const info = siblingInfoFor(element, state);
        if (info === void 0)
          return false;
        if (!nthFormulaMatches(pseudo.formula, info.index + 1))
          return false;
        break;
      }
      case "contains":
        if (!containsText(element, pseudo.text, state))
          return false;
        break;
      case "has": {
        let matched = false;
        const stack = [];
        const children = elementChildren(element);
        for (let index = children.length - 1; index >= 0; index -= 1) {
          const child = children[index];
          if (child !== void 0)
            stack.push(child);
        }
        while (stack.length > 0) {
          const candidate = stack.pop();
          if (candidate === void 0)
            break;
          if (!consumeNode(state))
            return false;
          if (elementMatches(candidate, pseudo.compound, state)) {
            matched = true;
            break;
          }
          const nested = elementChildren(candidate);
          for (let index = nested.length - 1; index >= 0; index -= 1) {
            const child = nested[index];
            if (child !== void 0)
              stack.push(child);
          }
        }
        if (!matched)
          return false;
        break;
      }
    }
  }
  return true;
}
function matchesGroup(element, group, state) {
  let index = group.compounds.length - 1;
  const last = group.compounds[index];
  if (last === void 0 || !elementMatches(element, last, state))
    return false;
  let node = element;
  while (index > 0) {
    const combinator = group.combinators[index - 1];
    const next = group.compounds[index - 1];
    if (combinator === void 0 || next === void 0 || node === null)
      return false;
    if (state.budget.exhausted)
      return false;
    if (combinator === "child") {
      if (!consumeNode(state))
        return false;
      node = parentElement(node);
      if (node === null || !elementMatches(node, next, state))
        return false;
    } else if (combinator === "adjacent" || combinator === "sibling") {
      const info = siblingInfoFor(node, state);
      if (info === void 0)
        return false;
      if (combinator === "adjacent") {
        if (info.index === 0)
          return false;
        const previous = info.elements[info.index - 1];
        if (previous === void 0)
          return false;
        if (!consumeNode(state))
          return false;
        if (!elementMatches(previous, next, state))
          return false;
        node = previous;
      } else {
        let matched = null;
        for (let siblingIndex = info.index - 1; siblingIndex >= 0; siblingIndex -= 1) {
          if (!consumeNode(state))
            return false;
          const candidate = info.elements[siblingIndex];
          if (candidate === void 0)
            continue;
          if (elementMatches(candidate, next, state)) {
            matched = candidate;
            break;
          }
        }
        if (matched === null)
          return false;
        node = matched;
      }
    } else {
      let ancestor = parentElement(node);
      while (ancestor !== null) {
        if (!consumeNode(state))
          return false;
        if (elementMatches(ancestor, next, state))
          break;
        ancestor = parentElement(ancestor);
      }
      if (ancestor === null)
        return false;
      node = ancestor;
    }
    index -= 1;
  }
  return true;
}
function matchesAny(element, groups, state) {
  for (const group of groups) {
    if (state.budget.exhausted)
      return false;
    if (matchesGroup(element, group, state))
      return true;
  }
  return false;
}
function groupsUseExtendedFeatures(groups) {
  for (const group of groups) {
    for (const combinator of group.combinators) {
      if (combinator === "adjacent" || combinator === "sibling")
        return true;
    }
    for (const compound of group.compounds) {
      if (compound.pseudos.length > 0)
        return true;
    }
  }
  return false;
}
function selectElements(root, groups, includeRoot, maxResults = RECIPE_LIMITS.items, options = {}) {
  const elements = [];
  let truncated = false;
  let budgetExceeded = false;
  const state = {
    budget: {
      nodes: RECIPE_LIMITS.selectorNodes,
      textChars: RECIPE_LIMITS.selectorTextChars,
      exhausted: false
    },
    countVisits: options.extended === true || groupsUseExtendedFeatures(groups),
    siblings: /* @__PURE__ */ new WeakMap()
  };
  const stack = [];
  if (includeRoot)
    stack.push(root);
  const children = elementChildren(root);
  for (let index = children.length - 1; index >= 0; index -= 1) {
    const child = children[index];
    if (child !== void 0)
      stack.push(child);
  }
  while (stack.length > 0) {
    const element = stack.pop();
    if (element === void 0)
      break;
    if (!consumeOuterNode(state)) {
      truncated = true;
      budgetExceeded = true;
      break;
    }
    if (matchesAny(element, groups, state)) {
      elements.push(element);
      if (elements.length > maxResults) {
        truncated = true;
        break;
      }
    }
    if (state.budget.exhausted) {
      truncated = true;
      budgetExceeded = true;
      break;
    }
    const nested = elementChildren(element);
    for (let index = nested.length - 1; index >= 0; index -= 1) {
      const child = nested[index];
      if (child !== void 0)
        stack.push(child);
    }
  }
  return { elements, truncated, budgetExceeded };
}

// packages/extensions-sdk/dist/recipe/template.js
function isParamStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95;
}
function isParamPart(code) {
  return isParamStart(code) || code >= 48 && code <= 57;
}
function parseTemplate(template) {
  const names = [];
  const seen = /* @__PURE__ */ new Set();
  let index = 0;
  while (index < template.length) {
    const open = template.indexOf("{", index);
    if (open < 0) {
      const stray2 = template.indexOf("}", index);
      if (stray2 >= 0)
        return { ok: false, reason: "stray }", at: stray2 };
      break;
    }
    const stray = template.indexOf("}", index);
    if (stray >= 0 && stray < open)
      return { ok: false, reason: "stray }", at: stray };
    const close = template.indexOf("}", open + 1);
    if (close < 0)
      return { ok: false, reason: "unterminated {", at: open };
    const name = template.slice(open + 1, close);
    if (name.length === 0)
      return { ok: false, reason: "empty placeholder", at: open };
    if (!isParamStart(name.charCodeAt(0))) {
      return { ok: false, reason: "placeholder must start with a letter or _", at: open + 1 };
    }
    for (let offset = 1; offset < name.length; offset += 1) {
      if (!isParamPart(name.charCodeAt(offset))) {
        return { ok: false, reason: "placeholder has an invalid character", at: open + 1 + offset };
      }
    }
    if (name.includes("{"))
      return { ok: false, reason: "nested {", at: open };
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
    index = close + 1;
  }
  return { ok: true, names };
}
function pushHexByte(out, byte) {
  const hex = "0123456789ABCDEF";
  out.push("%", hex[byte >> 4 & 15] ?? "0", hex[byte & 15] ?? "0");
}
function pushCodePoint(out, codePoint) {
  if (codePoint >= 65 && codePoint <= 90 || codePoint >= 97 && codePoint <= 122 || codePoint >= 48 && codePoint <= 57 || codePoint === 45 || codePoint === 46 || codePoint === 95 || codePoint === 126) {
    out.push(String.fromCharCode(codePoint));
    return;
  }
  if (codePoint <= 127) {
    pushHexByte(out, codePoint);
    return;
  }
  if (codePoint <= 2047) {
    pushHexByte(out, 192 | codePoint >> 6);
    pushHexByte(out, 128 | codePoint & 63);
    return;
  }
  if (codePoint <= 65535) {
    pushHexByte(out, 224 | codePoint >> 12);
    pushHexByte(out, 128 | codePoint >> 6 & 63);
    pushHexByte(out, 128 | codePoint & 63);
    return;
  }
  pushHexByte(out, 240 | codePoint >> 18);
  pushHexByte(out, 128 | codePoint >> 12 & 63);
  pushHexByte(out, 128 | codePoint >> 6 & 63);
  pushHexByte(out, 128 | codePoint & 63);
}
function percentEncode(value) {
  const out = [];
  let index = 0;
  while (index < value.length) {
    const code = value.charCodeAt(index);
    let codePoint = code;
    if (code >= 55296 && code <= 56319) {
      const low = index + 1 < value.length ? value.charCodeAt(index + 1) : 0;
      if (low >= 56320 && low <= 57343) {
        codePoint = (code - 55296 << 10) + (low - 56320) + 65536;
        index += 1;
      } else {
        codePoint = 65533;
      }
    } else if (code >= 56320 && code <= 57343) {
      codePoint = 65533;
    }
    pushCodePoint(out, codePoint);
    index += 1;
  }
  return out.join("");
}
function substitute(template, values, encode2) {
  const parsed = parseTemplate(template);
  if (!parsed.ok)
    return { ok: false, missing: "" };
  const parts = [];
  let index = 0;
  while (index < template.length) {
    const open = template.indexOf("{", index);
    if (open < 0) {
      parts.push(template.slice(index));
      break;
    }
    parts.push(template.slice(index, open));
    const close = template.indexOf("}", open + 1);
    const name = template.slice(open + 1, close);
    const value = values[name];
    if (value === void 0)
      return { ok: false, missing: name };
    parts.push(encode2 ? percentEncode(value) : value);
    index = close + 1;
  }
  return { ok: true, value: parts.join("") };
}
function substituteTemplate(template, values) {
  return substitute(template, values, true);
}
function substituteTemplateRaw(template, values) {
  return substitute(template, values, false);
}

// packages/extensions-sdk/dist/recipe/step-ref.js
var STEP_REF = /^\$\{step([0-9]{1,3})\.body\.([^{}]+)\}$/;
function parseRecipeStepRef(value) {
  const match = STEP_REF.exec(value);
  if (match === null) {
    return {
      ok: false,
      reason: "must be one ${stepN.body.<field-path>} reference (no expressions or other outputs)"
    };
  }
  const rawIndex = match[1] ?? "";
  if (rawIndex.length > 1 && rawIndex.startsWith("0")) {
    return { ok: false, reason: "step index must not have leading zeros" };
  }
  const stepIndex = Number(rawIndex);
  if (!Number.isSafeInteger(stepIndex) || stepIndex < 0) {
    return { ok: false, reason: "step index is invalid" };
  }
  const path = match[2] ?? "";
  if (path.length === 0 || !parseJsonPath(path, false).ok) {
    return {
      ok: false,
      reason: "must select one bounded stage output field path (for example data.id)"
    };
  }
  return { ok: true, stepIndex, path };
}

// packages/extensions-sdk/dist/recipe/schema.js
var httpsUrlSchema = z3.url({
  protocol: /^https$/,
  error: "must be an https URL"
});
var rootPathSchema = z3.string({ error: "must be a JSON path" }).min(1).max(512).refine(isJsonRootPath, {
  error: "must be a JSON path starting with json (for example json.data[])"
});
var jsonItemsSchema = z3.union([rootPathSchema, z3.array(rootPathSchema).min(2).max(3)], {
  error: "must be a JSON path, or two or three of them"
});
var itemPathSchema = z3.string({ error: "must be a JSON path" }).min(1).max(512).refine(isJsonItemPath, {
  error: "must be a JSON path relative to the item (for example title or data[0].id)"
});
var selectorSchemaV1 = z3.string({ error: "must be a CSS selector" }).min(1).max(RECIPE_LIMITS.selectorLength).refine((value) => parseSelector(value).ok, {
  error: "must be a supported CSS selector (tag, .class, #id, [attr], >, space, comma)"
});
var selectorSchemaV2 = z3.string({ error: "must be a CSS selector" }).min(1).max(RECIPE_LIMITS.selectorLength).refine((value) => parseSelector(value, { extended: true }).ok, {
  error: "must be a supported v2 CSS selector (tag, .class, #id, [attr], >, space, comma, +, ~, :not, :nth-child, :contains, :has)"
});
var templateSchema = z3.string({ error: "must be a template string" }).min(1).max(RECIPE_LIMITS.templateLength).refine((value) => parseTemplate(value).ok, { error: "must contain well-formed {placeholders}" });
var transformSchemaV1 = z3.enum(RECIPE_TRANSFORMS_V1, {
  error: `must be one of: ${RECIPE_TRANSFORMS_V1.join(", ")}`
});
var transformNameV2Schema = z3.enum(RECIPE_TRANSFORM_STRING_NAMES_V2, {
  error: `must be one of: ${RECIPE_TRANSFORM_STRING_NAMES_V2.join(", ")} or a bounded descriptor`
});
var transformDescriptorV2Schema = z3.union([
  z3.strictObject({
    name: z3.literal("path-segment"),
    index: z3.number().int().min(0).max(RECIPE_LIMITS.transformParts - 1).optional()
  }),
  z3.strictObject({
    name: z3.literal("split"),
    separator: z3.string().min(1).max(RECIPE_LIMITS.transformSeparatorLength),
    index: z3.number().int().min(0).max(RECIPE_LIMITS.transformParts - 1)
  }),
  z3.strictObject({
    name: z3.literal("replace"),
    pattern: z3.string().min(1).max(RECIPE_LIMITS.transformPatternLength),
    replacement: z3.string().max(RECIPE_LIMITS.transformReplacementLength)
  })
]);
var transformSchemaV2 = z3.union([transformNameV2Schema, transformDescriptorV2Schema]);
var paramNameSchema = z3.string().min(1).max(64).refine((name) => {
  const parsed = parseTemplate(`{${name}}`);
  return parsed.ok && parsed.names.length === 1 && parsed.names[0] === name;
}, { error: "must be a placeholder name (letters, digits and _, starting with a letter or _)" });
var contextNameSchema = z3.string().min(1).max(32).refine((name) => {
  const parsed = parseTemplate(`{${name}}`);
  return parsed.ok && parsed.names.length === 1 && parsed.names[0] === name;
}, { error: "must be a placeholder name (letters, digits and _, starting with a letter or _)" });
function isAllDigits(value) {
  if (value.length === 0)
    return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 48 || code > 57)
      return false;
  }
  return true;
}
function isSemver(value) {
  const parts = value.split(".");
  return parts.length === 3 && parts.every(isAllDigits);
}
function isSlug(value) {
  if (value.length === 0 || value.length > 64)
    return false;
  let previousHyphen = true;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const isLower = code >= 97 && code <= 122;
    const isDigit3 = code >= 48 && code <= 57;
    if (isLower || isDigit3) {
      previousHyphen = false;
      continue;
    }
    if (code === 45 && !previousHyphen) {
      previousHyphen = true;
      continue;
    }
    return false;
  }
  return !previousHyphen;
}
var paramSpecSchema = z3.strictObject({
  type: z3.enum(RECIPE_PARAM_TYPES, { error: "must be string, integer or boolean" }),
  required: z3.boolean().optional(),
  default: z3.union([z3.string(), z3.number(), z3.boolean()]).optional(),
  min: z3.number().optional(),
  max: z3.number().optional(),
  minLength: z3.number().int().nonnegative().optional(),
  maxLength: z3.number().int().nonnegative().optional(),
  enum: z3.array(z3.union([z3.string(), z3.number(), z3.boolean()])).min(1).max(50).optional()
}).superRefine((spec, ctx) => {
  if (spec.type === "string") {
    if (spec.min !== void 0 || spec.max !== void 0) {
      ctx.addIssue({ code: "custom", message: "min/max apply to integer params only" });
    }
    if (spec.minLength !== void 0 && spec.maxLength !== void 0) {
      if (spec.minLength > spec.maxLength) {
        ctx.addIssue({ code: "custom", message: "minLength must not exceed maxLength" });
      }
    }
    if (spec.default !== void 0 && typeof spec.default !== "string") {
      ctx.addIssue({ code: "custom", message: "default must be a string", path: ["default"] });
    }
    if (spec.enum !== void 0 && spec.enum.some((entry) => typeof entry !== "string")) {
      ctx.addIssue({ code: "custom", message: "enum entries must be strings", path: ["enum"] });
    }
    return;
  }
  if (spec.type === "integer") {
    if (spec.minLength !== void 0 || spec.maxLength !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "minLength/maxLength apply to string params only"
      });
    }
    if (spec.min !== void 0 && spec.max !== void 0 && spec.min > spec.max) {
      ctx.addIssue({ code: "custom", message: "min must not exceed max" });
    }
    if (spec.default !== void 0) {
      if (typeof spec.default !== "number" || !Number.isInteger(spec.default)) {
        ctx.addIssue({
          code: "custom",
          message: "default must be an integer",
          path: ["default"]
        });
      }
    }
    if (spec.enum !== void 0 && spec.enum.some((entry) => !Number.isInteger(entry))) {
      ctx.addIssue({ code: "custom", message: "enum entries must be integers", path: ["enum"] });
    }
    return;
  }
  if (spec.min !== void 0 || spec.max !== void 0) {
    ctx.addIssue({ code: "custom", message: "min/max apply to integer params only" });
  }
  if (spec.minLength !== void 0 || spec.maxLength !== void 0) {
    ctx.addIssue({ code: "custom", message: "minLength/maxLength apply to string params only" });
  }
  if (spec.default !== void 0 && typeof spec.default !== "boolean") {
    ctx.addIssue({ code: "custom", message: "default must be a boolean", path: ["default"] });
  }
  if (spec.enum !== void 0 && spec.enum.some((entry) => typeof entry !== "boolean")) {
    ctx.addIssue({ code: "custom", message: "enum entries must be booleans", path: ["enum"] });
  }
});
var paramSpecSchemaV2 = z3.strictObject({
  type: z3.enum(RECIPE_PARAM_TYPES, { error: "must be string, integer or boolean" }),
  required: z3.boolean().optional(),
  default: z3.union([z3.string(), z3.number(), z3.boolean()]).optional(),
  min: z3.number().optional(),
  max: z3.number().optional(),
  minLength: z3.number().int().nonnegative().optional(),
  maxLength: z3.number().int().nonnegative().optional(),
  enum: z3.array(z3.union([z3.string(), z3.number(), z3.boolean()])).min(1).max(50).optional(),
  /** A bounded prior-step parameter ref (`${step0.body.data.id}`), v2 multi-step only. */
  from: z3.string().min(1).max(RECIPE_LIMITS.templateLength).optional()
}).superRefine((spec, ctx) => {
  const { from: _ignoredFrom, ...baseSpec } = spec;
  const base = paramSpecSchema.safeParse(baseSpec);
  if (!base.success) {
    for (const issue of base.error.issues) {
      ctx.addIssue({
        code: "custom",
        message: issue.message,
        path: issue.path
      });
    }
  }
  if (spec.from === void 0)
    return;
  const ref = parseRecipeStepRef(spec.from);
  if (!ref.ok) {
    ctx.addIssue({ code: "custom", message: ref.reason, path: ["from"] });
  }
  if (spec.default !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "a referenced param cannot also declare a default",
      path: ["default"]
    });
  }
});
var paramsSchemaV2 = z3.record(z3.string(), paramSpecSchemaV2).superRefine((params, ctx) => {
  for (const name of Object.keys(params)) {
    const parsed = parseTemplate(`{${name}}`);
    if (!parsed.ok || parsed.names[0] !== name) {
      ctx.addIssue({
        code: "custom",
        message: "param names must be letters, digits and _, starting with a letter or _",
        path: [name]
      });
    }
  }
});
var paramsSchema = z3.record(z3.string(), paramSpecSchema).superRefine((params, ctx) => {
  for (const name of Object.keys(params)) {
    const parsed = parseTemplate(`{${name}}`);
    if (!parsed.ok || parsed.names[0] !== name) {
      ctx.addIssue({
        code: "custom",
        message: "param names must be letters, digits and _, starting with a letter or _",
        path: [name]
      });
    }
  }
});
var headersSchema = z3.record(z3.string(), z3.string().max(RECIPE_LIMITS.headerLength)).superRefine((headers, ctx) => {
  const allowed = RECIPE_ALLOWED_HEADERS;
  for (const [name, value] of Object.entries(headers)) {
    if (!allowed.includes(name.toLowerCase())) {
      ctx.addIssue({
        code: "custom",
        message: `header is not allowed; use one of: ${RECIPE_ALLOWED_HEADERS.join(", ")}`,
        path: [name]
      });
    }
    let hasControl = false;
    for (let index = 0; index < value.length; index += 1) {
      const code = value.charCodeAt(index);
      if (code < 32 || code === 127)
        hasControl = true;
    }
    if (hasControl) {
      ctx.addIssue({
        code: "custom",
        message: "header value must not contain control characters",
        path: [name]
      });
    }
  }
});
var requestUrlField = z3.string().min(1).max(RECIPE_LIMITS.urlLength).refine((value) => value.startsWith("https://"), {
  error: "must start with https:// (the scheme cannot be templated)"
});
var requestShape = {
  url: requestUrlField,
  params: paramsSchema.default({}),
  headers: headersSchema.optional(),
  timeoutMs: z3.number().int().min(1e3).max(RECIPE_MAX_TIMEOUT_MS).optional()
};
var requestShapeV2 = {
  ...requestShape,
  params: paramsSchemaV2.default({})
};
function refineRequest(request, ctx) {
  const parsed = parseTemplate(request.url);
  if (!parsed.ok) {
    ctx.addIssue({ code: "custom", message: parsed.reason, path: ["url"] });
    return;
  }
  const declared = Object.keys(request.params);
  for (const name of parsed.names) {
    if (!declared.includes(name)) {
      ctx.addIssue({
        code: "custom",
        message: `placeholder {${name}} is not a declared param`,
        path: ["url"]
      });
    }
  }
}
var requestSchema = z3.strictObject({
  method: z3.literal("GET", { error: "only GET is supported" }).default("GET"),
  ...requestShape
}).superRefine(refineRequest);
var bodyFieldNameSchema = z3.string().min(1).max(64).refine((value) => /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(value), {
  error: "must be a safe field name"
});
var bodyFieldValueSchema = z3.union([
  z3.string().max(RECIPE_LIMITS.bodyValueLength),
  z3.number().refine(Number.isFinite, { error: "must be a finite number" }),
  z3.boolean(),
  z3.strictObject({ param: paramNameSchema })
]);
var bodyFieldsSchema = z3.record(bodyFieldNameSchema, bodyFieldValueSchema).refine((fields) => Object.keys(fields).length <= RECIPE_LIMITS.requestBodyFields, {
  message: `body has more than ${RECIPE_LIMITS.requestBodyFields} fields`
});
var graphqlOperationNameSchema = z3.string().min(1).max(64).refine((value) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(value), {
  error: "must be a GraphQL operation name"
});
var graphqlBodySchema = z3.strictObject({
  kind: z3.literal("graphql"),
  operationName: graphqlOperationNameSchema,
  document: z3.string().min(1).max(RECIPE_LIMITS.graphqlDocumentLength),
  variables: bodyFieldsSchema.optional()
}).superRefine((body, ctx) => {
  const problem = readOnlyGraphqlDocumentProblem(body.document, body.operationName);
  if (problem !== void 0) {
    ctx.addIssue({ code: "custom", message: problem, path: ["document"] });
    return;
  }
  const declaredVariables = new Set(Object.keys(body.variables ?? {}));
  for (const name of graphqlDocumentVariableNames(body.document)) {
    if (!declaredVariables.has(name)) {
      ctx.addIssue({
        code: "custom",
        message: `GraphQL variable $${name} is not declared in variables`,
        path: ["variables"]
      });
      return;
    }
  }
});
var bodyV2Schema = z3.discriminatedUnion("kind", [
  z3.strictObject({ kind: z3.literal("form"), fields: bodyFieldsSchema }),
  z3.strictObject({ kind: z3.literal("json"), fields: bodyFieldsSchema }),
  graphqlBodySchema
]);
var sessionSlotNameSchema = z3.string().min(1).max(32).refine((value) => /^[a-z0-9][a-z0-9-]*$/.test(value), {
  error: "must be a lowercase slot name"
});
var requestStateSchema = z3.strictObject({
  cookies: z3.literal("isolated").optional(),
  token: z3.strictObject({
    slot: sessionSlotNameSchema,
    header: z3.enum(["authorization", "cookie"]),
    scheme: z3.enum(["bearer"]).optional()
  }).refine((token) => token.scheme === void 0 || token.header === "authorization", {
    message: "scheme applies to the authorization header only",
    path: ["scheme"]
  }).optional()
}).refine((state) => state.cookies !== void 0 || state.token !== void 0, {
  message: "state must declare cookies or a token slot"
});
function checkBodyValueParams(fields, params, ctx, path) {
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value === "object" && value !== null && "param" in value) {
      const param = value.param;
      if (typeof param !== "string" || !Object.prototype.hasOwnProperty.call(params, param)) {
        ctx.addIssue({
          code: "custom",
          message: `body field "${name}" references an undeclared param`,
          path: [...path, name]
        });
      }
    }
  }
}
function refineRequestV2(request, ctx) {
  refineRequest(request, ctx);
  const authority = /^https:\/\/([^/?#]+)/.exec(request.url)?.[1];
  if (authority === void 0 || authority.includes("{")) {
    ctx.addIssue({
      code: "custom",
      message: "the request host must be a static https origin",
      path: ["url"]
    });
  } else if (authority.includes(":")) {
    ctx.addIssue({
      code: "custom",
      message: "the request host must not carry a port",
      path: ["url"]
    });
  }
  if (request.url.includes("#")) {
    ctx.addIssue({
      code: "custom",
      message: "a request URL may not carry a fragment",
      path: ["url"]
    });
  }
  const query = request.url.includes("?") ? request.url.slice(request.url.indexOf("?") + 1) : "";
  for (const part of query.split("&")) {
    const name = part.split("=")[0] ?? "";
    if (name.includes("{")) {
      ctx.addIssue({
        code: "custom",
        message: "a query parameter name may not be templated",
        path: ["url"]
      });
    }
  }
  const body = request.body;
  if (request.method === "POST") {
    if (body === void 0) {
      ctx.addIssue({
        code: "custom",
        message: "a POST request must declare its body",
        path: ["body"]
      });
    }
  } else if (body !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "only POST requests may declare a body",
      path: ["body"]
    });
  }
  if (body !== void 0) {
    if (body.kind === "graphql") {
      checkBodyValueParams(body.variables ?? {}, request.params, ctx, ["body", "variables"]);
    } else {
      checkBodyValueParams(body.fields, request.params, ctx, [
        "body",
        "fields"
      ]);
    }
  }
}
var requestV2Schema = z3.strictObject({
  method: z3.enum(RECIPE_REQUEST_METHODS, { error: "must be GET, HEAD or POST" }),
  ...requestShapeV2,
  body: bodyV2Schema.optional(),
  contextHeaders: z3.array(z3.enum(RECIPE_CONTEXT_HEADERS)).max(RECIPE_CONTEXT_HEADERS.length).refine((headers) => new Set(headers).size === headers.length, {
    message: "contextHeaders must not repeat"
  }).optional(),
  state: requestStateSchema.optional()
}).superRefine(refineRequestV2);
var languageQueryParamSchema = z3.string().min(1).max(64).refine((name) => /^[A-Za-z0-9_.[\]]+$/.test(name), {
  error: "must be a query parameter name"
});
var languagePlanSchema = z3.discriminatedUnion("mode", [
  z3.strictObject({ mode: z3.literal("none") }),
  z3.strictObject({
    mode: z3.literal("one"),
    queryParam: languageQueryParamSchema
  }),
  z3.strictObject({
    mode: z3.literal("repeated"),
    queryParam: languageQueryParamSchema
  }),
  z3.strictObject({
    mode: z3.literal("full-feed"),
    localFilter: z3.literal("chapter-language").optional()
  })
]);
var stepV2Schema = z3.strictObject({
  method: z3.enum(RECIPE_REQUEST_METHODS, { error: "must be GET, HEAD or POST" }),
  ...requestShapeV2,
  body: bodyV2Schema.optional(),
  contextHeaders: z3.array(z3.enum(RECIPE_CONTEXT_HEADERS)).max(RECIPE_CONTEXT_HEADERS.length).refine((headers) => new Set(headers).size === headers.length, {
    message: "contextHeaders must not repeat"
  }).optional(),
  state: requestStateSchema.optional(),
  language: languagePlanSchema.optional()
}).superRefine(refineRequestV2);
var pagePaginationSchema = z3.strictObject({
  mode: z3.literal("page"),
  pageParam: paramNameSchema,
  limitParam: paramNameSchema.optional(),
  totalPath: rootPathSchema.optional()
});
var offsetPaginationSchema = z3.strictObject({
  mode: z3.literal("offset"),
  pageParam: paramNameSchema,
  limitParam: paramNameSchema,
  offsetParam: paramNameSchema,
  totalPath: rootPathSchema.optional()
});
var cursorPaginationSchema = z3.strictObject({
  mode: z3.literal("cursor"),
  cursorParam: paramNameSchema,
  nextPagePath: rootPathSchema
});
var paginationSchema = z3.discriminatedUnion("mode", [
  pagePaginationSchema,
  offsetPaginationSchema,
  cursorPaginationSchema
]);
var literalEqualsSchema = z3.union([
  z3.string().max(RECIPE_LIMITS.stringLength),
  z3.number().refine(Number.isFinite, { error: "must be a finite number" }),
  z3.boolean(),
  z3.null()
]);
var firstWhereSchema = z3.strictObject({
  field: itemPathSchema,
  equals: literalEqualsSchema,
  select: itemPathSchema.optional()
});
var jsonPathSelectionV2Schema = z3.strictObject({
  path: itemPathSchema,
  transform: transformSchemaV2.optional(),
  sortBy: itemPathSchema.optional(),
  order: z3.enum(["asc", "desc"]).optional(),
  select: itemPathSchema.optional(),
  firstWhere: firstWhereSchema.optional()
}).superRefine((selection, ctx) => {
  if (selection.sortBy === void 0) {
    if (selection.order !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "order requires sortBy",
        path: ["order"]
      });
    }
    if (selection.select !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "select requires sortBy",
        path: ["select"]
      });
    }
  }
  if (selection.select !== void 0 && selection.firstWhere !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "select cannot be combined with firstWhere (use firstWhere.select)",
      path: ["select"]
    });
  }
});
var jsonMapValueSchema = z3.union([
  itemPathSchema,
  z3.strictObject({ path: itemPathSchema, transform: transformSchemaV1.optional() }),
  z3.strictObject({ template: templateSchema, transform: transformSchemaV1.optional() })
]);
var jsonMapValueV2Schema = z3.union([
  itemPathSchema,
  jsonPathSelectionV2Schema,
  z3.strictObject({ template: templateSchema, transform: transformSchemaV2.optional() })
]);
var htmlMapValueSchema = z3.strictObject({
  selector: selectorSchemaV1.optional(),
  attr: z3.string().min(1).max(64).optional(),
  transform: transformSchemaV1.optional()
});
var htmlMapValueV2Schema = z3.strictObject({
  selector: selectorSchemaV2.optional(),
  attr: z3.string().min(1).max(64).optional(),
  transform: transformSchemaV2.optional()
});
var operationBaseFields = {
  request: requestSchema,
  baseUrl: httpsUrlSchema.optional(),
  pagination: paginationSchema.optional(),
  /**
   * Host-derived per-page Referer opt-in. Only the `pages` operation may
   * declare it; the engine derives `referer = <op origin>/` for its pages.
   */
  imageReferer: z3.literal("origin").optional()
};
var jsonOperationSchema = z3.strictObject({
  response: z3.literal("json"),
  ...operationBaseFields,
  items: rootPathSchema,
  context: z3.record(contextNameSchema, rootPathSchema).refine((value) => Object.keys(value).length <= RECIPE_LIMITS.contextEntries, {
    message: `context has more than ${RECIPE_LIMITS.contextEntries} entries`
  }).optional(),
  map: z3.record(z3.string(), jsonMapValueSchema)
});
var htmlOperationSchema = z3.strictObject({
  response: z3.literal("html"),
  ...operationBaseFields,
  items: selectorSchemaV1,
  map: z3.record(z3.string(), htmlMapValueSchema)
});
var operationSchema = z3.discriminatedUnion("response", [
  jsonOperationSchema,
  htmlOperationSchema
]);
var operationV2BaseFields = {
  request: requestV2Schema.optional(),
  /** Ordered multi-step request plan; mutually exclusive with `request`. */
  steps: z3.array(stepV2Schema).min(1).max(RECIPE_LIMITS.steps, {
    message: `an operation may declare at most ${RECIPE_LIMITS.steps} steps`
  }).optional(),
  baseUrl: httpsUrlSchema.optional(),
  pagination: paginationSchema.optional(),
  language: languagePlanSchema.optional(),
  /** Host-derived per-page Referer opt-in. Only the `pages` operation may declare it. */
  imageReferer: z3.literal("origin").optional(),
  /** The top of the source's own score range for `communityScore`; 10 when left out. */
  scoreScale: z3.literal(RECIPE_SCORE_SCALES).optional()
};
var jsonOperationV2Schema = z3.strictObject({
  response: z3.literal("json"),
  ...operationV2BaseFields,
  items: jsonItemsSchema,
  context: z3.record(contextNameSchema, rootPathSchema).refine((value) => Object.keys(value).length <= RECIPE_LIMITS.contextEntries, {
    message: `context has more than ${RECIPE_LIMITS.contextEntries} entries`
  }).optional(),
  map: z3.record(z3.string(), jsonMapValueV2Schema)
});
var htmlOperationV2Schema = z3.strictObject({
  response: z3.literal("html"),
  ...operationV2BaseFields,
  items: selectorSchemaV2,
  map: z3.record(z3.string(), htmlMapValueV2Schema)
});
var operationV2Schema = z3.discriminatedUnion("response", [
  jsonOperationV2Schema,
  htmlOperationV2Schema
]);
var GENRE_SECTION_ID_PATTERN = /^genre-[a-z0-9]+(?:-[a-z0-9]+)*$/;
function isSafeRecipeGenreValue(value) {
  if (value.length === 0 || value.length > RECIPE_LIMITS.genreParamLength)
    return false;
  if (value.trim() !== value)
    return false;
  if (value === "." || value === ".." || value.includes(".."))
    return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const char = value[index];
    if (code <= 31 || code === 127 || char === "/" || char === "\\" || char === "?" || char === "#" || char === "&" || char === ";" || char === "@" || char === "%" || char === ":") {
      return false;
    }
  }
  return true;
}
var genreSectionItemSchema = z3.strictObject({
  id: z3.string({ error: "genre id must be a string" }).min(1).max(64).refine((value) => GENRE_SECTION_ID_PATTERN.test(value), {
    error: "genre id must be a lowercase slug starting with genre- (for example genre-action)"
  }),
  title: z3.string({ error: "genre title must be a string" }).min(1).max(80),
  genre: z3.string({ error: "genre param value must be a string" }).min(1).max(RECIPE_LIMITS.genreParamLength).refine(isSafeRecipeGenreValue, {
    error: "genre value must not contain slashes, backslashes, URL delimiters, percent signs, control characters or dot segments"
  })
});
var sectionsSchema = z3.strictObject({
  latest: z3.strictObject({
    operation: z3.literal("browseLatest", {
      error: "latest must reference the browseLatest operation"
    })
  }).optional(),
  popular: z3.strictObject({
    operation: z3.literal("browsePopular", {
      error: "popular must reference the browsePopular operation"
    })
  }).optional(),
  trending: z3.strictObject({
    operation: z3.literal("browseTrending", {
      error: "trending must reference the browseTrending operation"
    })
  }).optional(),
  recent: z3.strictObject({
    operation: z3.literal("browseRecent", {
      error: "recent must reference the browseRecent operation"
    })
  }).optional(),
  topRated: z3.strictObject({
    operation: z3.literal("browseTopRated", {
      error: "topRated must reference the browseTopRated operation"
    })
  }).optional(),
  finished: z3.strictObject({
    operation: z3.literal("browseFinished", {
      error: "finished must reference the browseFinished operation"
    })
  }).optional(),
  genres: z3.strictObject({
    operation: z3.literal("browseGenre", {
      error: "genres must reference the browseGenre operation"
    }),
    items: z3.array(genreSectionItemSchema, { error: "genres.items must be an array" }).min(1, { error: "genres.items must not be empty" }).max(RECIPE_LIMITS.genres, {
      error: `genres.items may declare at most ${RECIPE_LIMITS.genres} entries`
    }).superRefine((items, ctx) => {
      const seen = /* @__PURE__ */ new Set();
      items.forEach((item, index) => {
        if (seen.has(item.id)) {
          ctx.addIssue({
            code: "custom",
            message: `duplicate genre id "${item.id}"`,
            path: [index, "id"]
          });
          return;
        }
        seen.add(item.id);
      });
    })
  }).optional()
});
function recipeOperationSteps(op) {
  if (op.steps !== void 0) {
    const last = op.steps.length - 1;
    return op.steps.map((step, index) => {
      const { language, ...request } = step;
      const effectiveLanguage = language ?? (index === last ? op.language : void 0);
      return {
        index,
        request,
        ...effectiveLanguage !== void 0 ? { language: effectiveLanguage } : {}
      };
    });
  }
  if (op.request === void 0)
    return [];
  return [
    {
      index: 0,
      request: op.request,
      ...op.language !== void 0 ? { language: op.language } : {}
    }
  ];
}
function addOperationIssue(ctx, operation, message, path) {
  ctx.addIssue({
    code: "custom",
    message: `${operation}.${path.join(".")}: ${message}`,
    path: ["operations", operation, ...path]
  });
}
function checkMapOperation(ctx, operation, op) {
  const fields = RECIPE_MAP_FIELDS[operation];
  const allowed = [...fields.required, ...fields.optional];
  for (const key of Object.keys(op.map)) {
    if (!allowed.includes(key)) {
      addOperationIssue(ctx, operation, `unknown map field "${key}"`, ["map", key]);
    }
  }
  for (const key of fields.required) {
    if (!(key in op.map)) {
      addOperationIssue(ctx, operation, `required map field "${key}" is missing`, ["map", key]);
    }
  }
  if (op.response === "json") {
    const contextKeys = new Set(Object.keys(op.context ?? {}));
    for (const [key, entry] of Object.entries(op.map)) {
      if (typeof entry === "string" || !("template" in entry))
        continue;
      const parsed = parseTemplate(entry.template);
      if (!parsed.ok) {
        addOperationIssue(ctx, operation, parsed.reason, ["map", key, "template"]);
        continue;
      }
      for (const name of parsed.names) {
        if (name !== "item" && !contextKeys.has(name)) {
          addOperationIssue(ctx, operation, `template placeholder {${name}} is not "item" or a declared context entry`, ["map", key, "template"]);
        }
      }
    }
  }
}
function checkScoreScale(ctx, operation, op) {
  if (op.scoreScale === void 0 || "communityScore" in op.map)
    return;
  addOperationIssue(ctx, operation, "scoreScale needs a communityScore map field", ["scoreScale"]);
}
function checkPaginationOperation(ctx, operation, op, declared) {
  const pagination = op.pagination;
  if (pagination === void 0)
    return;
  if (declared === void 0)
    return;
  const requireParam = (name, expected) => {
    const spec = declared[name];
    if (spec === void 0) {
      addOperationIssue(ctx, operation, `pagination param "${name}" is not declared`, [
        "pagination"
      ]);
      return;
    }
    if (spec.type !== expected) {
      addOperationIssue(ctx, operation, `pagination param "${name}" must be ${expected}`, [
        "pagination"
      ]);
    }
  };
  if (pagination.mode === "page") {
    requireParam(pagination.pageParam, "integer");
    if (pagination.limitParam !== void 0)
      requireParam(pagination.limitParam, "integer");
    return;
  }
  if (pagination.mode === "offset") {
    requireParam(pagination.pageParam, "integer");
    requireParam(pagination.limitParam, "integer");
    requireParam(pagination.offsetParam, "integer");
    return;
  }
  requireParam(pagination.cursorParam, "string");
}
function checkOperation(ctx, operation, op, domains) {
  checkMapOperation(ctx, operation, op);
  const explicitSteps = "steps" in op ? op.steps : void 0;
  const singleRequest = "request" in op ? op.request : void 0;
  if (explicitSteps !== void 0 && singleRequest !== void 0) {
    addOperationIssue(ctx, operation, "declare either request or steps, not both", ["steps"]);
  }
  if (explicitSteps === void 0 && singleRequest === void 0) {
    addOperationIssue(ctx, operation, "an operation needs a request or steps", ["request"]);
  }
  if (isRecipeBrowseOperation(operation) && explicitSteps !== void 0) {
    addOperationIssue(ctx, operation, "browse operations are single-request and cannot declare steps", ["steps"]);
  }
  const steps = explicitSteps !== void 0 ? explicitSteps.map((step, index) => ({
    request: step,
    index,
    explicit: true
  })) : singleRequest !== void 0 ? [{ request: singleRequest, index: 0, explicit: false }] : [];
  const finalStep = steps[steps.length - 1];
  checkPaginationOperation(ctx, operation, op, finalStep?.request.params);
  if (isRecipeBrowseOperation(operation) && steps.length > 0 && steps[0].request.method !== "GET") {
    addOperationIssue(ctx, operation, "browse operations must use GET", ["request", "method"]);
  }
  if (operation === "browseGenre" && steps.length > 0) {
    const genreParam = steps[0].request.params["genre"];
    if (genreParam === void 0) {
      addOperationIssue(ctx, operation, 'browseGenre must declare a string "genre" param', [
        "request",
        "params",
        "genre"
      ]);
    } else if (genreParam.type !== "string") {
      addOperationIssue(ctx, operation, 'browseGenre "genre" param must be a string', [
        "request",
        "params",
        "genre",
        "type"
      ]);
    } else {
      if (typeof genreParam.default === "string" && !isSafeRecipeGenreValue(genreParam.default)) {
        addOperationIssue(ctx, operation, 'browseGenre "genre" default must be a safe genre value', ["request", "params", "genre", "default"]);
      }
      if (genreParam.enum !== void 0) {
        genreParam.enum.forEach((entry, index) => {
          if (typeof entry === "string" && !isSafeRecipeGenreValue(entry)) {
            addOperationIssue(ctx, operation, 'browseGenre "genre" enum entries must be safe genre values', ["request", "params", "genre", "enum", index]);
          }
        });
      }
    }
  }
  if (op.baseUrl !== void 0) {
    if (!URL.canParse(op.baseUrl)) {
      addOperationIssue(ctx, operation, "baseUrl is not a valid URL", ["baseUrl"]);
    } else {
      const host = new URL(op.baseUrl).hostname;
      if (!isDeclaredRecipeHost(domains, host)) {
        addOperationIssue(ctx, operation, `baseUrl host "${host}" is not in domains`, ["baseUrl"]);
      }
    }
  }
  if (operation !== "pages" && op.imageReferer !== void 0) {
    addOperationIssue(ctx, operation, "imageReferer is only allowed on the pages operation", [
      "imageReferer"
    ]);
  }
  for (const step of steps) {
    const derived = /* @__PURE__ */ new Set();
    if (op.pagination?.mode === "offset" && step === finalStep) {
      derived.add(op.pagination.pageParam);
    }
    const parsed = parseTemplate(step.request.url);
    if (parsed.ok) {
      const body = step.request.body;
      if (body !== void 0) {
        const fields = body.kind === "graphql" ? body.variables : body.fields;
        for (const value of Object.values(fields ?? {})) {
          if (typeof value === "object" && value !== null && "param" in value) {
            derived.add(value.param);
          }
        }
      }
      for (const name of Object.keys(step.request.params)) {
        const spec = step.request.params[name];
        const from = spec?.from;
        if (typeof from === "string") {
          const ref = parseRecipeStepRef(from);
          if (ref.ok && ref.stepIndex >= step.index) {
            addOperationIssue(ctx, operation, `param "${name}" must reference an earlier declared step (no self or forward references)`, step.explicit ? ["steps", step.index, "params", name, "from"] : ["request", "params", name, "from"]);
          }
        }
        if (!parsed.names.includes(name) && !derived.has(name)) {
          addOperationIssue(ctx, operation, `declared param "${name}" is not used in the url template`, step.explicit ? ["steps", step.index, "params", name] : ["request", "params", name]);
        }
      }
    }
    if (parsed.ok && parsed.names.length === 0 && URL.canParse(step.request.url)) {
      const host = new URL(step.request.url).hostname;
      if (!isDeclaredRecipeHost(domains, host)) {
        addOperationIssue(ctx, operation, `request host "${host}" is not in domains`, step.explicit ? ["steps", step.index, "url"] : ["request", "url"]);
      }
    }
  }
}
function checkLanguagePlanFor(ctx, operation, plan, request, path) {
  if (plan === void 0 || plan.mode === "none")
    return;
  if (plan.mode === "full-feed") {
    if (operation !== "chapters") {
      addOperationIssue(ctx, operation, "full-feed is only supported for chapters", path);
      return;
    }
    if (plan.localFilter === void 0) {
      addOperationIssue(ctx, operation, "a full-feed chapters operation must declare localFilter: chapter-language", path);
    }
    return;
  }
  if (Object.prototype.hasOwnProperty.call(request.params, plan.queryParam)) {
    addOperationIssue(ctx, operation, `language query param "${plan.queryParam}" is also a declared request param`, [...path, "queryParam"]);
    return;
  }
  const queryStart = request.url.indexOf("?");
  if (queryStart >= 0) {
    const query = request.url.slice(queryStart + 1);
    const names = new URLSearchParams(query).keys();
    for (const name of names) {
      if (name === plan.queryParam) {
        addOperationIssue(ctx, operation, `language query param "${plan.queryParam}" already appears in the URL template`, [...path, "queryParam"]);
        return;
      }
    }
  }
}
function checkLanguagePlan(ctx, operation, op) {
  if (op.steps !== void 0) {
    const last = op.steps.length - 1;
    for (let index = 0; index < op.steps.length; index += 1) {
      const step = op.steps[index];
      const { language, ...request } = step;
      checkLanguagePlanFor(ctx, operation, language, request, [
        "steps",
        index,
        "language"
      ]);
    }
    if (op.language !== void 0) {
      if (op.steps[last]?.language !== void 0) {
        addOperationIssue(ctx, operation, "language is already declared by the final step; declare it once", ["language"]);
      } else {
        const { ...finalRequest } = op.steps[last];
        checkLanguagePlanFor(ctx, operation, op.language, finalRequest, [
          "language"
        ]);
      }
    }
    return;
  }
  if (op.request === void 0)
    return;
  checkLanguagePlanFor(ctx, operation, op.language, op.request, ["language"]);
}
var operationsSchema = z3.strictObject({
  search: operationSchema.optional(),
  detail: operationSchema.optional(),
  chapters: operationSchema.optional(),
  pages: operationSchema.optional()
});
var operationsV2Schema = z3.strictObject({
  search: operationV2Schema.optional(),
  detail: operationV2Schema.optional(),
  chapters: operationV2Schema.optional(),
  pages: operationV2Schema.optional(),
  browseLatest: operationV2Schema.optional(),
  browsePopular: operationV2Schema.optional(),
  browseTrending: operationV2Schema.optional(),
  browseRecent: operationV2Schema.optional(),
  browseTopRated: operationV2Schema.optional(),
  browseFinished: operationV2Schema.optional(),
  browseGenre: operationV2Schema.optional()
});
var LANGUAGE_SYNTAX = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/;
var languageAliasesSchema = z3.record(z3.string().min(1).max(MAX_LANGUAGE_TAG_LENGTH), z3.string().min(1).max(MAX_LANGUAGE_TAG_LENGTH)).superRefine((aliases2, ctx) => {
  const entries = Object.entries(aliases2);
  if (entries.length > 32) {
    ctx.addIssue({ code: "custom", message: "languageAliases has too many entries" });
    return;
  }
  const seen = /* @__PURE__ */ new Set();
  for (const [raw, target] of entries) {
    if (!LANGUAGE_SYNTAX.test(raw)) {
      ctx.addIssue({
        code: "custom",
        message: "must be a language-tag-shaped code",
        path: [raw]
      });
      continue;
    }
    const lowered = raw.toLowerCase();
    if (seen.has(lowered)) {
      ctx.addIssue({ code: "custom", message: "duplicate alias", path: [raw] });
      continue;
    }
    seen.add(lowered);
    const canonical = normalizeLanguageTag(target);
    if (canonical === void 0 || canonical !== target) {
      ctx.addIssue({ code: "custom", message: "must be a canonical language code", path: [raw] });
    }
  }
});
var recipeLanguagesV1Schema = z3.array(z3.string().min(2).max(35), { error: "languages must be an array" }).min(1, { error: "languages must not be empty" });
var recipeLanguagesV2Schema = z3.array(z3.string().min(2).max(MAX_LANGUAGE_TAG_LENGTH), { error: "languages must be an array" }).min(1, { error: "languages must not be empty" }).max(64, { error: "languages has too many entries" }).superRefine((languages, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  languages.forEach((language, index) => {
    const canonical = normalizeLanguageTag(language);
    if (canonical === void 0 || canonical !== language) {
      ctx.addIssue({
        code: "custom",
        message: "must be a canonical language code",
        path: [index]
      });
      return;
    }
    if (seen.has(language)) {
      ctx.addIssue({ code: "custom", message: "duplicate language", path: [index] });
      return;
    }
    seen.add(language);
  });
});
var contentFlagsSchema = z3.strictObject({
  nsfw: z3.boolean(),
  suggestive: z3.boolean(),
  violence: z3.boolean()
});
var capabilitiesSchema = z3.array(z3.enum(RECIPE_OPERATIONS), { error: "capabilities must be an array of operations" }).min(1).max(RECIPE_OPERATIONS.length);
var recipeIdentityShape = {
  id: z3.string().refine(isSlug, {
    error: "must be a lowercase slug (a-z, 0-9, single hyphens)"
  }),
  name: z3.string().min(1).max(120),
  version: z3.string().refine(isSemver, { error: "must be a three-part numeric version" }),
  source: httpsUrlSchema,
  /**
   * Host-derived cover Referer opt-in: cover images derived from this recipe
   * carry `<source origin>/` as their Referer. `source` is already https-only,
   * so the derived referer is always an https root origin; no free text.
   */
  imageReferer: z3.literal("origin").optional(),
  domains: z3.array(z3.string(), { error: "domains must be an array" }).min(1, { error: "domains must not be empty" }).max(32, { error: "domains has too many entries" }).superRefine((domains, ctx) => {
    const seen = /* @__PURE__ */ new Set();
    domains.forEach((domain, index) => {
      if (domain !== domain.toLowerCase()) {
        ctx.addIssue({ code: "custom", message: "must be lowercase", path: [index] });
        return;
      }
      const normalized = normalizeRecipeDomain(domain);
      if (!normalized.ok) {
        ctx.addIssue({ code: "custom", message: normalized.reason, path: [index] });
        return;
      }
      if (seen.has(normalized.value)) {
        ctx.addIssue({ code: "custom", message: "duplicate domain", path: [index] });
        return;
      }
      seen.add(normalized.value);
    });
  }),
  languageAliases: languageAliasesSchema.optional(),
  contentFlags: contentFlagsSchema,
  capabilities: capabilitiesSchema
};
function checkRecipeOperations(recipe, ctx, languagePlan) {
  const declared = new Set(recipe.capabilities);
  if (declared.size !== recipe.capabilities.length) {
    ctx.addIssue({
      code: "custom",
      message: "capabilities must not repeat",
      path: ["capabilities"]
    });
  }
  const operationNames = RECIPE_OPERATIONS.filter((name) => recipe.operations[name] !== void 0);
  for (const name of operationNames) {
    if (!declared.has(name)) {
      ctx.addIssue({
        code: "custom",
        message: `operation "${name}" is not declared in capabilities`,
        path: ["operations", name]
      });
    }
  }
  for (const name of recipe.capabilities) {
    if (recipe.operations[name] === void 0) {
      ctx.addIssue({
        code: "custom",
        message: `capability "${name}" has no operation`,
        path: ["operations", name]
      });
    }
  }
  if (operationNames.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "at least one operation is required",
      path: ["operations"]
    });
  }
  for (const name of operationNames) {
    const operation = recipe.operations[name];
    if (operation === void 0)
      continue;
    checkOperation(ctx, name, operation, recipe.domains);
    if (languagePlan) {
      checkLanguagePlan(ctx, name, operation);
      checkScoreScale(ctx, name, operation);
    } else {
      for (const key of RECIPE_V2_MAP_FIELDS) {
        if (key in operation.map) {
          addOperationIssue(ctx, name, `map field "${key}" needs schemaVersion 2`, ["map", key]);
        }
      }
    }
  }
  if (languagePlan && recipe.sections !== void 0) {
    const sectionOperation = (section) => {
      const reference = recipe.sections?.[section]?.operation;
      if (reference === void 0)
        return;
      if (recipe.operations[reference] === void 0 || !declared.has(reference)) {
        ctx.addIssue({
          code: "custom",
          message: `section "${section}" references an undeclared operation "${reference}"`,
          path: ["sections", section, "operation"]
        });
      }
    };
    sectionOperation("latest");
    sectionOperation("popular");
    sectionOperation("trending");
    sectionOperation("recent");
    sectionOperation("topRated");
    sectionOperation("finished");
    const genresSection = recipe.sections.genres;
    if (genresSection !== void 0) {
      const reference = genresSection.operation;
      const genreOp = recipe.operations[reference];
      if (genreOp === void 0 || !declared.has(reference)) {
        ctx.addIssue({
          code: "custom",
          message: `section "genres" references an undeclared operation "${reference}"`,
          path: ["sections", "genres", "operation"]
        });
      } else {
        const genreSpec = genreOp.request?.params["genre"];
        if (genreSpec !== void 0 && genreSpec.type === "string") {
          genresSection.items.forEach((item, index) => {
            if (genreSpec.minLength !== void 0 && item.genre.length < genreSpec.minLength) {
              ctx.addIssue({
                code: "custom",
                message: `genre "${item.id}" value is shorter than browseGenre genre minLength`,
                path: ["sections", "genres", "items", index, "genre"]
              });
            }
            if (genreSpec.maxLength !== void 0 && item.genre.length > genreSpec.maxLength) {
              ctx.addIssue({
                code: "custom",
                message: `genre "${item.id}" value exceeds browseGenre genre maxLength`,
                path: ["sections", "genres", "items", index, "genre"]
              });
            }
            if (genreSpec.enum !== void 0 && !genreSpec.enum.includes(item.genre)) {
              ctx.addIssue({
                code: "custom",
                message: `genre "${item.id}" value "${item.genre}" is not in browseGenre genre enum`,
                path: ["sections", "genres", "items", index, "genre"]
              });
            }
          });
        }
      }
    }
  }
}
var recipeDocumentV1Schema = z3.strictObject({
  schemaVersion: z3.literal(RECIPE_SCHEMA_VERSION_V1, {
    error: `schemaVersion must be ${RECIPE_SCHEMA_VERSION_V1}`
  }),
  ...recipeIdentityShape,
  languages: recipeLanguagesV1Schema,
  operations: operationsSchema
}).superRefine((recipe, ctx) => checkRecipeOperations(recipe, ctx, false));
var recipeDocumentV2Schema = z3.strictObject({
  schemaVersion: z3.literal(RECIPE_SCHEMA_VERSION, {
    error: `schemaVersion must be ${RECIPE_SCHEMA_VERSION}`
  }),
  ...recipeIdentityShape,
  languages: recipeLanguagesV2Schema,
  operations: operationsV2Schema,
  sections: sectionsSchema.optional()
}).superRefine((recipe, ctx) => checkRecipeOperations(recipe, ctx, true));
function estimateDocumentBytes(value) {
  const seen = /* @__PURE__ */ new WeakSet();
  let bytes = 0;
  const stack = [value];
  while (stack.length > 0) {
    const entry = stack.pop();
    if (typeof entry === "string") {
      bytes += utf8ByteLength(entry) + 2;
    } else if (entry === null || typeof entry === "number" || typeof entry === "boolean") {
      bytes += 8;
    } else if (typeof entry === "object") {
      if (seen.has(entry))
        return "cycle";
      seen.add(entry);
      if (Array.isArray(entry)) {
        for (const item of entry)
          stack.push(item);
      } else {
        for (const [key, item] of Object.entries(entry)) {
          bytes += utf8ByteLength(key) + 4;
          stack.push(item);
        }
      }
    } else {
      bytes += 8;
    }
    if (bytes > RECIPE_LIMITS.documentBytes)
      return bytes;
  }
  return bytes;
}
function flattenIssues(issues) {
  const out = [];
  for (const issue of issues) {
    if (issue.code === "invalid_union") {
      for (const group of issue.errors)
        out.push(...flattenIssues(group));
      out.push(issue);
      continue;
    }
    out.push(issue);
  }
  return out;
}
function firstIssue(error) {
  let best;
  for (const issue of flattenIssues(error.issues)) {
    if (best === void 0 || issue.path.length > best.path.length)
      best = issue;
  }
  if (best === void 0)
    return { path: "", message: "recipe is invalid" };
  const parts = best.path.map(String);
  if (best.code === "unrecognized_keys")
    parts.push(...best.keys);
  return { path: parts.join("."), message: best.message };
}
function validateRecipeDocument(input) {
  const schemaVersion = typeof input === "object" && input !== null && !Array.isArray(input) ? input.schemaVersion : void 0;
  if (typeof input === "object" && input !== null && !Array.isArray(input) && "schemaVersion" in input && !RECIPE_SUPPORTED_SCHEMA_VERSIONS.includes(schemaVersion)) {
    return err(recipeError(RECIPE_ERROR_CODES.unsupportedVersion, `Recipe schemaVersion ${String(schemaVersion)} is not supported (expected ${RECIPE_SUPPORTED_SCHEMA_VERSIONS.join(" or ")}).`, { path: "schemaVersion" }));
  }
  const size = estimateDocumentBytes(input);
  if (size === "cycle") {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, "Recipe document contains a cycle.", {
      path: "$"
    }));
  }
  if (size > RECIPE_LIMITS.documentBytes) {
    return err(recipeError(RECIPE_ERROR_CODES.documentTooLarge, `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`, { size }));
  }
  const parsed = schemaVersion === RECIPE_SCHEMA_VERSION_V1 ? recipeDocumentV1Schema.safeParse(input) : schemaVersion === RECIPE_SCHEMA_VERSION ? recipeDocumentV2Schema.safeParse(input) : recipeDocumentV1Schema.safeParse(input);
  if (!parsed.success) {
    const issue = firstIssue(parsed.error);
    return err(recipeError(RECIPE_ERROR_CODES.invalid, `Recipe is invalid${issue.path.length > 0 ? ` at ${issue.path}` : ""}: ${issue.message}`, { path: issue.path, reason: issue.message }));
  }
  return ok(parsed.data);
}
function parseRecipeDocument(text) {
  const bytes = utf8ByteLength(text);
  if (bytes > RECIPE_LIMITS.documentBytes) {
    return err(recipeError(RECIPE_ERROR_CODES.documentTooLarge, `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`, { size: bytes }));
  }
  const parsed = parseBoundedJson(text, RECIPE_LIMITS.documentBytes);
  if (!parsed.ok) {
    if (parsed.reason === "too_large") {
      return err(recipeError(RECIPE_ERROR_CODES.documentTooLarge, `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`, { size: bytes }));
    }
    return err(recipeError(RECIPE_ERROR_CODES.invalid, "Recipe document is not valid JSON.", {
      path: "$",
      offset: parsed.offset
    }));
  }
  return validateRecipeDocument(parsed.value);
}
function isRecipeDocument(input) {
  const schemaVersion = typeof input === "object" && input !== null && !Array.isArray(input) ? input.schemaVersion : void 0;
  if (schemaVersion === RECIPE_SCHEMA_VERSION_V1)
    return recipeDocumentV1Schema.safeParse(input).success;
  if (schemaVersion === RECIPE_SCHEMA_VERSION)
    return recipeDocumentV2Schema.safeParse(input).success;
  return false;
}

// packages/extensions-sdk/dist/recipe/language-plan.js
function unsupported(message, details) {
  return err(recipeError(RECIPE_ERROR_CODES.languageUnsupported, message, details));
}
function recipeWireCode(language, aliases2) {
  if (aliases2 === void 0)
    return language;
  const candidates = [];
  for (const [raw, target] of Object.entries(aliases2)) {
    if (target === language)
      candidates.push(raw);
  }
  candidates.sort((left, right) => left < right ? -1 : left > right ? 1 : 0);
  return candidates[0] ?? language;
}
function wireValues(languages, aliases2) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const language of languages) {
    const wire = recipeWireCode(language, aliases2);
    if (seen.has(wire))
      continue;
    seen.add(wire);
    out.push(wire);
  }
  return out;
}
function boundedValues(values, mode) {
  if (values.length === 0) {
    return unsupported("The content selection produced no language values.", { mode });
  }
  if (values.length > RECIPE_LIMITS.languageValues) {
    return unsupported(`The content selection needs more than ${RECIPE_LIMITS.languageValues} language values for this operation.`, { mode, count: values.length, limit: RECIPE_LIMITS.languageValues });
  }
  return ok(values);
}
function resolveRecipeLanguagePlan(recipe, operation, selection) {
  return resolveRecipeLanguagePlanFor(recipe, operation.language, selection);
}
function resolveRecipeLanguagePlanFor(recipe, plan, selection) {
  if (plan === void 0 || plan.mode === "none")
    return ok({ mode: "none" });
  const effective = selection ?? { kind: "all" };
  if (plan.mode === "full-feed") {
    return ok({
      mode: "full-feed",
      ...effective.kind === "only" ? { localFilter: effective.tags } : {}
    });
  }
  if (plan.mode === "one") {
    if (effective.kind === "all") {
      return unsupported("A one-language operation cannot express the all-languages choice.", {
        mode: "one"
      });
    }
    if (effective.tags.length !== 1) {
      return unsupported("A one-language operation needs exactly one language.", {
        mode: "one",
        count: effective.tags.length
      });
    }
    return ok({
      mode: "one",
      queryParam: plan.queryParam,
      values: [recipeWireCode(effective.tags[0] ?? "", recipe.languageAliases)]
    });
  }
  const selected = effective.kind === "all" ? wireValues(recipe.languages, recipe.languageAliases) : wireValues(effective.tags, recipe.languageAliases);
  const bounded = boundedValues(selected, "repeated");
  if (!bounded.ok)
    return bounded;
  return ok({
    mode: "repeated",
    queryParam: plan.queryParam,
    values: bounded.value
  });
}

// packages/extensions-sdk/dist/recipe/canonical.js
function sortedValue(value) {
  if (Array.isArray(value))
    return value.map(sortedValue);
  if (value === null || typeof value !== "object")
    return value;
  return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0).map(([key, entry]) => [key, sortedValue(entry)]));
}
function canonicalDocumentText(document) {
  return JSON.stringify(sortedValue(document));
}
async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const view = new Uint8Array(digest);
  let hex = "";
  for (const byte of view)
    hex += byte.toString(16).padStart(2, "0");
  return hex;
}
function recipeDocumentDigest(document) {
  return sha256Hex(canonicalDocumentText(document));
}
async function canonicalTextHash(text, hexLength = 32) {
  const digest = await sha256Hex(text);
  return digest.slice(0, Math.max(1, Math.min(64, Math.trunc(hexLength))));
}

// packages/extensions-sdk/dist/recipe/paging.js
var TOKEN_VERSION = "rc2";
var TOKEN_HASH_LENGTH = 32;
function continuationError(message) {
  return err(recipeError(RECIPE_ERROR_CODES.continuationInvalid, message, {
    limit: RECIPE_LIMITS.continuationLength
  }));
}
async function bindingHash(binding, operation, stepIndex) {
  const step = stepIndex === void 0 ? "" : `|step:${stepIndex}`;
  return canonicalTextHash(`recipe-continuation-binding|${binding.providerId}|${binding.recipeDigest}|${operation}${step}`, TOKEN_HASH_LENGTH);
}
function stateValue(state) {
  if (state.mode === "cursor")
    return `c:${encodeURIComponent(state.cursor)}`;
  return `${state.mode === "page" ? "p" : "o"}:${state.page}`;
}
async function encodeChapterContinuation(state, binding, operation, stepBinding) {
  let body;
  if (stepBinding === void 0) {
    const bindingPart = await bindingHash(binding, operation);
    body = `${TOKEN_VERSION}:${bindingPart}:${stateValue(state)}`;
  } else {
    const bindingPart = await bindingHash(binding, operation, stepBinding.stepIndex);
    body = `${TOKEN_VERSION}:${bindingPart}:${stepBinding.stepIndex}:${stepBinding.priorOutputsDigest}:${stateValue(state)}`;
  }
  const check = await canonicalTextHash(body, TOKEN_HASH_LENGTH);
  const token = `${body}:${check}`;
  return token.length <= RECIPE_LIMITS.continuationLength ? token : void 0;
}
function paginationMode(pagination) {
  return pagination?.mode;
}
async function parseChapterContinuation(value, operation, binding, operationName) {
  if (value === void 0)
    return ok(void 0);
  if (typeof value !== "string" || value.length === 0) {
    return continuationError("A chapter continuation must be a non-empty string.");
  }
  if (value.length > RECIPE_LIMITS.continuationLength) {
    return continuationError("A chapter continuation is too long.");
  }
  const stepped = operation.steps !== void 0;
  const expectedStepIndex = stepped ? operation.steps.length - 1 : void 0;
  const parts = value.split(":");
  if (stepped) {
    if (parts.length !== 7) {
      return continuationError("A chapter continuation has the wrong shape.");
    }
    const [version2, bound2, stepRaw, outputsDigest, kind2, payload2, check2] = parts;
    if (version2 !== TOKEN_VERSION) {
      return continuationError("A chapter continuation has an unknown version.");
    }
    if (bound2 === void 0 || stepRaw === void 0 || outputsDigest === void 0 || kind2 === void 0 || payload2 === void 0 || check2 === void 0 || !/^[0-9a-f]{32}$/.test(bound2) || !/^[0-9a-f]{32}$/.test(check2)) {
      return continuationError("A chapter continuation is malformed.");
    }
    if (!/^(0|[1-9][0-9]*)$/.test(stepRaw)) {
      return continuationError("A chapter continuation has an invalid step index.");
    }
    const stepIndex = Number(stepRaw);
    if (!Number.isSafeInteger(stepIndex) || stepIndex !== expectedStepIndex) {
      return continuationError("A chapter continuation belongs to another request step.");
    }
    if (!/^[0-9a-f]{32}$/.test(outputsDigest)) {
      return continuationError("A chapter continuation has an invalid prior-output digest.");
    }
    const expectedBinding2 = await bindingHash(binding, operationName, stepIndex);
    if (bound2 !== expectedBinding2) {
      return continuationError("A chapter continuation belongs to another provider or recipe.");
    }
    const body2 = `${version2}:${bound2}:${stepRaw}:${outputsDigest}:${kind2}:${payload2}`;
    const expectedCheck2 = await canonicalTextHash(body2, TOKEN_HASH_LENGTH);
    if (check2 !== expectedCheck2) {
      return continuationError("A chapter continuation failed its integrity check.");
    }
    const state = validatePageState(operation, kind2, payload2);
    if (!state.ok)
      return state;
    return ok({ ...state.value, stepIndex, priorOutputsDigest: outputsDigest });
  }
  if (parts.length !== 5) {
    return continuationError("A chapter continuation has the wrong shape.");
  }
  const [version, bound, kind, payload, check] = parts;
  if (version !== TOKEN_VERSION) {
    return continuationError("A chapter continuation has an unknown version.");
  }
  if (bound === void 0 || payload === void 0 || check === void 0 || !/^[0-9a-f]{32}$/.test(bound) || !/^[0-9a-f]{32}$/.test(check)) {
    return continuationError("A chapter continuation is malformed.");
  }
  const expectedBinding = await bindingHash(binding, operationName);
  if (bound !== expectedBinding) {
    return continuationError("A chapter continuation belongs to another provider or recipe.");
  }
  const body = `${version}:${bound}:${kind}:${payload}`;
  const expectedCheck = await canonicalTextHash(body, TOKEN_HASH_LENGTH);
  if (check !== expectedCheck) {
    return continuationError("A chapter continuation failed its integrity check.");
  }
  return validatePageState(operation, kind, payload);
}
function validatePageState(operation, kind, payload) {
  const mode = paginationMode(operation.pagination);
  if (mode !== "page" && mode !== "offset" && mode !== "cursor") {
    return continuationError("This chapter operation has no resumable pagination.");
  }
  if (mode === "cursor") {
    if (kind !== "c" || payload === void 0) {
      return continuationError("A cursor continuation has the wrong shape.");
    }
    const cursor = new URLSearchParams(`c=${payload}`).get("c");
    if (cursor === null || cursor.length === 0 || cursor.length > RECIPE_LIMITS.continuationLength) {
      return continuationError("A cursor continuation value is empty or too long.");
    }
    return ok({ mode, cursor });
  }
  if (kind !== (mode === "page" ? "p" : "o")) {
    return continuationError("A page continuation has the wrong shape.");
  }
  if (payload === void 0 || !/^[1-9][0-9]{0,4}$/.test(payload)) {
    return continuationError("A page continuation is not a page number.");
  }
  const page = Number(payload);
  if (!Number.isSafeInteger(page) || page < 1 || page > RECIPE_LIMITS.page) {
    return continuationError("A page continuation is outside the page bound.");
  }
  return ok({ mode, page });
}

// packages/extensions-sdk/dist/recipe/transforms.js
var NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\xA0"
};
function decodeCodePoint(body) {
  const isHex = body.startsWith("x") || body.startsWith("X");
  const digits = isHex ? body.slice(1) : body;
  if (digits.length === 0 || digits.length > 8)
    return void 0;
  let value = 0;
  for (let index = 0; index < digits.length; index += 1) {
    const code = digits.charCodeAt(index);
    let digit;
    if (code >= 48 && code <= 57)
      digit = code - 48;
    else if (isHex && code >= 65 && code <= 70)
      digit = code - 65 + 10;
    else if (isHex && code >= 97 && code <= 102)
      digit = code - 97 + 10;
    else
      return void 0;
    value = value * (isHex ? 16 : 10) + digit;
  }
  if (value === 0 || value > 1114111 || value >= 55296 && value <= 57343) {
    return void 0;
  }
  return String.fromCodePoint(value);
}
function decodeEntities(value) {
  const parts = [];
  let index = 0;
  while (index < value.length) {
    const amp = value.indexOf("&", index);
    if (amp < 0) {
      parts.push(value.slice(index));
      break;
    }
    parts.push(value.slice(index, amp));
    const semicolon = value.indexOf(";", amp + 1);
    if (semicolon < 0 || semicolon - amp > 12) {
      parts.push("&");
      index = amp + 1;
      continue;
    }
    const body = value.slice(amp + 1, semicolon);
    const decoded = body.startsWith("#") ? decodeCodePoint(body.slice(1)) : NAMED_ENTITIES[body.toLowerCase()];
    if (decoded === void 0) {
      parts.push(value.slice(amp, semicolon + 1));
    } else {
      parts.push(decoded);
    }
    index = semicolon + 1;
  }
  return parts.join("");
}
function findClosingTag(lower, start, tag) {
  const needle = `</${tag}`;
  const found = lower.indexOf(needle, start);
  return found < 0 ? lower.length : found;
}
function stripHtml(value) {
  const lower = value.toLowerCase();
  const parts = [];
  let index = 0;
  while (index < value.length) {
    const open = value.indexOf("<", index);
    if (open < 0) {
      parts.push(value.slice(index));
      break;
    }
    parts.push(value.slice(index, open));
    if (value.startsWith("<!--", open)) {
      const close2 = value.indexOf("-->", open + 4);
      index = close2 < 0 ? value.length : close2 + 3;
      continue;
    }
    if (value.startsWith("</", open)) {
      const close2 = value.indexOf(">", open + 2);
      index = close2 < 0 ? value.length : close2 + 1;
      continue;
    }
    if (lower.startsWith("<script", open) || lower.startsWith("<style", open)) {
      const tag = lower.startsWith("<script", open) ? "script" : "style";
      const close2 = findClosingTag(lower, open, tag);
      const after = close2 < lower.length ? value.indexOf(">", close2) : -1;
      index = after < 0 ? value.length : after + 1;
      continue;
    }
    const close = value.indexOf(">", open + 1);
    if (close < 0)
      break;
    index = close + 1;
  }
  return decodeEntities(parts.join("")).trim();
}
function toFiniteNumber(value) {
  if (typeof value === "number")
    return Number.isFinite(value) ? value : void 0;
  if (typeof value !== "string")
    return void 0;
  const trimmed = value.trim();
  if (trimmed.length === 0)
    return void 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : void 0;
}
function toDateIso(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      return void 0;
    const millis2 = Math.abs(value) < 1e12 ? value * 1e3 : value;
    const date = new Date(millis2);
    return Number.isNaN(date.getTime()) ? void 0 : date.toISOString();
  }
  if (typeof value !== "string")
    return void 0;
  const trimmed = value.trim();
  if (trimmed.length === 0)
    return void 0;
  const millis = Date.parse(trimmed);
  return Number.isNaN(millis) ? void 0 : new Date(millis).toISOString();
}
function toAbsoluteUrl(value, baseUrl) {
  if (typeof value !== "string")
    return void 0;
  const trimmed = value.trim();
  if (trimmed.length === 0)
    return void 0;
  const absolute = URL.canParse(trimmed) ? new URL(trimmed) : baseUrl !== void 0 && URL.canParse(trimmed, baseUrl) ? new URL(trimmed, baseUrl) : void 0;
  if (absolute === void 0)
    return void 0;
  if (absolute.protocol !== "https:" && absolute.protocol !== "http:")
    return void 0;
  if (absolute.username !== "" || absolute.password !== "")
    return void 0;
  return absolute.toString();
}
function toTrimmedText(value) {
  if (typeof value === "string")
    return value.trim();
  if (typeof value === "number" || typeof value === "boolean")
    return String(value).trim();
  return void 0;
}
function transformLimitError(transform, bound, limit, size) {
  return err(recipeError(RECIPE_ERROR_CODES.stringLimit, `Transform "${transform}" ${bound} exceeds ${limit} characters.`, { transform, bound, limit, size }));
}
function boundedStringResult(transform, value, extract) {
  if (typeof value !== "string")
    return ok(void 0);
  if (value.length > RECIPE_LIMITS.transformInputLength) {
    return transformLimitError(transform, "input", RECIPE_LIMITS.transformInputLength, value.length);
  }
  const result = extract(value);
  if (result === void 0)
    return ok(void 0);
  if (result.length > RECIPE_LIMITS.transformOutputLength) {
    return transformLimitError(transform, "output", RECIPE_LIMITS.transformOutputLength, result.length);
  }
  return ok(result);
}
function pathSegment(text, index) {
  let path = text.trim();
  if (path.length === 0)
    return void 0;
  if (path.startsWith("https://") || path.startsWith("http://")) {
    if (!URL.canParse(path))
      return void 0;
    path = new URL(path).pathname;
  } else {
    const query = path.indexOf("?");
    const fragment = path.indexOf("#");
    let cut = path.length;
    if (query >= 0 && query < cut)
      cut = query;
    if (fragment >= 0 && fragment < cut)
      cut = fragment;
    path = path.slice(0, cut);
  }
  let segmentIndex = 0;
  let start = 0;
  while (start <= path.length) {
    while (start < path.length && path.charCodeAt(start) === 47)
      start += 1;
    if (start >= path.length)
      break;
    let end = start;
    while (end < path.length && path.charCodeAt(end) !== 47)
      end += 1;
    if (segmentIndex === index)
      return path.slice(start, end);
    segmentIndex += 1;
    if (segmentIndex > index)
      break;
    start = end + 1;
  }
  return void 0;
}
function indexedSplit(text, separator, index) {
  if (separator.length === 0)
    return void 0;
  let segmentIndex = 0;
  let start = 0;
  while (segmentIndex <= index) {
    const found = text.indexOf(separator, start);
    if (found < 0) {
      if (segmentIndex === index)
        return text.slice(start);
      return void 0;
    }
    if (segmentIndex === index)
      return text.slice(start, found);
    segmentIndex += 1;
    start = found + separator.length;
  }
  return void 0;
}
var BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function base64Encode(text) {
  const bytes = new TextEncoder().encode(text);
  let out = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const b0 = bytes[index] ?? 0;
    const b1 = bytes[index + 1];
    const b2 = bytes[index + 2];
    const triple = b0 << 16 | (b1 ?? 0) << 8 | (b2 ?? 0);
    out += BASE64_ALPHABET.charAt(triple >> 18 & 63);
    out += BASE64_ALPHABET.charAt(triple >> 12 & 63);
    out += b1 === void 0 ? "=" : BASE64_ALPHABET.charAt(triple >> 6 & 63);
    out += b2 === void 0 ? "=" : BASE64_ALPHABET.charAt(triple & 63);
  }
  return out;
}
function base64Digit(code) {
  if (code >= 65 && code <= 90)
    return code - 65;
  if (code >= 97 && code <= 122)
    return code - 97 + 26;
  if (code >= 48 && code <= 57)
    return code - 48 + 52;
  if (code === 43 || code === 45)
    return 62;
  if (code === 47 || code === 95)
    return 63;
  return -1;
}
function decodeUtf8Strict(bytes) {
  let out = "";
  let index = 0;
  while (index < bytes.length) {
    const b0 = bytes[index] ?? 0;
    if (b0 <= 127) {
      out += String.fromCharCode(b0);
      index += 1;
      continue;
    }
    if (b0 >= 194 && b0 <= 223) {
      const b1 = bytes[index + 1];
      if (b1 === void 0 || b1 < 128 || b1 > 191)
        return void 0;
      out += String.fromCharCode((b0 & 31) << 6 | b1 & 63);
      index += 2;
      continue;
    }
    if (b0 >= 224 && b0 <= 239) {
      const b1 = bytes[index + 1];
      const b2 = bytes[index + 2];
      if (b1 === void 0 || b2 === void 0 || b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191) {
        return void 0;
      }
      if (b0 === 224 && b1 < 160)
        return void 0;
      if (b0 === 237 && b1 >= 160)
        return void 0;
      const codePoint = (b0 & 15) << 12 | (b1 & 63) << 6 | b2 & 63;
      out += String.fromCodePoint(codePoint);
      index += 3;
      continue;
    }
    if (b0 >= 240 && b0 <= 244) {
      const b1 = bytes[index + 1];
      const b2 = bytes[index + 2];
      const b3 = bytes[index + 3];
      if (b1 === void 0 || b2 === void 0 || b3 === void 0 || b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191 || b3 < 128 || b3 > 191) {
        return void 0;
      }
      if (b0 === 240 && b1 < 144)
        return void 0;
      if (b0 === 244 && b1 >= 144)
        return void 0;
      const codePoint = (b0 & 7) << 18 | (b1 & 63) << 12 | (b2 & 63) << 6 | b3 & 63;
      if (codePoint > 1114111)
        return void 0;
      out += String.fromCodePoint(codePoint);
      index += 4;
      continue;
    }
    return void 0;
  }
  return out;
}
function base64Decode(raw) {
  const text = raw.trim();
  let padding = 0;
  while (padding < text.length && text.charCodeAt(text.length - 1 - padding) === 61) {
    padding += 1;
  }
  if (padding > 2)
    return void 0;
  const dataLength = text.length - padding;
  if (dataLength === 0)
    return void 0;
  if (dataLength % 4 === 1)
    return void 0;
  if (padding > 0 && (dataLength + padding) % 4 !== 0)
    return void 0;
  const digits = [];
  for (let index = 0; index < dataLength; index += 1) {
    const digit = base64Digit(text.charCodeAt(index));
    if (digit < 0)
      return void 0;
    digits.push(digit);
  }
  const bytes = [];
  for (let index = 0; index < digits.length; index += 4) {
    const c0 = digits[index] ?? 0;
    const c1 = digits[index + 1] ?? 0;
    const c2 = digits[index + 2];
    const c3 = digits[index + 3];
    if (c2 === void 0) {
      if ((c1 & 15) !== 0)
        return void 0;
      bytes.push((c0 << 2 | c1 >> 4) & 255);
    } else if (c3 === void 0) {
      if ((c2 & 3) !== 0)
        return void 0;
      bytes.push((c0 << 2 | c1 >> 4) & 255, ((c1 & 15) << 4 | c2 >> 2) & 255);
    } else {
      bytes.push((c0 << 2 | c1 >> 4) & 255, ((c1 & 15) << 4 | c2 >> 2) & 255, ((c2 & 3) << 6 | c3) & 255);
    }
  }
  return decodeUtf8Strict(bytes);
}
function replaceLiteral(text, pattern, replacement) {
  let size = 0;
  let index = 0;
  for (; ; ) {
    const found = text.indexOf(pattern, index);
    if (found < 0) {
      size += text.length - index;
      break;
    }
    size += found - index + replacement.length;
    index = found + pattern.length;
  }
  if (size > RECIPE_LIMITS.transformOutputLength)
    return { size };
  let out = "";
  index = 0;
  for (; ; ) {
    const found = text.indexOf(pattern, index);
    if (found < 0) {
      out += text.slice(index);
      break;
    }
    out += text.slice(index, found);
    out += replacement;
    index = found + pattern.length;
  }
  return { text: out };
}
function replaceResult(value, pattern, replacement) {
  if (typeof value !== "string")
    return ok(void 0);
  if (value.length > RECIPE_LIMITS.transformInputLength) {
    return transformLimitError("replace", "input", RECIPE_LIMITS.transformInputLength, value.length);
  }
  const replaced = replaceLiteral(value, pattern, replacement);
  if ("size" in replaced) {
    return transformLimitError("replace", "output", RECIPE_LIMITS.transformOutputLength, replaced.size);
  }
  return ok(replaced.text);
}
function applyDescriptorTransform(transform, value) {
  if (transform.name === "path-segment") {
    const index = transform.index ?? 0;
    return boundedStringResult("path-segment", value, (text) => pathSegment(text, index));
  }
  if (transform.name === "split") {
    if (transform.separator.length === 0)
      return ok(void 0);
    return boundedStringResult("split", value, (text) => indexedSplit(text, transform.separator, transform.index));
  }
  if (transform.name === "replace") {
    if (transform.pattern.length === 0)
      return ok(void 0);
    return replaceResult(value, transform.pattern, transform.replacement);
  }
  return ok(void 0);
}
function applyRecipeTransform(transform, value, context) {
  if (typeof transform !== "string") {
    return applyDescriptorTransform(transform, value);
  }
  switch (transform) {
    case "trim":
      return ok(toTrimmedText(value));
    case "absolute-url":
      return ok(toAbsoluteUrl(value, context.baseUrl));
    case "number":
      return ok(toFiniteNumber(value));
    case "date-iso":
      return ok(toDateIso(value));
    case "strip-html":
      return ok(typeof value === "string" ? stripHtml(value) : void 0);
    case "decode-entities":
      return ok(typeof value === "string" ? decodeEntities(value) : void 0);
    case "path-segment":
      return boundedStringResult("path-segment", value, (text) => pathSegment(text, 0));
    case "base64":
      return boundedStringResult("base64", value, base64Encode);
    case "base64-decode":
      return boundedStringResult("base64-decode", value, base64Decode);
    default:
      return ok(void 0);
  }
}

// packages/extensions-sdk/dist/recipe/engine.js
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readInteger(value) {
  return typeof value === "number" && Number.isInteger(value) ? value : void 0;
}
function readFiniteNumber(value) {
  if (typeof value === "number")
    return Number.isFinite(value) ? value : void 0;
  if (typeof value !== "string")
    return void 0;
  const trimmed = value.trim();
  if (trimmed.length === 0)
    return void 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : void 0;
}
function templateText(value) {
  if (typeof value === "string")
    return value;
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  return void 0;
}
function asText(value) {
  if (typeof value === "string")
    return value;
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  if (!isRecord2(value))
    return void 0;
  const english = value["en"];
  if (typeof english === "string" && english.length > 0)
    return english;
  for (const candidate of Object.values(value)) {
    if (typeof candidate === "string" && candidate.length > 0)
      return candidate;
  }
  return void 0;
}
function asNumber(value) {
  return readFiniteNumber(value);
}
function applyEntryTransform(transform, value, baseUrl) {
  if (transform === void 0 || value === void 0)
    return ok(value);
  return applyRecipeTransform(transform, value, { baseUrl });
}
function applyEntryTransformToValues(transform, values, baseUrl) {
  if (transform === void 0)
    return ok(values);
  const transformed = [];
  for (const value of values) {
    const applied = applyEntryTransform(transform, value, baseUrl);
    if (!applied.ok)
      return applied;
    transformed.push(applied.value);
  }
  return ok(transformed);
}
function sortKeyOf(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { kind: "number", value };
  }
  if (typeof value === "string")
    return { kind: "string", value };
  if (typeof value === "boolean")
    return { kind: "boolean", value };
  return { kind: "missing" };
}
function sortRank(key) {
  if (key.kind === "number")
    return 0;
  if (key.kind === "string")
    return 1;
  return 2;
}
function compareSortKeys(left, right, order) {
  if (left.kind === "missing" && right.kind === "missing")
    return 0;
  if (left.kind === "missing")
    return 1;
  if (right.kind === "missing")
    return -1;
  const leftKey = left;
  const rightKey = right;
  let comparison;
  const leftRank = sortRank(leftKey);
  const rightRank = sortRank(rightKey);
  if (leftRank !== rightRank) {
    comparison = leftRank - rightRank;
  } else if (leftKey.kind === "number" && rightKey.kind === "number") {
    comparison = leftKey.value < rightKey.value ? -1 : leftKey.value > rightKey.value ? 1 : 0;
  } else if (leftKey.kind === "string" && rightKey.kind === "string") {
    comparison = leftKey.value < rightKey.value ? -1 : leftKey.value > rightKey.value ? 1 : 0;
  } else if (leftKey.kind === "boolean" && rightKey.kind === "boolean") {
    comparison = leftKey.value === rightKey.value ? 0 : leftKey.value ? 1 : -1;
  } else {
    comparison = 0;
  }
  return order === "desc" ? -comparison : comparison;
}
function spendSelectionComparison(budget) {
  budget.count += 1;
  return budget.count <= RECIPE_LIMITS.selectionComparisons;
}
function selectionComparisonsExceeded() {
  return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Selection exceeded ${RECIPE_LIMITS.selectionComparisons} comparisons.`, { limit: RECIPE_LIMITS.selectionComparisons }));
}
function selectionList(values) {
  const list = values.length === 1 && Array.isArray(values[0]) ? values[0] : values;
  if (list.length > RECIPE_LIMITS.selectionList) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Selection list exceeds ${RECIPE_LIMITS.selectionList} entries.`, { limit: RECIPE_LIMITS.selectionList, count: list.length }));
  }
  return ok(list);
}
function evaluateSelectionField(element, expression) {
  const parsed = parseJsonPath(expression, false);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, `Selection path "${expression}" is invalid.`, {
      path: expression
    }));
  }
  const evaluation = evaluateJsonPath(element, parsed.steps, RECIPE_LIMITS.selectionList);
  if (evaluation.overflow) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Selection path "${expression}" selected more than ${RECIPE_LIMITS.selectionList} values.`, { path: expression, limit: RECIPE_LIMITS.selectionList }));
  }
  return ok(evaluation.values);
}
function sortSelectionList(list, sortBy, order, budget) {
  const parsed = parseJsonPath(sortBy, false);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, `Sort path "${sortBy}" is invalid.`, {
      path: sortBy
    }));
  }
  const keyed = [];
  for (const item of list) {
    const evaluation = evaluateJsonPath(item, parsed.steps, RECIPE_LIMITS.selectionList);
    if (evaluation.overflow) {
      return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Sort path "${sortBy}" selected more than ${RECIPE_LIMITS.selectionList} values.`, { path: sortBy, limit: RECIPE_LIMITS.selectionList }));
    }
    const key = evaluation.values.length === 1 ? sortKeyOf(evaluation.values[0]) : { kind: "missing" };
    keyed.push({ key, value: item });
  }
  if (keyed.length <= 1)
    return ok(keyed.map((entry) => entry.value));
  let source = keyed;
  let target = new Array(keyed.length);
  for (let width = 1; width < keyed.length; width *= 2) {
    for (let left = 0; left < keyed.length; left += 2 * width) {
      const mid = Math.min(left + width, keyed.length);
      const end = Math.min(left + 2 * width, keyed.length);
      let i = left;
      let j = mid;
      let k = left;
      while (i < mid && j < end) {
        if (!spendSelectionComparison(budget))
          return selectionComparisonsExceeded();
        const leftEntry = source[i];
        const rightEntry = source[j];
        if (compareSortKeys(leftEntry.key, rightEntry.key, order) <= 0) {
          target[k] = leftEntry;
          i += 1;
        } else {
          target[k] = rightEntry;
          j += 1;
        }
        k += 1;
      }
      while (i < mid) {
        target[k] = source[i];
        i += 1;
        k += 1;
      }
      while (j < end) {
        target[k] = source[j];
        j += 1;
        k += 1;
      }
    }
    const swap = source;
    source = target;
    target = swap;
  }
  return ok(source.map((entry) => entry.value));
}
function resolveV2PathSelection(entry, values, context) {
  const budget = { count: 0 };
  const initialList = selectionList(values);
  if (!initialList.ok)
    return initialList;
  let listValues = initialList.value;
  if (entry.sortBy !== void 0) {
    const sorted = sortSelectionList(listValues, entry.sortBy, entry.order ?? "asc", budget);
    if (!sorted.ok)
      return sorted;
    listValues = sorted.value;
  }
  let selectedValues = listValues;
  if (entry.firstWhere !== void 0) {
    const predicate = entry.firstWhere;
    const matched = [];
    for (const element of listValues) {
      if (!spendSelectionComparison(budget))
        return selectionComparisonsExceeded();
      const fieldValues = evaluateSelectionField(element, predicate.field);
      if (!fieldValues.ok)
        return fieldValues;
      if (fieldValues.value.length === 1 && fieldValues.value[0] === predicate.equals) {
        matched.push(element);
        break;
      }
    }
    if (matched.length === 0) {
      selectedValues = [];
    } else if (predicate.select !== void 0) {
      const selected = evaluateSelectionField(matched[0], predicate.select);
      if (!selected.ok)
        return selected;
      selectedValues = selected.value;
    } else {
      selectedValues = matched;
    }
  } else if (entry.sortBy !== void 0 && entry.select !== void 0) {
    const collected = [];
    for (const element of listValues) {
      const valuesForElement = evaluateSelectionField(element, entry.select);
      if (!valuesForElement.ok)
        return valuesForElement;
      for (const value of valuesForElement.value) {
        collected.push(value);
        if (collected.length > RECIPE_LIMITS.selectionList) {
          return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Selection list exceeds ${RECIPE_LIMITS.selectionList} entries.`, { limit: RECIPE_LIMITS.selectionList, count: collected.length }));
        }
      }
    }
    selectedValues = collected;
  }
  return applyEntryTransformToValues(entry.transform, selectedValues, context.baseUrl);
}
function evaluateItemPath(item, expression, cap) {
  const parsed = parseJsonPath(expression, false);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, `Map path "${expression}" is invalid.`, {
      path: expression
    }));
  }
  const evaluation = evaluateJsonPath(item, parsed.steps, cap);
  if (evaluation.overflow) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Map path "${expression}" selected more than ${cap} values.`, { path: expression, limit: cap }));
  }
  return ok(evaluation.values);
}
function resolveJsonEntry(entry, item, context) {
  if (typeof entry === "string") {
    return evaluateItemPath(item, entry, RECIPE_LIMITS.items * 4);
  }
  if ("path" in entry) {
    const values2 = evaluateItemPath(item, entry.path, RECIPE_LIMITS.items * 4);
    if (!values2.ok)
      return values2;
    if ("sortBy" in entry || "firstWhere" in entry || "select" in entry || "order" in entry) {
      return resolveV2PathSelection(entry, values2.value, context);
    }
    return applyEntryTransformToValues(entry.transform, values2.value, context.baseUrl);
  }
  const parsed = parseTemplate(entry.template);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, "Map template is invalid."));
  }
  const values = {};
  for (const name of parsed.names) {
    const source = name === "item" ? item : context.contextValues[name];
    const text = templateText(source);
    if (text === void 0)
      return ok([]);
    values[name] = text;
  }
  const substituted = substituteTemplateRaw(entry.template, values);
  if (!substituted.ok)
    return ok([]);
  const value = applyEntryTransform(entry.transform, substituted.value, context.baseUrl);
  if (!value.ok)
    return value;
  return ok(value.value === void 0 ? [] : [value.value]);
}
function resolveHtmlEntry(entry, element, baseUrl, extended) {
  let target = element;
  if (entry.selector !== void 0) {
    const parsed = parseSelector(entry.selector, { extended });
    if (!parsed.ok) {
      return err(recipeError(RECIPE_ERROR_CODES.invalid, `Map selector is invalid: ${parsed.reason}`, {
        selector: entry.selector
      }));
    }
    const selected = selectElements(element, parsed.groups, true, 1, { extended });
    if (extended && selected.budgetExceeded) {
      return err(recipeError(RECIPE_ERROR_CODES.selectorLimit, `Selector walk exceeded ${RECIPE_LIMITS.selectorNodes} elements.`, { limit: RECIPE_LIMITS.selectorNodes }));
    }
    const first = selected.elements[0];
    if (first === void 0)
      return ok([]);
    target = first;
  }
  const transformName = typeof entry.transform === "string" ? entry.transform : entry.transform?.name;
  const raw = entry.attr !== void 0 ? target.getAttribute(entry.attr) : transformName === "strip-html" ? target.innerHTML : target.text;
  if (raw === void 0)
    return ok([]);
  const value = applyEntryTransform(entry.transform, raw, baseUrl);
  if (!value.ok)
    return value;
  return ok(value.value === void 0 ? [] : [value.value]);
}
function createJsonMapper(op, item, context) {
  const values = (field) => {
    const entry = op.map[field];
    if (entry === void 0)
      return ok([]);
    return resolveJsonEntry(entry, item, context);
  };
  return {
    values,
    scalar: (field) => {
      const resolved = values(field);
      if (!resolved.ok)
        return resolved;
      if (resolved.value.length > 1) {
        return err(recipeError(RECIPE_ERROR_CODES.parseAmbiguous, `Map field "${field}" selected ${resolved.value.length} values (expected one).`, { field, count: resolved.value.length }));
      }
      return ok(resolved.value[0]);
    }
  };
}
function createHtmlMapper(op, element, baseUrl, extended) {
  const values = (field) => {
    const entry = op.map[field];
    if (entry === void 0)
      return ok([]);
    return resolveHtmlEntry(entry, element, baseUrl, extended);
  };
  return {
    values,
    scalar: (field) => {
      const resolved = values(field);
      if (!resolved.ok)
        return resolved;
      if (resolved.value.length > 1) {
        return err(recipeError(RECIPE_ERROR_CODES.parseAmbiguous, `Map field "${field}" selected ${resolved.value.length} values (expected one).`, { field, count: resolved.value.length }));
      }
      return ok(resolved.value[0]);
    }
  };
}
function requiredText(mapper, field, itemIndex) {
  const value = mapper.scalar(field);
  if (!value.ok)
    return value;
  const text = asText(value.value);
  if (text === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.parseMissing, `Map field "${field}" is missing for item ${itemIndex}.`, { field, item: itemIndex }));
  }
  if (text.length > RECIPE_LIMITS.stringLength) {
    return err(recipeError(RECIPE_ERROR_CODES.stringLimit, `Map field "${field}" exceeds ${RECIPE_LIMITS.stringLength} characters.`, { field, size: text.length }));
  }
  return ok(text);
}
function optionalText2(mapper, field, itemIndex) {
  const value = mapper.scalar(field);
  if (!value.ok)
    return value;
  const text = asText(value.value);
  if (text === void 0)
    return ok(void 0);
  if (text.length > RECIPE_LIMITS.stringLength) {
    return err(recipeError(RECIPE_ERROR_CODES.stringLimit, `Map field "${field}" exceeds ${RECIPE_LIMITS.stringLength} characters.`, { field, size: text.length, item: itemIndex }));
  }
  return ok(text);
}
function checkUrl(text, field, domains) {
  if (!URL.canParse(text)) {
    return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, `Map field "${field}" is not a valid URL.`, {
      field
    }));
  }
  const url2 = new URL(text);
  if (url2.protocol !== "https:" && url2.protocol !== "http:") {
    return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, `Map field "${field}" must be http(s).`, {
      field
    }));
  }
  if (url2.username !== "" || url2.password !== "" || url2.port !== "") {
    return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, `Map field "${field}" must not carry credentials or a port.`, { field }));
  }
  if (!isDeclaredRecipeHost(domains, url2.hostname)) {
    return err(recipeError(RECIPE_ERROR_CODES.domainUndeclared, `Map field "${field}" points at undeclared host "${url2.hostname}".`, { field, host: url2.hostname }));
  }
  return ok(url2.toString());
}
function requiredUrl(mapper, field, itemIndex, domains) {
  const text = requiredText(mapper, field, itemIndex);
  if (!text.ok)
    return text;
  return checkUrl(text.value, field, domains);
}
function optionalUrl(mapper, field, itemIndex, domains) {
  const text = optionalText2(mapper, field, itemIndex);
  if (!text.ok)
    return text;
  if (text.value === void 0)
    return ok(void 0);
  return checkUrl(text.value, field, domains);
}
function normalizeContentRating(value) {
  const text = asText(value);
  if (text === void 0)
    return void 0;
  switch (text.trim().toLowerCase()) {
    case "safe":
      return "safe";
    case "suggestive":
      return "suggestive";
    case "mature":
      return "mature";
    case "erotica":
    case "pornographic":
    case "explicit":
      return "explicit";
    default:
      return "unknown";
  }
}
function collectTagLabels(value, out) {
  if (Array.isArray(value)) {
    for (const entry of value)
      collectTagLabels(entry, out);
    return;
  }
  const text = asText(value);
  if (text === void 0)
    return;
  const trimmed = text.trim();
  if (trimmed.length > 0)
    out.push(trimmed);
}
function tagsFrom(mapper) {
  const values = mapper.values("tags");
  if (!values.ok)
    return values;
  const labels = [];
  for (const value of values.value)
    collectTagLabels(value, labels);
  const seen = /* @__PURE__ */ new Set();
  const tags = [];
  for (const label of labels) {
    if (label.length > RECIPE_LIMITS.stringLength) {
      return err(recipeError(RECIPE_ERROR_CODES.stringLimit, `Tag label exceeds ${RECIPE_LIMITS.stringLength} characters.`, { field: "tags", size: label.length }));
    }
    if (seen.has(label))
      continue;
    seen.add(label);
    tags.push({ id: label.toLowerCase(), label });
  }
  return ok(tags);
}
function dedupeBrowseItems(items) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of items) {
    const key = String(item.providerMangaId);
    if (seen.has(key))
      continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
function scoreScaleOf(op) {
  return "scoreScale" in op && typeof op.scoreScale === "number" ? op.scoreScale : 10;
}
function positiveNumber(value, max) {
  const text = asText(value)?.trim();
  if (text === void 0 || !/^\d+(?:[.,]\d+)?$/.test(text))
    return void 0;
  const number2 = Number(text.replace(",", "."));
  return number2 > 0 && number2 <= max ? number2 : void 0;
}
function normalizeSearchItem(mapper, index, domains, scoreScale) {
  const mangaId = requiredText(mapper, "mangaId", index);
  if (!mangaId.ok)
    return mangaId;
  const title = requiredText(mapper, "title", index);
  if (!title.ok)
    return title;
  const coverUrl = optionalUrl(mapper, "coverUrl", index, domains);
  if (!coverUrl.ok)
    return coverUrl;
  const score = mapper.scalar("communityScore");
  if (!score.ok)
    return score;
  const count = mapper.scalar("chapterCount");
  if (!count.ok)
    return count;
  const communityScore = positiveNumber(score.value, scoreScale);
  const chapterCount = positiveNumber(count.value, Number.MAX_SAFE_INTEGER);
  return ok({
    providerMangaId: toProviderMangaId(mangaId.value),
    title: title.value,
    ...coverUrl.value !== void 0 ? { coverUrl: coverUrl.value } : {},
    ...communityScore !== void 0 ? { communityScore: communityScore / scoreScale * 10 } : {},
    ...chapterCount !== void 0 && Number.isInteger(chapterCount) ? { chapterCount } : {}
  });
}
function normalizeDetail(mapper, domains) {
  const mangaId = requiredText(mapper, "mangaId", 0);
  if (!mangaId.ok)
    return mangaId;
  const title = requiredText(mapper, "title", 0);
  if (!title.ok)
    return title;
  const description = optionalText2(mapper, "description", 0);
  if (!description.ok)
    return description;
  const coverUrl = optionalUrl(mapper, "coverUrl", 0, domains);
  if (!coverUrl.ok)
    return coverUrl;
  const ratingRaw = mapper.scalar("contentRating");
  if (!ratingRaw.ok)
    return ratingRaw;
  const tags = tagsFrom(mapper);
  if (!tags.ok)
    return tags;
  const contentRating = normalizeContentRating(ratingRaw.value);
  return ok({
    providerMangaId: toProviderMangaId(mangaId.value),
    titles: [{ value: title.value }],
    ...description.value !== void 0 ? { description: description.value } : {},
    ...coverUrl.value !== void 0 ? { coverUrl: coverUrl.value } : {},
    ...contentRating !== void 0 ? { contentRating } : {},
    ...tags.value.length > 0 ? { tags: tags.value } : {}
  });
}
function normalizeChapter(mapper, index, languageAliases, defaultLanguage) {
  const chapterId = requiredText(mapper, "chapterId", index);
  if (!chapterId.ok)
    return chapterId;
  const title = requiredText(mapper, "title", index);
  if (!title.ok)
    return title;
  const indexRaw = mapper.scalar("index");
  if (!indexRaw.ok)
    return indexRaw;
  const parsedIndex = asNumber(indexRaw.value);
  const publishedAt = optionalText2(mapper, "publishedAt", index);
  if (!publishedAt.ok)
    return publishedAt;
  const language = mapper.scalar("language");
  if (!language.ok)
    return language;
  const releaseId = mapper.scalar("releaseId");
  if (!releaseId.ok)
    return releaseId;
  const mappedLanguage = language.value === void 0 ? void 0 : normalizeLanguageTag(language.value, languageAliases);
  const normalizedLanguage = mappedLanguage === void 0 || mappedLanguage === UNKNOWN_LANGUAGE_TAG ? defaultLanguage ?? mappedLanguage : mappedLanguage;
  const normalizedRelease = releaseId.value === void 0 ? void 0 : templateText(releaseId.value)?.trim();
  if (normalizedRelease !== void 0 && normalizedRelease.length > RECIPE_LIMITS.releaseIdLength) {
    return err(recipeError(RECIPE_ERROR_CODES.stringLimit, `Release id exceeds ${RECIPE_LIMITS.releaseIdLength} characters.`, { field: "releaseId", size: normalizedRelease.length }));
  }
  return ok({
    id: chapterId.value,
    title: title.value,
    index: parsedIndex !== void 0 ? parsedIndex : index + 1,
    ...normalizedRelease !== void 0 && normalizedRelease.length > 0 ? { releaseId: normalizedRelease } : {},
    ...normalizedLanguage !== void 0 ? { language: normalizedLanguage } : {},
    ...publishedAt.value !== void 0 ? { publishedAt: publishedAt.value } : {}
  });
}
function resolvePageReferer(op, requestUrl) {
  if (op.imageReferer !== "origin")
    return void 0;
  if (!URL.canParse(requestUrl))
    return void 0;
  const origin = new URL(requestUrl).origin;
  if (origin === "null")
    return void 0;
  return `${origin}/`;
}
function normalizePage(mapper, index, domains, referer) {
  const imageUrl = requiredUrl(mapper, "imageUrl", index, domains);
  if (!imageUrl.ok)
    return imageUrl;
  return ok({
    index,
    imageUrl: imageUrl.value,
    ...referer !== void 0 ? { referer } : {}
  });
}
function chapterReleaseId(chapter) {
  return chapter.releaseId ?? chapter.id;
}
function compareReleases(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}
function sortAndDedupeChapters(chapters) {
  const sorted = [...chapters].sort((a, b) => a.index - b.index || compareReleases(chapterReleaseId(a), chapterReleaseId(b)));
  const seen = /* @__PURE__ */ new Set();
  return sorted.filter((chapter) => {
    const release = chapterReleaseId(chapter);
    if (seen.has(release))
      return false;
    seen.add(release);
    return true;
  });
}
function normalizeParamValues(specs, input) {
  const out = {};
  for (const name of Object.keys(input)) {
    if (!(name in specs)) {
      return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Unknown param "${name}".`, { param: name }));
    }
  }
  for (const [name, spec] of Object.entries(specs)) {
    let value = input[name];
    if (value === void 0 || value === null) {
      if (spec.default !== void 0)
        value = spec.default;
      else if (spec.required === false)
        continue;
      else {
        return err(recipeError(RECIPE_ERROR_CODES.paramsMissing, `Param "${name}" is required.`, {
          param: name
        }));
      }
    }
    if (spec.type === "string") {
      if (typeof value !== "string") {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" must be a string.`, {
          param: name
        }));
      }
      if (spec.minLength !== void 0 && value.length < spec.minLength) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" is too short.`, {
          param: name,
          minLength: spec.minLength
        }));
      }
      if (spec.maxLength !== void 0 && value.length > spec.maxLength) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" is too long.`, {
          param: name,
          maxLength: spec.maxLength
        }));
      }
      if (spec.enum !== void 0 && !spec.enum.includes(value)) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" is not an allowed value.`, {
          param: name
        }));
      }
    } else if (spec.type === "integer") {
      if (typeof value !== "number" || !Number.isInteger(value)) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" must be an integer.`, {
          param: name
        }));
      }
      if (spec.min !== void 0 && value < spec.min) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" is below its minimum.`, {
          param: name,
          min: spec.min
        }));
      }
      if (spec.max !== void 0 && value > spec.max) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" is above its maximum.`, {
          param: name,
          max: spec.max
        }));
      }
      if (spec.enum !== void 0 && !spec.enum.includes(value)) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" is not an allowed value.`, {
          param: name
        }));
      }
    } else {
      if (typeof value !== "boolean") {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" must be a boolean.`, {
          param: name
        }));
      }
      if (spec.enum !== void 0 && !spec.enum.includes(value)) {
        return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" is not an allowed value.`, {
          param: name
        }));
      }
    }
    out[name] = value;
  }
  return ok(out);
}
function effectiveInteger(params, input, name) {
  return readInteger(input[name]) ?? readInteger(params[name]?.default);
}
function prepareParams(op, input) {
  const specs = op.request?.params;
  if (specs === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "The operation declares no request step."));
  }
  const candidates = { ...input };
  const pagination = op.pagination;
  if (pagination?.mode === "offset") {
    const hasExplicitPage = readInteger(input[pagination.pageParam]) !== void 0;
    const explicitOffset = readInteger(input[pagination.offsetParam]);
    if (!hasExplicitPage && explicitOffset !== void 0) {
      candidates[pagination.offsetParam] = explicitOffset;
    } else {
      const page = effectiveInteger(specs, input, pagination.pageParam) ?? 1;
      const limit = effectiveInteger(specs, input, pagination.limitParam) ?? 20;
      candidates[pagination.offsetParam] = Math.max(0, (page - 1) * limit);
    }
  }
  return normalizeParamValues(specs, candidates);
}
function checkPaginationBounds(op, params) {
  const pagination = op.pagination;
  const checkPage = (name) => {
    const value = params[name];
    if (typeof value !== "number")
      return ok(void 0);
    if (value < 1 || value > RECIPE_LIMITS.page) {
      return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" must be between 1 and ${RECIPE_LIMITS.page}.`, { param: name, min: 1, max: RECIPE_LIMITS.page }));
    }
    return ok(void 0);
  };
  const checkLimit = (name) => {
    const value = params[name];
    if (typeof value !== "number")
      return ok(void 0);
    if (value < 1 || value > RECIPE_LIMITS.pageLimit) {
      return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" must be between 1 and ${RECIPE_LIMITS.pageLimit}.`, { param: name, min: 1, max: RECIPE_LIMITS.pageLimit }));
    }
    return ok(void 0);
  };
  const checks = [];
  if (pagination?.mode === "page") {
    const pageParam = pagination.pageParam;
    checks.push(() => checkPage(pageParam));
    if (pagination.limitParam !== void 0) {
      const limitParam = pagination.limitParam;
      checks.push(() => checkLimit(limitParam));
    }
  } else if (pagination?.mode === "offset") {
    const pageParam = pagination.pageParam;
    const limitParam = pagination.limitParam;
    checks.push(() => checkPage(pageParam));
    checks.push(() => checkLimit(limitParam));
  }
  if ("page" in params)
    checks.push(() => checkPage("page"));
  if ("limit" in params)
    checks.push(() => checkLimit("limit"));
  for (const check of checks) {
    const result = check();
    if (!result.ok)
      return result;
  }
  return ok(void 0);
}
function buildRequestUrl(request, params, domains) {
  const values = {};
  for (const name of Object.keys(request.params)) {
    const value = params[name];
    const text = templateText(value);
    if (text !== void 0)
      values[name] = text;
  }
  const substituted = substituteTemplate(request.url, values);
  if (!substituted.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.paramsMissing, `Param "${substituted.missing}" is required by the request URL.`, { param: substituted.missing }));
  }
  if (substituted.value.length > RECIPE_LIMITS.urlLength) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, `Built request URL exceeds ${RECIPE_LIMITS.urlLength} characters.`, { limit: RECIPE_LIMITS.urlLength }));
  }
  if (!URL.canParse(substituted.value)) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "Built request URL is not valid."));
  }
  const url2 = new URL(substituted.value);
  if (url2.protocol !== "https:") {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "Request URL must use https."));
  }
  if (url2.username !== "" || url2.password !== "" || url2.port !== "") {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "Request URL must not carry credentials or a port."));
  }
  if (!isDeclaredRecipeHost(domains, url2.hostname)) {
    return err(recipeError(RECIPE_ERROR_CODES.domainUndeclared, `Request host "${url2.hostname}" is not declared in domains.`, { host: url2.hostname }));
  }
  return ok(url2.toString());
}
function resolvedBodyValue(field, params) {
  if (typeof field === "object" && field !== null && "param" in field) {
    const param = field.param;
    if (typeof param !== "string") {
      return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "A body param reference is invalid."));
    }
    const value = params[param];
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
      return err(recipeError(RECIPE_ERROR_CODES.paramsMissing, `Param "${param}" is required by the request body.`, { param }));
    }
    return ok(value);
  }
  if (typeof field === "string" || typeof field === "number" || typeof field === "boolean") {
    return ok(field);
  }
  return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "A body field declaration is invalid."));
}
function buildV2RequestBody(request, params) {
  if (request.method !== "POST")
    return ok(void 0);
  const declaration = request.body;
  if (declaration === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "A POST request requires a declared body."));
  }
  let body;
  if (declaration.kind === "form") {
    const fields = new URLSearchParams();
    for (const [name, field] of Object.entries(declaration.fields)) {
      const value = resolvedBodyValue(field, params);
      if (!value.ok)
        return value;
      fields.append(name, String(value.value));
    }
    body = fields.toString();
  } else if (declaration.kind === "json") {
    const fields = {};
    for (const [name, field] of Object.entries(declaration.fields)) {
      const value = resolvedBodyValue(field, params);
      if (!value.ok)
        return value;
      fields[name] = value.value;
    }
    body = JSON.stringify(fields);
  } else {
    let variables;
    if (declaration.variables !== void 0) {
      variables = {};
      for (const [name, field] of Object.entries(declaration.variables)) {
        const value = resolvedBodyValue(field, params);
        if (!value.ok)
          return value;
        variables[name] = value.value;
      }
    }
    body = JSON.stringify({
      operationName: declaration.operationName,
      query: declaration.document,
      ...variables !== void 0 ? { variables } : {}
    });
  }
  if (utf8ByteLength(body) > RECIPE_LIMITS.requestBodyBytes) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, `Request body exceeds ${RECIPE_LIMITS.requestBodyBytes} bytes.`, { limit: RECIPE_LIMITS.requestBodyBytes }));
  }
  return ok(body);
}
function emptyHeadResult(operation, params) {
  switch (operation) {
    case "search":
    case "browseLatest":
    case "browsePopular":
    case "browseTrending":
    case "browseRecent":
    case "browseTopRated":
    case "browseFinished":
    case "browseGenre":
      return ok({ items: [] });
    case "detail":
      return ok({
        providerMangaId: toProviderMangaId(String(params["mangaId"] ?? "")),
        titles: []
      });
    case "chapters":
      return ok([]);
    case "pages":
      return ok([]);
  }
}
function applyLanguagePlan(url2, plan) {
  if (plan.queryParam === void 0 || plan.values === void 0)
    return ok(url2);
  if (!URL.canParse(url2)) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "Request URL is not valid."));
  }
  const parsed = new URL(url2);
  if (parsed.searchParams.has(plan.queryParam)) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, `The language parameter "${plan.queryParam}" is already present.`, { param: plan.queryParam }));
  }
  for (const value of plan.values)
    parsed.searchParams.append(plan.queryParam, value);
  const text = parsed.toString();
  if (text.length > RECIPE_LIMITS.urlLength) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, `Built request URL exceeds ${RECIPE_LIMITS.urlLength} characters.`, { limit: RECIPE_LIMITS.urlLength }));
  }
  return ok(text);
}
function resolveContextValues(op, root) {
  const out = {};
  if (op.context === void 0)
    return ok(out);
  for (const [name, expression] of Object.entries(op.context)) {
    const parsed = parseJsonPath(expression, true);
    if (!parsed.ok) {
      return err(recipeError(RECIPE_ERROR_CODES.invalid, `Context path "${expression}" is invalid.`, {
        path: expression
      }));
    }
    const evaluation = evaluateJsonPath(root, parsed.steps);
    if (evaluation.overflow) {
      return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Context path "${expression}" overflowed.`, {
        path: expression
      }));
    }
    const first = evaluation.values[0];
    if (first !== void 0)
      out[name] = first;
  }
  return ok(out);
}
function itemLimitForOperation(operation) {
  if (operation === "chapters")
    return RECIPE_LIMITS.chaptersItems;
  if (operation === "pages")
    return RECIPE_LIMITS.pagesItems;
  return RECIPE_LIMITS.items;
}
function selectJsonPath(path, root, maxItems) {
  const parsed = parseJsonPath(path, true);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, `Items path "${path}" is invalid.`, {
      path
    }));
  }
  const evaluation = evaluateJsonPath(root, parsed.steps, maxItems * 4);
  if (evaluation.overflow) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Items path "${path}" selected more than ${maxItems * 4} values.`, { limit: maxItems * 4 }));
  }
  let values = evaluation.values;
  if (values.length === 1) {
    const only = values[0];
    if (Array.isArray(only))
      values = only;
  }
  if (values.length > maxItems) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Operation selected ${values.length} items (limit ${maxItems}).`, { count: values.length, limit: maxItems }));
  }
  return ok(values);
}
function selectJsonItems(op, root, maxItems = RECIPE_LIMITS.items) {
  let selected = ok([]);
  for (const path of typeof op.items === "string" ? [op.items] : op.items) {
    selected = selectJsonPath(path, root, maxItems);
    if (!selected.ok || selected.value.length > 0)
      break;
  }
  return selected;
}
function selectHtmlItems(op, root, extended, maxItems = RECIPE_LIMITS.items) {
  const parsed = parseSelector(op.items, { extended });
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, `Items selector is invalid: ${parsed.reason}`, {
      selector: op.items
    }));
  }
  const selected = selectElements(root, parsed.groups, false, maxItems, { extended });
  if (selected.elements.length > maxItems) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Operation selected ${selected.elements.length} items (limit ${maxItems}).`, { count: selected.elements.length, limit: maxItems }));
  }
  if (selected.truncated) {
    return err(recipeError(RECIPE_ERROR_CODES.selectorLimit, `Selector walk exceeded ${RECIPE_LIMITS.selectorNodes} elements.`, { limit: RECIPE_LIMITS.selectorNodes }));
  }
  return ok(selected.elements);
}
function firstRootValue(root, expression) {
  const parsed = parseJsonPath(expression, true);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.invalid, `Path "${expression}" is invalid.`, {
      path: expression
    }));
  }
  const evaluation = evaluateJsonPath(root, parsed.steps);
  if (evaluation.overflow) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Path "${expression}" overflowed.`, {
      path: expression
    }));
  }
  if (evaluation.values.length > 1) {
    return err(recipeError(RECIPE_ERROR_CODES.parseAmbiguous, `Path "${expression}" selected more than one value.`, { path: expression }));
  }
  return ok(evaluation.values[0]);
}
function computeHasMore(op, params, root, itemCount) {
  const pagination = op.pagination;
  if (pagination === void 0)
    return ok(void 0);
  if (pagination.mode === "cursor") {
    const next = firstRootValue(root, pagination.nextPagePath);
    if (!next.ok)
      return next;
    const text = templateText(next.value);
    return ok(text !== void 0 && text.length > 0);
  }
  const page = readInteger(params[pagination.pageParam]) ?? 1;
  const limit = pagination.limitParam !== void 0 ? readInteger(params[pagination.limitParam]) : void 0;
  const total = pagination.totalPath !== void 0 ? (() => {
    const value = firstRootValue(root, pagination.totalPath);
    if (!value.ok)
      return value;
    return ok(readFiniteNumber(value.value));
  })() : ok(void 0);
  if (!total.ok)
    return total;
  if (pagination.mode === "offset") {
    const offset = readInteger(params[pagination.offsetParam]) ?? 0;
    if (total.value !== void 0 && limit !== void 0) {
      return ok(offset + limit < total.value);
    }
    return ok(limit !== void 0 ? itemCount >= limit : itemCount > 0);
  }
  if (total.value !== void 0 && limit !== void 0) {
    return ok(page * limit < total.value);
  }
  return ok(limit !== void 0 ? itemCount >= limit : itemCount > 0);
}
function createCpuBudget(now) {
  return { now, deadline: now() + RECIPE_LIMITS.timeBudgetMs };
}
async function requestExcludingBudget(deps, request, budget) {
  const waitStartedAt = budget.now();
  try {
    return await deps.request(request);
  } finally {
    const waitedMs = budget.now() - waitStartedAt;
    if (waitedMs > 0)
      budget.deadline += waitedMs;
  }
}
function timeLimited() {
  return err(recipeError(RECIPE_ERROR_CODES.timeLimit, `Operation exceeded its ${RECIPE_LIMITS.timeBudgetMs} ms budget.`, { limitMs: RECIPE_LIMITS.timeBudgetMs }));
}
function transportFailure(error) {
  const status = error.details?.status;
  const retryAfterMs = error.details?.retryAfterMs;
  return err(createAppError({
    code: RECIPE_ERROR_CODES.transportFailed,
    message: `Recipe request failed: ${error.code}${typeof status === "number" ? ` (HTTP ${status})` : ""}.`,
    retryable: error.retryable === true,
    details: {
      transport: error.code,
      ...typeof status === "number" ? { status } : {},
      ...typeof retryAfterMs === "number" ? { retryAfterMs } : {}
    }
  }));
}
async function runJsonOperation(recipe, op, operation, params, requestUrl, bodyText, now, deadline) {
  const parsed = parseBoundedJson(bodyText, RECIPE_LIMITS.responseBytes);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, "Response is not valid JSON.", {
      offset: parsed.offset
    }));
  }
  if (now() > deadline)
    return timeLimited();
  const root = parsed.value;
  const contextValues = resolveContextValues(op, root);
  if (!contextValues.ok)
    return contextValues;
  const selection = selectJsonItems(op, root, itemLimitForOperation(operation));
  if (!selection.ok)
    return selection;
  const items = selection.value;
  const context = {
    domains: recipe.domains,
    baseUrl: op.baseUrl ?? requestUrl,
    contextValues: contextValues.value
  };
  if (operation === "detail") {
    if (items.length === 0) {
      return err(recipeError(RECIPE_ERROR_CODES.parseMissing, "Detail selection matched no item.", {
        field: "items"
      }));
    }
    if (items.length > 1) {
      return err(recipeError(RECIPE_ERROR_CODES.parseAmbiguous, `Detail selection matched ${items.length} items (expected one).`, { count: items.length }));
    }
    const item = items[0];
    return normalizeDetail(createJsonMapper(op, item, context), recipe.domains);
  }
  if (isRecipeSearchShapedOperation(operation)) {
    const mapped2 = [];
    for (let index = 0; index < items.length; index += 1) {
      if (now() > deadline)
        return timeLimited();
      const result = normalizeSearchItem(createJsonMapper(op, items[index], context), index, recipe.domains, scoreScaleOf(op));
      if (!result.ok)
        return result;
      mapped2.push(result.value);
    }
    const hasMore = computeHasMore(op, params, root, items.length);
    if (!hasMore.ok)
      return hasMore;
    return ok({
      items: operation === "search" ? mapped2 : dedupeBrowseItems(mapped2),
      ...hasMore.value !== void 0 ? { hasMore: hasMore.value } : {}
    });
  }
  if (operation === "chapters") {
    const defaultLanguage = singleDeclaredLanguage(recipe.languages);
    const mapped2 = [];
    for (let index = 0; index < items.length; index += 1) {
      if (now() > deadline)
        return timeLimited();
      const result = normalizeChapter(createJsonMapper(op, items[index], context), index, recipe.languageAliases, defaultLanguage);
      if (!result.ok)
        return result;
      mapped2.push(result.value);
    }
    return ok(sortAndDedupeChapters(mapped2));
  }
  const mapped = [];
  const pageReferer = resolvePageReferer(op, requestUrl);
  for (let index = 0; index < items.length; index += 1) {
    if (now() > deadline)
      return timeLimited();
    const result = normalizePage(createJsonMapper(op, items[index], context), index, recipe.domains, pageReferer);
    if (!result.ok)
      return result;
    mapped.push(result.value);
  }
  return ok(mapped);
}
function runHtmlOperation(recipe, op, operation, params, requestUrl, bodyText, now, deadline) {
  const parsed = parseHtml(bodyText);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, "Response is not parseable HTML."));
  }
  if (now() > deadline)
    return timeLimited();
  const extended = recipe.schemaVersion === 2;
  const selection = selectHtmlItems(op, parsed.value, extended, itemLimitForOperation(operation));
  if (!selection.ok)
    return selection;
  const items = selection.value;
  const baseUrl = op.baseUrl ?? requestUrl;
  const mapperFor = (element) => createHtmlMapper(op, element, baseUrl, extended);
  if (operation === "detail") {
    if (items.length === 0) {
      return err(recipeError(RECIPE_ERROR_CODES.parseMissing, "Detail selection matched no element.", {
        field: "items"
      }));
    }
    if (items.length > 1) {
      return err(recipeError(RECIPE_ERROR_CODES.parseAmbiguous, `Detail selection matched ${items.length} elements (expected one).`, { count: items.length }));
    }
    const first = items[0];
    if (first === void 0) {
      return err(recipeError(RECIPE_ERROR_CODES.parseMissing, "Detail selection matched no element.", {
        field: "items"
      }));
    }
    return normalizeDetail(mapperFor(first), recipe.domains);
  }
  if (isRecipeSearchShapedOperation(operation)) {
    const mapped2 = [];
    for (let index = 0; index < items.length; index += 1) {
      if (now() > deadline)
        return timeLimited();
      const element = items[index];
      if (element === void 0)
        continue;
      const result = normalizeSearchItem(mapperFor(element), index, recipe.domains, scoreScaleOf(op));
      if (!result.ok)
        return result;
      mapped2.push(result.value);
    }
    const hasMore = computeHasMore(op, params, void 0, items.length);
    if (!hasMore.ok)
      return hasMore;
    return ok({
      items: operation === "search" ? mapped2 : dedupeBrowseItems(mapped2),
      ...hasMore.value !== void 0 ? { hasMore: hasMore.value } : {}
    });
  }
  if (operation === "chapters") {
    const defaultLanguage = singleDeclaredLanguage(recipe.languages);
    const mapped2 = [];
    for (let index = 0; index < items.length; index += 1) {
      if (now() > deadline)
        return timeLimited();
      const element = items[index];
      if (element === void 0)
        continue;
      const result = normalizeChapter(mapperFor(element), index, recipe.languageAliases, defaultLanguage);
      if (!result.ok)
        return result;
      mapped2.push(result.value);
    }
    return ok(sortAndDedupeChapters(mapped2));
  }
  const mapped = [];
  const pageReferer = resolvePageReferer(op, requestUrl);
  for (let index = 0; index < items.length; index += 1) {
    if (now() > deadline)
      return timeLimited();
    const element = items[index];
    if (element === void 0)
      continue;
    const result = normalizePage(mapperFor(element), index, recipe.domains, pageReferer);
    if (!result.ok)
      return result;
    mapped.push(result.value);
  }
  return ok(mapped);
}
async function runOperation(recipe, operation, params, deps) {
  const operations = recipe.operations;
  const op = operations[operation];
  if (op === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.operationUnsupported, `Recipe does not declare the ${operation} operation.`, { operation }));
  }
  const now = deps.now ?? Date.now;
  const budget = createCpuBudget(now);
  const prepared = prepareParams(op, params);
  if (!prepared.ok)
    return prepared;
  if (operation === "browseGenre") {
    const genre = prepared.value["genre"];
    if (typeof genre !== "string" || !isSafeRecipeGenreValue(genre)) {
      return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, 'Param "genre" must be a safe genre identifier without path traversal or URL delimiters.', { param: "genre" }));
    }
  }
  const bounds = checkPaginationBounds(op, prepared.value);
  if (!bounds.ok)
    return bounds;
  const built = buildRequestUrl(op.request, prepared.value, recipe.domains);
  if (!built.ok)
    return built;
  if (now() > budget.deadline)
    return timeLimited();
  const request = {
    url: built.value,
    method: "GET",
    operation,
    timeoutMs: op.request.timeoutMs ?? RECIPE_DEFAULT_TIMEOUT_MS,
    ...op.request.headers !== void 0 ? { headers: op.request.headers } : {}
  };
  const response = await requestExcludingBudget(deps, request, budget);
  if (!response.ok)
    return transportFailure(response.error);
  if (now() > budget.deadline)
    return timeLimited();
  if (utf8ByteLength(response.value.bodyText) > RECIPE_LIMITS.responseBytes) {
    return err(recipeError(RECIPE_ERROR_CODES.responseLimit, `Response body exceeds ${RECIPE_LIMITS.responseBytes} bytes.`, { limit: RECIPE_LIMITS.responseBytes }));
  }
  if (op.response === "json") {
    return runJsonOperation(recipe, op, operation, prepared.value, built.value, response.value.bodyText, now, budget.deadline);
  }
  return runHtmlOperation(recipe, op, operation, prepared.value, built.value, response.value.bodyText, now, budget.deadline);
}
async function runV2SingleOperation(recipe, operation, params, deps) {
  const op = recipe.operations[operation];
  if (op === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.operationUnsupported, `Recipe does not declare the ${operation} operation.`, { operation }));
  }
  if (op.steps !== void 0) {
    return runV2SteppedSingleOperation(recipe, operation, op, params, deps);
  }
  const requestPlan = op.request;
  if (requestPlan === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "The operation declares no request step."));
  }
  const now = deps.now ?? Date.now;
  const budget = createCpuBudget(now);
  const prepared = prepareParams(op, params);
  if (!prepared.ok)
    return prepared;
  if (operation === "browseGenre") {
    const genre = prepared.value["genre"];
    if (typeof genre !== "string" || !isSafeRecipeGenreValue(genre)) {
      return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, 'Param "genre" must be a safe genre identifier without path traversal or URL delimiters.', { param: "genre" }));
    }
  }
  const bounds = checkPaginationBounds(op, prepared.value);
  if (!bounds.ok)
    return bounds;
  const language = resolveRecipeLanguagePlan(recipe, op, deps.contentSelection);
  if (!language.ok)
    return language;
  const built = buildRequestUrl(requestPlan, prepared.value, recipe.domains);
  if (!built.ok)
    return built;
  const requestUrl = applyLanguagePlan(built.value, language.value);
  if (!requestUrl.ok)
    return requestUrl;
  if (now() > budget.deadline)
    return timeLimited();
  const body = buildV2RequestBody(requestPlan, prepared.value);
  if (!body.ok)
    return body;
  const request = {
    url: requestUrl.value,
    method: requestPlan.method,
    operation,
    timeoutMs: requestPlan.timeoutMs ?? RECIPE_DEFAULT_TIMEOUT_MS,
    ...body.value !== void 0 ? { body: body.value } : {},
    ...requestPlan.headers !== void 0 ? { headers: requestPlan.headers } : {}
  };
  const response = await requestExcludingBudget(deps, request, budget);
  if (!response.ok)
    return transportFailure(response.error);
  if (now() > budget.deadline)
    return timeLimited();
  if (requestPlan.method === "HEAD")
    return emptyHeadResult(operation, prepared.value);
  if (utf8ByteLength(response.value.bodyText) > RECIPE_LIMITS.responseBytes) {
    return err(recipeError(RECIPE_ERROR_CODES.responseLimit, `Response body exceeds ${RECIPE_LIMITS.responseBytes} bytes.`, { limit: RECIPE_LIMITS.responseBytes }));
  }
  if (op.response === "json") {
    return runJsonOperation(recipe, op, operation, prepared.value, requestUrl.value, response.value.bodyText, now, budget.deadline);
  }
  return runHtmlOperation(recipe, op, operation, prepared.value, requestUrl.value, response.value.bodyText, now, budget.deadline);
}
async function priorOutputsDigest(outputs) {
  return canonicalTextHash(canonicalDocumentText(outputs), 32);
}
function stepRequestFailure(error) {
  if (error.code.startsWith("extensions.recipe."))
    return err(error);
  return transportFailure(error);
}
function checkSteppedInputKeys(steps, input) {
  const declared = /* @__PURE__ */ new Set();
  for (const step of steps) {
    for (const name of Object.keys(step.request.params))
      declared.add(name);
  }
  for (const name of Object.keys(input)) {
    if (!declared.has(name)) {
      return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Unknown param "${name}".`, { param: name }));
    }
  }
  return ok(void 0);
}
function resolveSteppedLanguages(recipe, steps, selection) {
  const resolved = [];
  for (const step of steps) {
    const language = resolveRecipeLanguagePlanFor(recipe, step.language, selection);
    if (!language.ok)
      return language;
    resolved.push(language.value);
  }
  return ok(resolved);
}
function resolveReferencedParam(step, name, from, priorRoots) {
  const ref = parseRecipeStepRef(from);
  if (!ref.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" reference is invalid.`, {
      param: name,
      step: step.index
    }));
  }
  if (ref.stepIndex >= step.index || ref.stepIndex >= priorRoots.length) {
    return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" must reference an earlier declared step.`, { param: name, step: step.index }));
  }
  const parsedPath = parseJsonPath(ref.path, false);
  if (!parsedPath.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" reference path is invalid.`, {
      param: name,
      step: step.index
    }));
  }
  const evaluation = evaluateJsonPath(priorRoots[ref.stepIndex], parsedPath.steps, RECIPE_LIMITS.selectionList);
  if (evaluation.overflow) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `Param "${name}" reference selected more than ${RECIPE_LIMITS.selectionList} values.`, { param: name, limit: RECIPE_LIMITS.selectionList }));
  }
  if (evaluation.values.length === 0) {
    return err(recipeError(RECIPE_ERROR_CODES.paramsMissing, `Param "${name}" reference selected no value.`, {
      param: name,
      step: step.index,
      ref: from
    }));
  }
  if (evaluation.values.length > 1) {
    return err(recipeError(RECIPE_ERROR_CODES.parseAmbiguous, `Param "${name}" reference selected ${evaluation.values.length} values (expected one).`, { param: name, step: step.index, count: evaluation.values.length }));
  }
  const value = evaluation.values[0];
  if (value === null || typeof value === "object") {
    return err(recipeError(RECIPE_ERROR_CODES.paramsInvalid, `Param "${name}" reference is not a scalar param value.`, { param: name, step: step.index }));
  }
  return ok(value);
}
function prepareSteppedParams(op, step, input, priorRoots, finalIndex) {
  const specs = step.request.params;
  const candidates = {};
  for (const name of Object.keys(specs)) {
    if (Object.prototype.hasOwnProperty.call(input, name)) {
      const spec = specs[name];
      if (spec !== void 0 && spec.from !== void 0)
        continue;
      candidates[name] = input[name];
    }
  }
  for (const [name, spec] of Object.entries(specs)) {
    if (spec.from === void 0)
      continue;
    const resolved = resolveReferencedParam(step, name, spec.from, priorRoots);
    if (!resolved.ok)
      return resolved;
    candidates[name] = resolved.value;
  }
  if (step.index === finalIndex && op.pagination?.mode === "offset") {
    const page = effectiveInteger(specs, candidates, op.pagination.pageParam) ?? 1;
    const limit = effectiveInteger(specs, candidates, op.pagination.limitParam) ?? 20;
    candidates[op.pagination.offsetParam] = Math.max(0, (page - 1) * limit);
  }
  return normalizeParamValues(specs, candidates);
}
async function executeSteppedRequest(recipe, operation, step, preparedParams, language, deps, budget, onRequest) {
  const built = buildRequestUrl(step.request, preparedParams, recipe.domains);
  if (!built.ok)
    return built;
  const requestUrl = applyLanguagePlan(built.value, language);
  if (!requestUrl.ok)
    return requestUrl;
  if (budget.now() > budget.deadline)
    return timeLimited();
  const body = buildV2RequestBody(step.request, preparedParams);
  if (!body.ok)
    return body;
  if (onRequest !== void 0) {
    const requestBudget = onRequest();
    if (!requestBudget.ok)
      return requestBudget;
  }
  const request = {
    url: requestUrl.value,
    method: step.request.method,
    operation,
    stepIndex: step.index,
    timeoutMs: step.request.timeoutMs ?? RECIPE_DEFAULT_TIMEOUT_MS,
    ...body.value !== void 0 ? { body: body.value } : {},
    ...step.request.headers !== void 0 ? { headers: step.request.headers } : {}
  };
  const response = await requestExcludingBudget(deps, request, budget);
  if (!response.ok)
    return stepRequestFailure(response.error);
  if (budget.now() > budget.deadline)
    return timeLimited();
  if (step.request.method === "HEAD") {
    return ok({ bodyText: "", requestUrl: requestUrl.value, params: preparedParams });
  }
  if (utf8ByteLength(response.value.bodyText) > RECIPE_LIMITS.responseBytes) {
    return err(recipeError(RECIPE_ERROR_CODES.responseLimit, `Response body exceeds ${RECIPE_LIMITS.responseBytes} bytes.`, { limit: RECIPE_LIMITS.responseBytes }));
  }
  return ok({
    bodyText: response.value.bodyText,
    requestUrl: requestUrl.value,
    params: preparedParams
  });
}
async function runV2SteppedSingleOperation(recipe, operation, op, params, deps) {
  const steps = recipeOperationSteps(op);
  const now = deps.now ?? Date.now;
  const budget = createCpuBudget(now);
  const input = params;
  const keys = checkSteppedInputKeys(steps, input);
  if (!keys.ok)
    return keys;
  const languages = resolveSteppedLanguages(recipe, steps, deps.contentSelection);
  if (!languages.ok)
    return languages;
  const finalIndex = steps.length - 1;
  const priorRoots = [];
  for (const step of steps) {
    const prepared = prepareSteppedParams(op, step, input, priorRoots, finalIndex);
    if (!prepared.ok)
      return prepared;
    const bounds = checkPaginationBounds(op, prepared.value);
    if (!bounds.ok)
      return bounds;
    const executed = await executeSteppedRequest(recipe, operation, step, prepared.value, languages.value[step.index], deps, budget);
    if (!executed.ok)
      return executed;
    const isFinal = step.index === finalIndex;
    if (step.request.method === "HEAD") {
      if (!isFinal) {
        priorRoots.push(null);
        continue;
      }
      return emptyHeadResult(operation, executed.value.params);
    }
    if (!isFinal) {
      const parsed = parseBoundedJson(executed.value.bodyText, RECIPE_LIMITS.responseBytes);
      if (!parsed.ok) {
        return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, `Step ${step.index} response is not valid JSON.`, { step: step.index, offset: parsed.offset }));
      }
      priorRoots.push(parsed.value);
      continue;
    }
    if (op.response === "json") {
      return runJsonOperation(recipe, op, operation, executed.value.params, executed.value.requestUrl, executed.value.bodyText, now, budget.deadline);
    }
    return runHtmlOperation(recipe, op, operation, executed.value.params, executed.value.requestUrl, executed.value.bodyText, now, budget.deadline);
  }
  return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "The operation declared no request steps."));
}
async function steppedFeedIncomplete(items, state, reason, binding, stepIndex, outputsDigest) {
  if (state === void 0) {
    return { items: sortAndDedupeChapters(items), complete: false, reason };
  }
  const next = await encodeChapterContinuation(state, binding, "chapters", {
    stepIndex,
    priorOutputsDigest: outputsDigest
  });
  if (next === void 0) {
    return {
      items: sortAndDedupeChapters(items),
      complete: false,
      reason: "continuation-too-long"
    };
  }
  return { items: sortAndDedupeChapters(items), complete: false, next, reason };
}
async function runV2SteppedChapterFeed(recipe, op, params, deps) {
  const steps = recipeOperationSteps(op);
  const finalIndex = steps.length - 1;
  const finalStep = steps[finalIndex];
  const binding = deps.continuationBinding ?? {
    providerId: "",
    recipeDigest: ""
  };
  const continuationValue = params["continuation"];
  const continuation = await parseChapterContinuation(continuationValue, op, binding, "chapters");
  if (!continuation.ok)
    return continuation;
  const now = deps.now ?? Date.now;
  const budget = createCpuBudget(now);
  const baseInput = { ...params };
  delete baseInput["continuation"];
  const keys = checkSteppedInputKeys(steps, baseInput);
  if (!keys.ok)
    return keys;
  const languages = resolveSteppedLanguages(recipe, steps, deps.contentSelection);
  if (!languages.ok)
    return languages;
  const finalLanguage = languages.value[finalIndex];
  const filter2 = finalLanguage.localFilter;
  const priorRoots = [];
  let totalRequests = 0;
  for (const step of steps.slice(0, finalIndex)) {
    const prepared = prepareSteppedParams(op, step, baseInput, priorRoots, finalIndex);
    if (!prepared.ok)
      return prepared;
    const bounds = checkPaginationBounds(op, prepared.value);
    if (!bounds.ok)
      return bounds;
    const executed = await executeSteppedRequest(recipe, "chapters", step, prepared.value, languages.value[step.index], deps, budget, () => {
      if (totalRequests >= RECIPE_LIMITS.chapterPages) {
        return err(recipeError(RECIPE_ERROR_CODES.budgetLimit, `The plan exceeded its ${RECIPE_LIMITS.chapterPages}-request shared budget.`, { limit: RECIPE_LIMITS.chapterPages }));
      }
      totalRequests += 1;
      return ok(void 0);
    });
    if (!executed.ok)
      return executed;
    if (step.request.method === "HEAD") {
      priorRoots.push(null);
      continue;
    }
    const parsed = parseBoundedJson(executed.value.bodyText, RECIPE_LIMITS.responseBytes);
    if (!parsed.ok) {
      return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, `Step ${step.index} response is not valid JSON.`, { step: step.index, offset: parsed.offset }));
    }
    priorRoots.push(parsed.value);
  }
  const outputsDigest = await priorOutputsDigest(priorRoots);
  if (continuationValue !== void 0) {
    const state = continuation.value;
    if (state === void 0 || state.stepIndex !== finalIndex || state.priorOutputsDigest !== outputsDigest) {
      return err(recipeError(RECIPE_ERROR_CODES.continuationInvalid, "A chapter continuation does not match the prior step outputs.", { limit: RECIPE_LIMITS.continuationLength }));
    }
  }
  let pageState = continuationValue === void 0 ? void 0 : continuation.value;
  if (continuationValue !== void 0 && pageState === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.continuationInvalid, "A chapter continuation is missing its page state.", { limit: RECIPE_LIMITS.continuationLength }));
  }
  const collected = [];
  let rawRows = 0;
  const pagesCap = RECIPE_LIMITS.chapterPages;
  while (rawRows < RECIPE_LIMITS.chapterRows) {
    const pageStateAtStart = pageState;
    const pageInput = paramsWithPageState(op, baseInput, pageStateAtStart);
    const prepared = prepareSteppedParams(op, finalStep, pageInput, priorRoots, finalIndex);
    if (!prepared.ok)
      return prepared;
    const bounds = checkPaginationBounds(op, prepared.value);
    if (!bounds.ok)
      return bounds;
    if (totalRequests >= pagesCap) {
      return ok(await steppedFeedIncomplete(collected, pageStateAtStart, "page-limit", binding, finalIndex, outputsDigest));
    }
    const executed = await executeSteppedRequest(recipe, "chapters", finalStep, prepared.value, finalLanguage, deps, budget, () => {
      if (totalRequests >= pagesCap) {
        return err(recipeError(RECIPE_ERROR_CODES.budgetLimit, `The plan exceeded its ${pagesCap}-request shared budget.`, { limit: pagesCap }));
      }
      totalRequests += 1;
      return ok(void 0);
    });
    if (!executed.ok)
      return executed;
    if (finalStep.request.method === "HEAD") {
      return ok({ items: sortAndDedupeChapters(collected), complete: true });
    }
    const page = op.response === "json" ? mapJsonChapterPage(recipe, op, prepared.value, executed.value.requestUrl, executed.value.bodyText, now, budget.deadline) : mapHtmlChapterPage(recipe, op, prepared.value, executed.value.requestUrl, executed.value.bodyText, now, budget.deadline);
    if (!page.ok)
      return page;
    rawRows += page.value.chapters.length;
    for (const chapter of page.value.chapters) {
      if (filter2 !== void 0 && !chapterLanguageAllowed(filter2, chapter.language ?? "und")) {
        continue;
      }
      collected.push(chapter);
    }
    if (!page.value.hasMore) {
      return ok({ items: sortAndDedupeChapters(collected), complete: true });
    }
    const nextState = nextPageState(op, finalStep.request.params, prepared.value, page.value);
    if (!nextState.ok)
      return nextState;
    const next = nextState.value;
    if (next === void 0)
      return ok({ items: sortAndDedupeChapters(collected), complete: true });
    if (samePageState(pageStateAtStart, next)) {
      return ok(await steppedFeedIncomplete(collected, void 0, "no-progress", binding, finalIndex, outputsDigest));
    }
    if (rawRows >= RECIPE_LIMITS.chapterRows) {
      return ok(await steppedFeedIncomplete(collected, next, "row-limit", binding, finalIndex, outputsDigest));
    }
    if (totalRequests >= pagesCap) {
      return ok(await steppedFeedIncomplete(collected, next, "page-limit", binding, finalIndex, outputsDigest));
    }
    pageState = next;
  }
  return ok(await steppedFeedIncomplete(collected, pageState, "row-limit", binding, finalIndex, outputsDigest));
}
function mapJsonChapterPage(recipe, op, params, requestUrl, bodyText, now, deadline) {
  const parsed = parseBoundedJson(bodyText, RECIPE_LIMITS.responseBytes);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, "Response is not valid JSON.", {
      offset: parsed.offset
    }));
  }
  if (now() > deadline)
    return timeLimited();
  const root = parsed.value;
  const contextValues = resolveContextValues(op, root);
  if (!contextValues.ok)
    return contextValues;
  const selection = selectJsonItems(op, root, RECIPE_LIMITS.chaptersItems);
  if (!selection.ok)
    return selection;
  const context = {
    domains: recipe.domains,
    baseUrl: op.baseUrl ?? requestUrl,
    contextValues: contextValues.value
  };
  const defaultLanguage = singleDeclaredLanguage(recipe.languages);
  const managed = [];
  for (let index = 0; index < selection.value.length; index += 1) {
    if (now() > deadline)
      return timeLimited();
    const mapped = normalizeChapter(createJsonMapper(op, selection.value[index], context), index, recipe.languageAliases, defaultLanguage);
    if (!mapped.ok)
      return mapped;
    managed.push(mapped.value);
  }
  const hasMore = computeHasMore(op, params, root, selection.value.length);
  if (!hasMore.ok)
    return hasMore;
  let nextCursor;
  if (op.pagination?.mode === "cursor") {
    const next = firstRootValue(root, op.pagination.nextPagePath);
    if (!next.ok)
      return next;
    const text = templateText(next.value);
    if (text !== void 0 && text.length > 0)
      nextCursor = text;
  }
  return ok({
    chapters: managed,
    hasMore: hasMore.value === true,
    ...nextCursor !== void 0 ? { nextCursor } : {}
  });
}
function mapHtmlChapterPage(recipe, op, params, requestUrl, bodyText, now, deadline) {
  const parsed = parseHtml(bodyText);
  if (!parsed.ok) {
    return err(recipeError(RECIPE_ERROR_CODES.parseInvalid, "Response is not parseable HTML."));
  }
  if (now() > deadline)
    return timeLimited();
  const selection = selectHtmlItems(op, parsed.value, true, RECIPE_LIMITS.chaptersItems);
  if (!selection.ok)
    return selection;
  const baseUrl = op.baseUrl ?? requestUrl;
  const defaultLanguage = singleDeclaredLanguage(recipe.languages);
  const managed = [];
  for (let index = 0; index < selection.value.length; index += 1) {
    if (now() > deadline)
      return timeLimited();
    const element = selection.value[index];
    if (element === void 0)
      continue;
    const mapped = normalizeChapter(createHtmlMapper(op, element, baseUrl, true), index, recipe.languageAliases, defaultLanguage);
    if (!mapped.ok)
      return mapped;
    managed.push(mapped.value);
  }
  const hasMore = computeHasMore(op, params, void 0, selection.value.length);
  if (!hasMore.ok)
    return hasMore;
  return ok({ chapters: managed, hasMore: hasMore.value === true });
}
function nextPageState(op, specs, params, page) {
  if (!page.hasMore)
    return ok(void 0);
  const pagination = op.pagination;
  if (pagination === void 0)
    return ok(void 0);
  if (pagination.mode === "cursor") {
    if (page.nextCursor === void 0)
      return ok(void 0);
    if (pagination.cursorParam.length === 0 || !Object.prototype.hasOwnProperty.call(specs, pagination.cursorParam)) {
      return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, `Pagination param "${pagination.cursorParam}" is not declared on the final request step.`, { param: pagination.cursorParam }));
    }
    return ok({ mode: "cursor", cursor: page.nextCursor });
  }
  const pageSpec = specs[pagination.pageParam];
  if (pageSpec === void 0 || pageSpec.type !== "integer") {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, `Pagination param "${pagination.pageParam}" is not an integer on the final request step.`, { param: pagination.pageParam }));
  }
  const current = effectiveInteger(specs, params, pagination.pageParam) ?? 1;
  return ok({ mode: pagination.mode, page: current + 1 });
}
function paramsWithPageState(op, params, state) {
  const pagination = op.pagination;
  if (state === void 0 || pagination === void 0)
    return params;
  if (pagination.mode === "cursor" && state.mode === "cursor") {
    return { ...params, [pagination.cursorParam]: state.cursor };
  }
  if (pagination.mode !== "cursor" && state.mode !== "cursor") {
    return { ...params, [pagination.pageParam]: state.page };
  }
  return params;
}
function samePageState(left, right) {
  if (left === void 0 || right === void 0)
    return false;
  if (left.mode !== right.mode)
    return false;
  if (left.mode === "cursor" && right.mode === "cursor")
    return left.cursor === right.cursor;
  if (left.mode !== "cursor" && right.mode !== "cursor")
    return left.page === right.page;
  return false;
}
async function feedIncomplete(items, state, reason, binding) {
  if (state === void 0) {
    return { items: sortAndDedupeChapters(items), complete: false, reason };
  }
  const next = await encodeChapterContinuation(state, binding, "chapters");
  if (next === void 0) {
    return {
      items: sortAndDedupeChapters(items),
      complete: false,
      reason: "continuation-too-long"
    };
  }
  return { items: sortAndDedupeChapters(items), complete: false, next, reason };
}
async function runV2ChapterFeed(recipe, op, params, deps) {
  if (op.steps !== void 0) {
    return runV2SteppedChapterFeed(recipe, op, params, deps);
  }
  const requestPlan = op.request;
  if (requestPlan === void 0) {
    return err(recipeError(RECIPE_ERROR_CODES.requestInvalid, "The operation declares no request step."));
  }
  const binding = deps.continuationBinding ?? {
    providerId: "",
    recipeDigest: ""
  };
  const continuationValue = params["continuation"];
  const continuation = await parseChapterContinuation(continuationValue, op, binding, "chapters");
  if (!continuation.ok)
    return continuation;
  const language = resolveRecipeLanguagePlan(recipe, op, deps.contentSelection);
  if (!language.ok)
    return language;
  const baseParams = { ...params };
  delete baseParams["continuation"];
  let state = continuation.value;
  const collected = [];
  let pages = 0;
  let rawRows = 0;
  const now = deps.now ?? Date.now;
  const budget = createCpuBudget(now);
  const filter2 = language.value.localFilter;
  while (pages < RECIPE_LIMITS.chapterPages && rawRows < RECIPE_LIMITS.chapterRows) {
    const pageState = state;
    const pageParams = paramsWithPageState(op, baseParams, pageState);
    const prepared = prepareParams(op, pageParams);
    if (!prepared.ok)
      return prepared;
    const bounds = checkPaginationBounds(op, prepared.value);
    if (!bounds.ok)
      return bounds;
    const built = buildRequestUrl(requestPlan, prepared.value, recipe.domains);
    if (!built.ok)
      return built;
    const requestUrl = applyLanguagePlan(built.value, language.value);
    if (!requestUrl.ok)
      return requestUrl;
    if (now() > budget.deadline)
      return timeLimited();
    const body = buildV2RequestBody(requestPlan, prepared.value);
    if (!body.ok)
      return body;
    const request = {
      url: requestUrl.value,
      method: requestPlan.method,
      operation: "chapters",
      timeoutMs: requestPlan.timeoutMs ?? RECIPE_DEFAULT_TIMEOUT_MS,
      ...body.value !== void 0 ? { body: body.value } : {},
      ...requestPlan.headers !== void 0 ? { headers: requestPlan.headers } : {}
    };
    const response = await requestExcludingBudget(deps, request, budget);
    if (!response.ok) {
      if (collected.length > 0) {
        const cancelled = response.error.code === RECIPE_ERROR_CODES.rpcCancelled || response.error.code === RECIPE_ERROR_CODES.rpcStale;
        return ok(await feedIncomplete(collected, pageState, cancelled ? "cancelled" : "partial", binding));
      }
      return transportFailure(response.error);
    }
    if (now() > budget.deadline)
      return timeLimited();
    if (requestPlan.method === "HEAD") {
      return ok({ items: sortAndDedupeChapters(collected), complete: true });
    }
    if (utf8ByteLength(response.value.bodyText) > RECIPE_LIMITS.responseBytes) {
      return err(recipeError(RECIPE_ERROR_CODES.responseLimit, `Response body exceeds ${RECIPE_LIMITS.responseBytes} bytes.`, { limit: RECIPE_LIMITS.responseBytes }));
    }
    const page = op.response === "json" ? mapJsonChapterPage(recipe, op, prepared.value, requestUrl.value, response.value.bodyText, now, budget.deadline) : mapHtmlChapterPage(recipe, op, prepared.value, requestUrl.value, response.value.bodyText, now, budget.deadline);
    if (!page.ok)
      return page;
    pages += 1;
    rawRows += page.value.chapters.length;
    for (const chapter of page.value.chapters) {
      if (filter2 !== void 0 && !chapterLanguageAllowed(filter2, chapter.language ?? "und")) {
        continue;
      }
      collected.push(chapter);
    }
    if (!page.value.hasMore) {
      return ok({ items: sortAndDedupeChapters(collected), complete: true });
    }
    const nextState = nextPageState(op, requestPlan.params, prepared.value, page.value);
    if (!nextState.ok)
      return nextState;
    const next = nextState.value;
    if (next === void 0)
      return ok({ items: sortAndDedupeChapters(collected), complete: true });
    if (samePageState(pageState, next)) {
      return ok(await feedIncomplete(collected, void 0, "no-progress", binding));
    }
    if (pages >= RECIPE_LIMITS.chapterPages) {
      return ok(await feedIncomplete(collected, next, "page-limit", binding));
    }
    if (rawRows >= RECIPE_LIMITS.chapterRows) {
      return ok(await feedIncomplete(collected, next, "row-limit", binding));
    }
    state = next;
  }
  return ok(await feedIncomplete(collected, state, rawRows >= RECIPE_LIMITS.chapterRows ? "row-limit" : "page-limit", binding));
}
async function runRecipeOperationPage(recipe, operation, params, deps) {
  const validated = validateRecipeDocument(recipe);
  if (!validated.ok)
    return err(validated.error);
  if (validated.value.schemaVersion === 1) {
    const result = await runOperation(validated.value, operation, params, deps);
    if (!result.ok)
      return result;
    if (operation === "chapters") {
      return ok({
        items: result.value,
        complete: true
      });
    }
    return result;
  }
  if (operation === "chapters") {
    const op = validated.value.operations.chapters;
    if (op === void 0) {
      return err(recipeError(RECIPE_ERROR_CODES.operationUnsupported, "Recipe does not declare the chapters operation.", { operation }));
    }
    return await runV2ChapterFeed(validated.value, op, params, deps);
  }
  return await runV2SingleOperation(validated.value, operation, params, deps);
}
async function runRecipeOperation(recipe, operation, params, deps) {
  const validated = validateRecipeDocument(recipe);
  if (!validated.ok)
    return err(validated.error);
  if (validated.value.schemaVersion === 1) {
    const result2 = await runOperation(validated.value, operation, params, deps);
    return result2;
  }
  if (operation === "chapters") {
    const op = validated.value.operations.chapters;
    if (op === void 0) {
      return err(recipeError(RECIPE_ERROR_CODES.operationUnsupported, "Recipe does not declare the chapters operation.", { operation }));
    }
    const feed = await runV2ChapterFeed(validated.value, op, params, deps);
    if (!feed.ok)
      return feed;
    return ok(feed.value.items);
  }
  const result = await runV2SingleOperation(validated.value, operation, params, deps);
  return result;
}

// packages/extensions-sdk/dist/recipe/request-url.js
var PLACEHOLDER = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;
function hasRawUrlForbidden(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 32 || code === 127)
      return true;
  }
  return false;
}
function hasQueryForbidden(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const char = value[index];
    if (code <= 31 || code === 127 || char === ";" || char === "\\")
      return true;
  }
  return false;
}
function hasPathForbidden(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const char = value[index];
    if (code <= 31 || code === 127 || char === "/" || char === "\\")
      return true;
  }
  return false;
}
function invalidUrl(message, code = RECIPE_ERROR_CODES.grantDenied) {
  return err(recipeError(code, message, { grant: "path", field: "url" }));
}
function queryPart(raw) {
  const index = raw.indexOf("?");
  return index < 0 ? "" : raw.slice(index + 1);
}
function decodeFormPart(value) {
  return new URLSearchParams(`v=${value.replaceAll("+", "%2B")}`).get("v") ?? "";
}
function queryPartIsSafe(value) {
  let decoded = value;
  for (let pass = 0; pass < 8; pass += 1) {
    if (hasQueryForbidden(decoded))
      return false;
    const next = decodeFormPart(decoded);
    if (next === decoded)
      break;
    decoded = next;
  }
  if (hasQueryForbidden(decoded))
    return false;
  if (/%[0-9a-f]{2}/i.test(decoded))
    return false;
  return true;
}
function parseRecipeIntentUrl(raw, code = RECIPE_ERROR_CODES.grantDenied) {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > RECIPE_LIMITS.urlLength) {
    return invalidUrl("A request URL is missing or too long.", code);
  }
  if (hasRawUrlForbidden(raw)) {
    return invalidUrl("A request URL may not contain whitespace or control characters.", code);
  }
  if (raw.includes("#")) {
    return invalidUrl("A request URL may not carry a fragment.", code);
  }
  if (raw.includes("\\")) {
    return invalidUrl("A request URL may not contain a backslash.", code);
  }
  if (queryPart(raw).includes(";")) {
    return invalidUrl("A request query may not contain a semicolon.", code);
  }
  if (!URL.canParse(raw))
    return invalidUrl("A request URL is not a URL.", code);
  const url2 = new URL(raw);
  if (url2.protocol !== "https:")
    return invalidUrl("A request URL must be https.", code);
  if (url2.username.length > 0 || url2.password.length > 0) {
    return invalidUrl("A request URL may not carry credentials.", code);
  }
  if (url2.port !== "") {
    return invalidUrl("A request URL must use the default https port.", code);
  }
  if (url2.hash !== "") {
    return invalidUrl("A request URL may not carry a fragment.", code);
  }
  for (const [name, value] of url2.searchParams.entries()) {
    if (!queryPartIsSafe(name) || !queryPartIsSafe(value)) {
      return invalidUrl("A request query may not carry control characters, semicolons or separators.", code);
    }
  }
  return ok(url2);
}
function escapeRegExp3(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function decodePathSegment(segment) {
  return new URLSearchParams(`v=${segment.replaceAll("+", "%2B")}`).get("v") ?? "";
}
function decodedSegmentIsSafe(rawSegment) {
  let decoded = rawSegment;
  for (let pass = 0; pass < 3; pass += 1) {
    const next = decodePathSegment(decoded);
    if (next === decoded)
      break;
    decoded = next;
  }
  if (decoded === "." || decoded === "..")
    return false;
  if (hasPathForbidden(decoded))
    return false;
  if (/%[0-9a-f]{2}/i.test(decoded))
    return false;
  return true;
}
function matchesRecipePathTemplate(actualPathname, templatePath) {
  const actualSegments = actualPathname.split("/");
  const templateSegments = (templatePath === "" ? "/" : templatePath).split("/");
  if (actualSegments.length !== templateSegments.length)
    return false;
  for (let index = 0; index < templateSegments.length; index += 1) {
    const templateSegment = templateSegments[index] ?? "";
    const actualSegment = actualSegments[index] ?? "";
    let pattern = "^";
    let last = 0;
    for (const match of templateSegment.matchAll(PLACEHOLDER)) {
      const at = match.index ?? 0;
      pattern += escapeRegExp3(templateSegment.slice(last, at));
      pattern += "[^/]+";
      last = at + match[0].length;
    }
    pattern += escapeRegExp3(templateSegment.slice(last));
    pattern += "$";
    if (!new RegExp(pattern).test(actualSegment))
      return false;
    if (actualSegment.length > 0 && !decodedSegmentIsSafe(actualSegment))
      return false;
  }
  return true;
}

// packages/extensions-sdk/dist/recipe/plan.js
var WIRE_LANGUAGE = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/;
var TEMPLATE_PLACEHOLDER = /\{[A-Za-z_][A-Za-z0-9_]*\}/g;
function denied(operation, grant, message) {
  return err(recipeError(RECIPE_ERROR_CODES.grantDenied, message, {
    operation,
    grant
  }));
}
function templateInfo(url2) {
  const match = /^https:\/\/[^/?#]+([^?#]*)(?:\?([^#]*))?$/.exec(url2);
  if (match === null)
    return void 0;
  const normalized = url2.replace(TEMPLATE_PLACEHOLDER, "x");
  if (!URL.canParse(normalized))
    return void 0;
  const parsed = new URL(normalized);
  if (parsed.protocol !== "https:" || parsed.username !== "" || parsed.password !== "") {
    return void 0;
  }
  if (parsed.port !== "")
    return void 0;
  return {
    path: match[1] === void 0 || match[1] === "" ? "/" : match[1],
    query: match[2] ?? "",
    origin: parsed.origin
  };
}
function recipeQueryGrants(query) {
  const grants = queryGrants(query);
  return Object.fromEntries([...grants.entries()].map(([name, grant]) => [
    name,
    { literalValues: [...grant.literalValues], dynamic: grant.dynamic }
  ]));
}
function decodeQueryPart(value) {
  return new URLSearchParams(`v=${value}`).get("v") ?? "";
}
function queryGrants(query) {
  const grants = /* @__PURE__ */ new Map();
  if (query.length === 0)
    return grants;
  for (const part of query.split("&")) {
    if (part.length === 0)
      continue;
    const equals = part.indexOf("=");
    const rawName = equals >= 0 ? part.slice(0, equals) : part;
    const rawValue = equals >= 0 ? part.slice(equals + 1) : "";
    const name = decodeQueryPart(rawName);
    const existing = grants.get(name) ?? { literalValues: [], dynamic: false };
    if (rawValue.includes("{")) {
      existing.dynamic = true;
    } else {
      existing.literalValues.push(decodeQueryPart(rawValue));
    }
    grants.set(name, existing);
  }
  return grants;
}
function queryValues(url2, name) {
  return url2.searchParams.getAll(name);
}
function languageGrant(operation, plan, url2) {
  if (plan === void 0 || plan.mode === "none" || plan.mode === "full-feed")
    return ok(void 0);
  const values = queryValues(url2, plan.queryParam);
  if (plan.mode === "one" && values.length !== 1) {
    return denied(operation, "language", "A one-language operation must send exactly one value.");
  }
  if (plan.mode === "repeated") {
    if (values.length === 0 || values.length > RECIPE_LIMITS.languageValues) {
      return denied(operation, "language", `A repeated-language operation must send 1-${RECIPE_LIMITS.languageValues} values.`);
    }
  }
  for (const value of values) {
    if (value.length > 35 || !WIRE_LANGUAGE.test(value)) {
      return denied(operation, "language", "A language value is not a bounded wire code.");
    }
  }
  return ok(void 0);
}
function isPlainRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function sameKeys(actual, expected) {
  const expectedSet = new Set(expected);
  const actualSet = new Set(actual);
  const missing = expected.filter((name) => !actualSet.has(name));
  const extra = actual.filter((name) => !expectedSet.has(name));
  return { ok: missing.length === 0 && extra.length === 0, missing, extra };
}
function stringParamProblem(spec, value) {
  if (spec === void 0)
    return "references an undeclared param";
  if (spec.type === "string") {
    if (spec.minLength !== void 0 && value.length < spec.minLength)
      return "is shorter than its param minimum";
    if (spec.maxLength !== void 0 && value.length > spec.maxLength)
      return "is longer than its param maximum";
    if (spec.enum !== void 0 && !spec.enum.includes(value))
      return "is outside its param enum";
    return void 0;
  }
  if (spec.type === "integer") {
    if (!/^-?\d{1,16}$/.test(value))
      return "is not an integer param value";
    const parsed2 = Number(value);
    if (!Number.isSafeInteger(parsed2))
      return "is not a safe integer param value";
    if (spec.min !== void 0 && parsed2 < spec.min)
      return "is below its param minimum";
    if (spec.max !== void 0 && parsed2 > spec.max)
      return "is above its param maximum";
    if (spec.enum !== void 0 && !spec.enum.includes(parsed2))
      return "is outside its param enum";
    return void 0;
  }
  if (value !== "true" && value !== "false")
    return "is not a boolean param value";
  const parsed = value === "true";
  if (spec.enum !== void 0 && !spec.enum.includes(parsed))
    return "is outside its param enum";
  return void 0;
}
function typedParamProblem(spec, value) {
  if (spec === void 0)
    return "references an undeclared param";
  if (spec.type === "string") {
    if (typeof value !== "string")
      return "must be a string param value";
    return stringParamProblem(spec, value);
  }
  if (spec.type === "integer") {
    if (typeof value !== "number" || !Number.isSafeInteger(value)) {
      return "must be an integer param value";
    }
    if (spec.min !== void 0 && value < spec.min)
      return "is below its param minimum";
    if (spec.max !== void 0 && value > spec.max)
      return "is above its param maximum";
    if (spec.enum !== void 0 && !spec.enum.includes(value))
      return "is outside its param enum";
    return void 0;
  }
  if (typeof value !== "boolean")
    return "must be a boolean param value";
  if (spec.enum !== void 0 && !spec.enum.includes(value))
    return "is outside its param enum";
  return void 0;
}
function bodyFieldValue(fieldName, declaration, value, params) {
  if (isPlainRecord(declaration) && typeof declaration["param"] === "string") {
    const problem = typedParamProblem(params[declaration["param"]], value);
    if (problem !== void 0) {
      return { ok: false, message: `Body field "${fieldName}" ${problem}.` };
    }
    return { ok: true, canonical: value };
  }
  if (typeof declaration === "string") {
    if (typeof value !== "string" || value !== declaration) {
      return { ok: false, message: `Body field "${fieldName}" changed its literal value.` };
    }
    return { ok: true, canonical: declaration };
  }
  if (typeof declaration === "number") {
    if (typeof value !== "number" || value !== declaration) {
      return { ok: false, message: `Body field "${fieldName}" changed its literal value.` };
    }
    return { ok: true, canonical: declaration };
  }
  if (typeof declaration === "boolean") {
    if (typeof value !== "boolean" || value !== declaration) {
      return { ok: false, message: `Body field "${fieldName}" changed its literal value.` };
    }
    return { ok: true, canonical: declaration };
  }
  return { ok: false, message: `Body field "${fieldName}" has an unsupported declaration.` };
}
function validateFormBody(operation, declaration, body, params) {
  const declaredNames = Object.keys(declaration.fields);
  const parsed = new URLSearchParams(body);
  const seen = /* @__PURE__ */ new Set();
  const values = /* @__PURE__ */ new Map();
  for (const [name, value] of parsed.entries()) {
    if (seen.has(name)) {
      return denied(operation, "body", `Form body field "${name}" is repeated.`);
    }
    seen.add(name);
    values.set(name, value);
  }
  const keys = sameKeys([...seen], declaredNames);
  if (!keys.ok) {
    if (keys.extra.length > 0) {
      return denied(operation, "body", `Form body field "${keys.extra[0]}" is not declared.`);
    }
    return denied(operation, "body", `Form body field "${keys.missing[0]}" is missing.`);
  }
  const canonical = new URLSearchParams();
  for (const name of declaredNames) {
    const field = declaration.fields[name];
    const value = values.get(name) ?? "";
    if (isPlainRecord(field) && typeof field["param"] === "string") {
      const problem = stringParamProblem(params[field["param"]], value);
      if (problem !== void 0) {
        return denied(operation, "body", `Form body field "${name}" ${problem}.`);
      }
      canonical.append(name, value);
    } else {
      const expected = String(field);
      if (value !== expected) {
        return denied(operation, "body", `Form body field "${name}" changed its literal value.`);
      }
      canonical.append(name, expected);
    }
  }
  return ok(canonical.toString());
}
function validateJsonBody(operation, declaration, body, params) {
  const parsedBody = parseBoundedJson(body, RECIPE_LIMITS.requestBodyBytes);
  if (!parsedBody.ok) {
    return denied(operation, "body", "JSON body is not valid JSON.");
  }
  const parsedJson = parsedBody.value;
  if (!isPlainRecord(parsedJson)) {
    return denied(operation, "body", "JSON body must be an object.");
  }
  const declaredNames = Object.keys(declaration.fields);
  const keys = sameKeys(Object.keys(parsedJson), declaredNames);
  if (!keys.ok) {
    if (keys.extra.length > 0) {
      return denied(operation, "body", `JSON body field "${keys.extra[0]}" is not declared.`);
    }
    return denied(operation, "body", `JSON body field "${keys.missing[0]}" is missing.`);
  }
  const canonical = {};
  for (const name of declaredNames) {
    const result = bodyFieldValue(name, declaration.fields[name], parsedJson[name], params);
    if (!result.ok)
      return denied(operation, "body", result.message);
    canonical[name] = result.canonical;
  }
  return ok(JSON.stringify(canonical));
}
function validateGraphqlBody(operation, declaration, body, params) {
  const documentProblem = readOnlyGraphqlDocumentProblem(declaration.document, declaration.operationName);
  if (documentProblem !== void 0) {
    return denied(operation, "body", `GraphQL document ${documentProblem}.`);
  }
  const parsedBody = parseBoundedJson(body, RECIPE_LIMITS.requestBodyBytes);
  if (!parsedBody.ok) {
    return denied(operation, "body", "GraphQL body is not valid JSON.");
  }
  const parsedJson = parsedBody.value;
  if (!isPlainRecord(parsedJson)) {
    return denied(operation, "body", "GraphQL body must be a JSON object.");
  }
  const allowedKeys = /* @__PURE__ */ new Set(["operationName", "query", "variables"]);
  for (const key of Object.keys(parsedJson)) {
    if (!allowedKeys.has(key)) {
      return denied(operation, "body", `GraphQL body field "${key}" is not allowed.`);
    }
  }
  if (parsedJson["operationName"] !== declaration.operationName) {
    return denied(operation, "body", "GraphQL operationName changed.");
  }
  if (parsedJson["query"] !== declaration.document) {
    return denied(operation, "body", "GraphQL query document changed.");
  }
  const declaredNames = Object.keys(declaration.variables ?? {});
  const rawVariables = parsedJson["variables"];
  if (declaration.variables === void 0) {
    if (rawVariables !== void 0) {
      return denied(operation, "body", "GraphQL variables were not declared.");
    }
  } else {
    if (!isPlainRecord(rawVariables)) {
      return denied(operation, "body", "GraphQL variables must be an object.");
    }
    const keys = sameKeys(Object.keys(rawVariables), declaredNames);
    if (!keys.ok) {
      if (keys.extra.length > 0) {
        return denied(operation, "body", `GraphQL variable "${keys.extra[0]}" is not declared.`);
      }
      return denied(operation, "body", `GraphQL variable "${keys.missing[0]}" is missing.`);
    }
  }
  const canonicalVariables = {};
  if (declaration.variables !== void 0) {
    for (const name of declaredNames) {
      const result = bodyFieldValue(name, declaration.variables[name], rawVariables[name], params);
      if (!result.ok)
        return denied(operation, "body", result.message);
      canonicalVariables[name] = result.canonical;
    }
  }
  return ok(JSON.stringify({
    operationName: declaration.operationName,
    query: declaration.document,
    ...declaration.variables !== void 0 ? { variables: canonicalVariables } : {}
  }));
}
function validateBody(operation, plan, body, params) {
  if (body.length > RECIPE_LIMITS.requestBodyBytes) {
    return denied(operation, "body", "The request body is too large.");
  }
  switch (plan.kind) {
    case "form":
      return validateFormBody(operation, plan, body, params);
    case "json":
      return validateJsonBody(operation, plan, body, params);
    case "graphql":
      return validateGraphqlBody(operation, plan, body, params);
  }
}
var HOST_OWNED_HEADERS = /* @__PURE__ */ new Set([
  "authorization",
  "content-length",
  "content-type",
  "cookie",
  "host",
  "origin",
  "proxy-authorization",
  "referer"
]);
function validateHeaders(operation, plan, intentHeaders) {
  const declared = new Map(Object.entries(plan.headers ?? {}).map(([name, value]) => [name.toLowerCase(), value]));
  for (const [rawName, value] of Object.entries(intentHeaders ?? {})) {
    const name = rawName.toLowerCase();
    if (HOST_OWNED_HEADERS.has(name)) {
      return denied(operation, "header", `The request header "${name}" is host-owned.`);
    }
    if (!declared.has(name)) {
      return denied(operation, "header", `The request header "${name}" is not declared.`);
    }
    if (value !== declared.get(name)) {
      return denied(operation, "header", `The request header "${name}" changed its value.`);
    }
  }
  return ok(void 0);
}
function escapeRegExp4(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function decodeSegment(segment) {
  return new URLSearchParams(`v=${segment.replaceAll("+", "%2B")}`).get("v") ?? "";
}
function extractPlaceholderFromText(templateText2, actualText, placeholderName) {
  let pattern = "^";
  let last = 0;
  let captureIndex = 0;
  let targetGroup = -1;
  for (const match of templateText2.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g)) {
    const at = match.index ?? 0;
    pattern += escapeRegExp4(templateText2.slice(last, at));
    captureIndex += 1;
    if (match[1] === placeholderName) {
      targetGroup = captureIndex;
    }
    pattern += "(.+?)";
    last = at + match[0].length;
  }
  if (targetGroup < 0)
    return void 0;
  pattern += escapeRegExp4(templateText2.slice(last));
  pattern += "$";
  const matched = new RegExp(pattern).exec(actualText);
  return matched?.[targetGroup];
}
function validateBrowseGenreIntent(operation, template, url2, params) {
  if (operation !== "browseGenre")
    return ok(void 0);
  const spec = params["genre"];
  let checked = false;
  if (template.path.includes("{genre}")) {
    const templateSegments = template.path.split("/");
    const actualSegments = url2.pathname.split("/");
    for (let index = 0; index < templateSegments.length; index += 1) {
      const templateSegment = templateSegments[index] ?? "";
      if (!templateSegment.includes("{genre}"))
        continue;
      const actualSegment = actualSegments[index] ?? "";
      const raw = extractPlaceholderFromText(templateSegment, actualSegment, "genre");
      if (raw === void 0) {
        return denied(operation, "path", "The browseGenre path segment does not carry a genre.");
      }
      const decoded = decodeSegment(raw);
      if (!isSafeRecipeGenreValue(decoded)) {
        return denied(operation, "path", "The browseGenre path genre value is not safe.");
      }
      const problem = stringParamProblem(spec, decoded);
      if (problem !== void 0) {
        return denied(operation, "path", `The browseGenre genre ${problem}.`);
      }
      checked = true;
    }
  }
  if (template.query.includes("{genre}")) {
    for (const part of template.query.split("&")) {
      if (part.length === 0)
        continue;
      const equals = part.indexOf("=");
      if (equals < 0)
        continue;
      const rawName = part.slice(0, equals);
      const rawValue = part.slice(equals + 1);
      if (!rawValue.includes("{genre}"))
        continue;
      const name = decodeQueryPart(rawName);
      const values = queryValues(url2, name);
      if (values.length !== 1) {
        return denied(operation, "query", `The browseGenre query parameter "${name}" must appear exactly once.`);
      }
      const extracted = extractPlaceholderFromText(rawValue, values[0] ?? "", "genre");
      if (extracted === void 0 || !isSafeRecipeGenreValue(extracted)) {
        return denied(operation, "query", "The browseGenre query genre value is not safe.");
      }
      const problem = stringParamProblem(spec, extracted);
      if (problem !== void 0) {
        return denied(operation, "query", `The browseGenre genre ${problem}.`);
      }
      checked = true;
    }
  }
  if (!checked) {
    return denied(operation, "path", "The browseGenre template must declare a {genre} placeholder.");
  }
  return ok(void 0);
}
function validateRecipeRequestIntent(recipe, operation, intent, options = {}) {
  const surface = options.surface ?? "web";
  if (recipe.schemaVersion !== 2) {
    if (options.stepIndex !== void 0 && options.stepIndex !== 0) {
      return denied(operation, "path", "A frozen v1 recipe has exactly one request step.");
    }
    if (intent.method !== "GET" || intent.body !== void 0 && intent.body !== "") {
      return denied(operation, "method", "Only GET is allowed for a frozen v1 recipe.");
    }
    return ok({});
  }
  const planned = recipe.operations[operation];
  if (planned === void 0) {
    return denied(operation, "path", "The operation is not declared.");
  }
  const plan = planned;
  const steps = recipeOperationSteps(plan);
  const requestedStep = options.stepIndex ?? 0;
  if (!Number.isSafeInteger(requestedStep) || requestedStep < 0) {
    return denied(operation, "path", "The request step is outside the declared operation plan.");
  }
  const step = steps[requestedStep];
  if (step === void 0) {
    return denied(operation, "path", "The request step is outside the declared operation plan.");
  }
  const request = step.request;
  const languagePlan = step.language;
  if (surface !== "desktop") {
    if (request.method !== "GET" || intent.method !== "GET") {
      return denied(operation, "method", "Only GET is allowed on this transport surface.");
    }
    if (request.contextHeaders !== void 0 && request.contextHeaders.length > 0) {
      return denied(operation, "header", "Context headers are desktop-only.");
    }
    if (request.state !== void 0) {
      return denied(operation, "state", "Isolated state slots are desktop-only.");
    }
  }
  if (intent.method !== request.method) {
    return denied(operation, "method", "The request method is outside the declared operation plan.");
  }
  const template = templateInfo(request.url);
  if (template === void 0) {
    return denied(operation, "path", "The operation request template is not an https URL.");
  }
  const parsed = parseRecipeIntentUrl(intent.url);
  if (!parsed.ok)
    return parsed;
  const url2 = parsed.value;
  if (url2.origin !== template.origin) {
    return denied(operation, "path", "The request origin is outside the declared operation plan.");
  }
  const host = url2.hostname;
  if (!isDeclaredRecipeHost(recipe.domains, host)) {
    return denied(operation, "path", `The request host "${host}" is not declared.`);
  }
  if (!matchesRecipePathTemplate(url2.pathname, template.path)) {
    return denied(operation, "path", "The request path is outside the declared operation plan.");
  }
  const grants = queryGrants(template.query);
  if (languagePlan !== void 0 && (languagePlan.mode === "one" || languagePlan.mode === "repeated")) {
    grants.set(languagePlan.queryParam, { literalValues: [], dynamic: true });
  }
  const queryNames = [...url2.searchParams.keys()];
  for (const name of queryNames) {
    const grant = grants.get(name);
    if (grant === void 0) {
      return denied(operation, "query", `The query parameter "${name}" is not declared.`);
    }
    const values = queryValues(url2, name);
    if (values.length > RECIPE_LIMITS.languageValues) {
      return denied(operation, "query", `The query parameter "${name}" has too many values.`);
    }
    if (!grant.dynamic) {
      if (values.length > grant.literalValues.length) {
        return denied(operation, "query", `The query parameter "${name}" is repeated.`);
      }
      for (const value of values) {
        if (!grant.literalValues.includes(value)) {
          return denied(operation, "query", `The query parameter "${name}" changed its value.`);
        }
      }
    }
  }
  const genreCheck = validateBrowseGenreIntent(operation, template, url2, request.params);
  if (!genreCheck.ok)
    return genreCheck;
  const headers = validateHeaders(operation, request, intent.headers);
  if (!headers.ok)
    return headers;
  if (request.method !== "POST") {
    if (intent.body !== void 0 && intent.body !== "") {
      return denied(operation, "body", "Only POST operations may carry a request body.");
    }
  } else {
    const bodyDeclaration = request.body;
    if (bodyDeclaration === void 0) {
      return denied(operation, "body", "This POST operation does not declare a body.");
    }
    if (typeof intent.body !== "string") {
      return denied(operation, "body", "A POST operation requires its declared body.");
    }
    const body = validateBody(operation, bodyDeclaration, intent.body, request.params);
    if (!body.ok)
      return body;
    const language2 = languageGrant(operation, languagePlan, url2);
    if (!language2.ok)
      return language2;
    return ok({
      body: body.value,
      contentType: RECIPE_BODY_CONTENT_TYPES[bodyDeclaration.kind]
    });
  }
  const language = languageGrant(operation, languagePlan, url2);
  if (!language.ok)
    return language;
  return ok({});
}

// packages/extensions-sdk/dist/recipe/rpc.js
var RECIPE_RPC_KINDS = [
  "hello",
  "load",
  "loaded",
  "run",
  "request",
  "response",
  "result",
  "cancel",
  "error",
  "dispose"
];
var RECIPE_RPC_LIMITS = {
  /** Largest serialized message either side may send (fits a 4 MiB response plus envelope). */
  messageBytes: 5 * 1024 * 1024,
  /** Largest `run` params object. */
  paramsBytes: 16 * 1024,
  /** Most requests one job may make. v1 recipes make one; a v2 feed may page. */
  requestsPerJob: 20,
  /** Most response bytes one job may receive across all its requests. */
  responseBytesPerJob: 16 * 1024 * 1024,
  /** Most request headers one `request` message may carry. */
  requestHeaders: RECIPE_ALLOWED_HEADERS.length,
  /** Longest error text forwarded to the other side. */
  errorMessageLength: 300,
  /** Longest error detail string. */
  errorDetailLength: 200,
  /** Most error detail entries. */
  errorDetails: 16,
  /** Longest job, generation, provider and request id. */
  idLength: 96
};
var JOB_FIELD_NAMES = [
  "jobId",
  "instanceGeneration",
  "providerId",
  "recipeDigest",
  "operation"
];
function isRecord3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function hasOwn3(record2, key) {
  return Object.prototype.hasOwnProperty.call(record2, key);
}
function isId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= RECIPE_RPC_LIMITS.idLength && /^[A-Za-z0-9_-]+$/.test(value);
}
function isOperation(value) {
  return typeof value === "string" && RECIPE_OPERATIONS.includes(value);
}
function isDigest(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 160 && /^[A-Za-z0-9._:-]+$/.test(value);
}
function isProviderId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 64 && /^[a-z0-9][a-z0-9._-]*$/.test(value);
}
function isGeneration(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function isCancelReason(value) {
  return value === "user" || value === "timeout" || value === "stale";
}
function protocolError(message, details) {
  return recipeError(RECIPE_ERROR_CODES.rpcProtocol, message, details);
}
function tooLargeError() {
  return recipeError(RECIPE_ERROR_CODES.rpcMessageTooLarge, `Recipe runtime message exceeds ${RECIPE_RPC_LIMITS.messageBytes} bytes.`, { limit: RECIPE_RPC_LIMITS.messageBytes });
}
function payloadInvalid(message, field) {
  return recipeError(RECIPE_ERROR_CODES.rpcPayloadInvalid, message, field === void 0 ? void 0 : { field });
}
function versionMismatch(value) {
  return recipeError(RECIPE_ERROR_CODES.rpcVersionMismatch, `Unsupported recipe runtime version; expected ${RECIPE_RPC_VERSION}.`, { expected: RECIPE_RPC_VERSION, received: typeof value === "number" ? value : "unknown" });
}
function jsonSize(value, limit) {
  let total = 0;
  let nodes = 0;
  const seen = /* @__PURE__ */ new WeakSet();
  const stack = [value];
  while (stack.length > 0) {
    if (nodes++ > 1e5)
      return void 0;
    const current = stack.pop();
    if (current === null) {
      total += 4;
    } else if (typeof current === "string") {
      total += utf8ByteLength(current) + 2;
    } else if (typeof current === "number") {
      if (!Number.isFinite(current))
        return void 0;
      total += String(current).length;
    } else if (typeof current === "boolean") {
      total += current ? 4 : 5;
    } else if (typeof current === "object") {
      if (seen.has(current))
        return void 0;
      seen.add(current);
      if (Array.isArray(current)) {
        total += 2;
        for (const item of current)
          stack.push(item);
      } else {
        total += 2;
        for (const [key, entry] of Object.entries(current)) {
          total += utf8ByteLength(key) + 3;
          stack.push(entry);
        }
      }
    } else {
      return void 0;
    }
    if (total > limit)
      return total;
  }
  return total;
}
function serializeSize(value) {
  return jsonSize(value, RECIPE_RPC_LIMITS.messageBytes);
}
function withinPayloadLimit(value, limit) {
  const size = jsonSize(value, limit);
  return size !== void 0 && size <= limit;
}
function toRecipeRpcSafeError(error) {
  const source = isRecord3(error) ? error : {};
  const rawCode = source["code"];
  const rawMessage = source["message"];
  const code = typeof rawCode === "string" && rawCode.length > 0 ? rawCode.slice(0, RECIPE_RPC_LIMITS.errorMessageLength) : RECIPE_ERROR_CODES.rpcProtocol;
  const message = typeof rawMessage === "string" && rawMessage.length > 0 ? rawMessage.slice(0, RECIPE_RPC_LIMITS.errorMessageLength) : "The recipe runtime failed.";
  const retryable = source["retryable"] === true;
  const rawDetails = source["details"];
  const details = {};
  if (isRecord3(rawDetails)) {
    for (const [key, value] of Object.entries(rawDetails)) {
      if (Object.keys(details).length >= RECIPE_RPC_LIMITS.errorDetails)
        break;
      if (key.length === 0 || key.length > 64)
        continue;
      if (typeof value === "string") {
        details[key] = value.slice(0, RECIPE_RPC_LIMITS.errorDetailLength);
      } else if (typeof value === "number" && Number.isFinite(value)) {
        details[key] = value;
      } else if (typeof value === "boolean" || value === null) {
        details[key] = value;
      }
    }
  }
  return {
    code,
    message,
    ...retryable ? { retryable: true } : {},
    ...Object.keys(details).length > 0 ? { details } : {}
  };
}
function fromRecipeRpcSafeError(error) {
  return createAppError({
    code: error.code,
    message: error.message,
    ...error.retryable !== void 0 ? { retryable: error.retryable } : {},
    ...error.details !== void 0 ? { details: error.details } : {}
  });
}
function parseSafeError(value) {
  if (!isRecord3(value))
    return err(payloadInvalid("An error payload must be an object.", "error"));
  const code = value["code"];
  const message = value["message"];
  if (typeof code !== "string" || code.length === 0 || code.length > RECIPE_RPC_LIMITS.errorMessageLength) {
    return err(payloadInvalid("An error payload needs a bounded code.", "error.code"));
  }
  if (typeof message !== "string" || message.length === 0 || message.length > RECIPE_RPC_LIMITS.errorMessageLength) {
    return err(payloadInvalid("An error payload needs a bounded message.", "error.message"));
  }
  const retryable = value["retryable"];
  if (retryable !== void 0 && typeof retryable !== "boolean") {
    return err(payloadInvalid("An error payload has an invalid retryable flag.", "error.retryable"));
  }
  const details = value["details"];
  if (details !== void 0) {
    if (!isRecord3(details))
      return err(payloadInvalid("Error details must be an object.", "error.details"));
    const entries = Object.entries(details);
    if (entries.length > RECIPE_RPC_LIMITS.errorDetails) {
      return err(payloadInvalid("Error details are too many.", "error.details"));
    }
    for (const [key, detail] of entries) {
      if (key.length === 0 || key.length > 64) {
        return err(payloadInvalid("An error detail key is invalid.", "error.details"));
      }
      if (typeof detail === "string") {
        if (detail.length > RECIPE_RPC_LIMITS.errorDetailLength) {
          return err(payloadInvalid("An error detail value is too long.", "error.details"));
        }
      } else if (typeof detail === "number") {
        if (!Number.isFinite(detail)) {
          return err(payloadInvalid("An error detail number is invalid.", "error.details"));
        }
      } else if (typeof detail !== "boolean" && detail !== null) {
        return err(payloadInvalid("An error detail has an unsupported type.", "error.details"));
      }
    }
  }
  return ok({
    code,
    message,
    ...typeof retryable === "boolean" ? { retryable } : {},
    ...isRecord3(details) ? {
      details: Object.fromEntries(Object.entries(details).map(([key, detail]) => [
        key,
        typeof detail === "string" ? detail.slice(0, RECIPE_RPC_LIMITS.errorDetailLength) : detail
      ]))
    } : {}
  });
}
function parseHeaders(value) {
  if (value === void 0)
    return ok(void 0);
  if (!isRecord3(value))
    return err(payloadInvalid("Request headers must be an object.", "headers"));
  const entries = Object.entries(value);
  if (entries.length > RECIPE_RPC_LIMITS.requestHeaders) {
    return err(payloadInvalid("Too many request headers.", "headers"));
  }
  const out = {};
  for (const [rawName, rawValue] of entries) {
    const name = rawName.toLowerCase();
    if (!RECIPE_ALLOWED_HEADERS.includes(name)) {
      return err(payloadInvalid(`Header "${name}" is not allowed in a recipe request.`, "headers"));
    }
    if (typeof rawValue !== "string" || rawValue.length > RECIPE_LIMITS.headerLength) {
      return err(payloadInvalid(`Header "${name}" has an invalid value.`, "headers"));
    }
    if (Object.prototype.hasOwnProperty.call(out, name)) {
      return err(payloadInvalid(`Header "${name}" appears more than once.`, "headers"));
    }
    out[name] = rawValue;
  }
  return ok(out);
}
function parseRequestUrl(value) {
  if (typeof value !== "string" || value.length > RECIPE_LIMITS.urlLength) {
    return err(payloadInvalid("A request URL is missing or too long.", "url"));
  }
  const parsed = parseRecipeIntentUrl(value, RECIPE_ERROR_CODES.rpcPayloadInvalid);
  if (!parsed.ok)
    return err(parsed.error);
  return ok(value);
}
function parseTimeout(value) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0 || value > RECIPE_MAX_TIMEOUT_MS) {
    return err(payloadInvalid("A request timeout is invalid.", "timeoutMs"));
  }
  return ok(value);
}
function parseRequestPayload(value) {
  if (!isRecord3(value))
    return err(payloadInvalid("A request payload must be an object.", "payload"));
  const requestId = value["requestId"];
  const method = value["method"];
  if (!isId(requestId))
    return err(payloadInvalid("A request id is invalid.", "requestId"));
  if (typeof method !== "string" || !RECIPE_REQUEST_METHODS.includes(method)) {
    return err(payloadInvalid("A recipe request method is invalid.", "method"));
  }
  const url2 = parseRequestUrl(value["url"]);
  if (!url2.ok)
    return url2;
  const timeoutMs = parseTimeout(value["timeoutMs"]);
  if (!timeoutMs.ok)
    return timeoutMs;
  let stepIndex;
  if (value["stepIndex"] !== void 0) {
    const rawStep = value["stepIndex"];
    if (typeof rawStep !== "number" || !Number.isSafeInteger(rawStep) || rawStep < 0 || rawStep >= RECIPE_LIMITS.steps) {
      return err(payloadInvalid("A request step index is invalid.", "stepIndex"));
    }
    stepIndex = rawStep;
  }
  const headers = parseHeaders(value["headers"]);
  if (!headers.ok)
    return headers;
  const body = value["body"];
  if (body !== void 0) {
    if (method !== "POST") {
      return err(payloadInvalid("Only a POST request may carry a body.", "body"));
    }
    if (typeof body !== "string" || utf8ByteLength(body) > RECIPE_LIMITS.requestBodyBytes) {
      return err(payloadInvalid("A request body is invalid or too large.", "body"));
    }
  }
  return ok({
    requestId,
    url: url2.value,
    method,
    timeoutMs: timeoutMs.value,
    ...stepIndex !== void 0 ? { stepIndex } : {},
    ...headers.value !== void 0 ? { headers: headers.value } : {},
    ...typeof body === "string" ? { body } : {}
  });
}
function parseTransportOutcome(value) {
  if (!isRecord3(value))
    return err(payloadInvalid("A response outcome must be an object.", "outcome"));
  if (value["ok"] === false) {
    const error = parseSafeError(value["error"]);
    if (!error.ok)
      return error;
    return ok({ ok: false, error: error.value });
  }
  if (value["ok"] !== true)
    return err(payloadInvalid("A response outcome needs ok.", "outcome.ok"));
  const status = value["status"];
  if (typeof status !== "number" || !Number.isInteger(status) || status < 100 || status > 599) {
    return err(payloadInvalid("A response status is invalid.", "outcome.status"));
  }
  const bodyText = value["bodyText"];
  if (typeof bodyText !== "string" || utf8ByteLength(bodyText) > RECIPE_LIMITS.responseBytes) {
    return err(payloadInvalid("A response body is invalid or too large.", "outcome.bodyText"));
  }
  return ok({ ok: true, status, bodyText });
}
function parseRunOutcome(value) {
  if (!isRecord3(value))
    return err(payloadInvalid("A result outcome must be an object.", "outcome"));
  if (value["ok"] === false) {
    const error = parseSafeError(value["error"]);
    if (!error.ok)
      return error;
    return ok({ ok: false, error: error.value });
  }
  if (value["ok"] !== true)
    return err(payloadInvalid("A result outcome needs ok.", "outcome.ok"));
  if (!withinPayloadLimit(value["value"], RECIPE_RPC_LIMITS.messageBytes)) {
    return err(tooLargeError());
  }
  return ok({ ok: true, value: value["value"] });
}
function validateChapterItems(value) {
  for (const [index, item] of value.entries()) {
    if (!isRecord3(item)) {
      return err(payloadInvalid("A chapter result item must be an object.", `value.items[${index}]`));
    }
    const language = item["language"];
    if (language !== void 0) {
      if (typeof language !== "string" || normalizeLanguageTag(language) !== language) {
        return err(payloadInvalid("A chapter language must be a canonical code.", `value.items[${index}]`));
      }
    }
    const releaseId = item["releaseId"];
    if (releaseId !== void 0) {
      if (typeof releaseId !== "string" || releaseId.length === 0 || releaseId.length > RECIPE_LIMITS.releaseIdLength) {
        return err(payloadInvalid("A chapter release id is invalid.", `value.items[${index}]`));
      }
    }
  }
  return ok(void 0);
}
function validateResultShape(operation, value) {
  if (isRecipeSearchShapedOperation(operation)) {
    if (!isRecord3(value) || !Array.isArray(value["items"])) {
      return err(payloadInvalid(`A ${operation} result needs an items array.`, "value.items"));
    }
    if (value["items"].length > RECIPE_LIMITS.items) {
      return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `A ${operation} result has too many items.`));
    }
    if (value["hasMore"] !== void 0 && typeof value["hasMore"] !== "boolean") {
      return err(payloadInvalid("hasMore must be a boolean.", "value.hasMore"));
    }
    return ok(void 0);
  }
  if (operation === "detail") {
    if (!isRecord3(value) || typeof value["providerMangaId"] !== "string") {
      return err(payloadInvalid("A detail result is malformed.", "value"));
    }
    return ok(void 0);
  }
  if (operation === "chapters") {
    if (Array.isArray(value)) {
      if (value.length > RECIPE_LIMITS.chaptersItems) {
        return err(recipeError(RECIPE_ERROR_CODES.itemLimit, "A chapters result has too many items."));
      }
      return validateChapterItems(value);
    }
    if (!isRecord3(value)) {
      return err(payloadInvalid("A chapters result must be an array or a paged feed.", "value"));
    }
    const items = value["items"];
    if (!Array.isArray(items)) {
      return err(payloadInvalid("A paged chapter feed needs an items array.", "value.items"));
    }
    if (items.length > RECIPE_LIMITS.chapterRows) {
      return err(recipeError(RECIPE_ERROR_CODES.itemLimit, "A paged chapter feed has too many items."));
    }
    if (typeof value["complete"] !== "boolean") {
      return err(payloadInvalid("A paged chapter feed needs complete.", "value.complete"));
    }
    if (value["next"] !== void 0) {
      const next = value["next"];
      if (typeof next !== "string" || next.length === 0 || next.length > RECIPE_LIMITS.continuationLength || !/^[A-Za-z0-9._~%!*'():-]+$/.test(next)) {
        return err(payloadInvalid("A chapter continuation is invalid.", "value.next"));
      }
    }
    if (value["reason"] !== void 0) {
      if (typeof value["reason"] !== "string" || !RECIPE_CHAPTER_FEED_REASONS.includes(value["reason"])) {
        return err(payloadInvalid("A chapter feed reason is invalid.", "value.reason"));
      }
    }
    if (value["complete"] === true && value["next"] !== void 0) {
      return err(payloadInvalid("A complete chapter feed cannot carry a continuation.", "value.next"));
    }
    return validateChapterItems(items);
  }
  if (!Array.isArray(value)) {
    return err(payloadInvalid(`A ${operation} result must be an array.`, "value"));
  }
  const maxItems = operation === "pages" ? RECIPE_LIMITS.pagesItems : RECIPE_LIMITS.items;
  if (value.length > maxItems) {
    return err(recipeError(RECIPE_ERROR_CODES.itemLimit, `A ${operation} result has too many items.`));
  }
  return ok(void 0);
}
function parseJobFields(message) {
  for (const field of JOB_FIELD_NAMES) {
    if (!hasOwn3(message, field)) {
      return err(protocolError(`A runtime message is missing "${field}".`, { field }));
    }
  }
  const jobId = message["jobId"];
  if (!isId(jobId))
    return err(protocolError("A runtime job id is invalid.", { field: "jobId" }));
  const generation = message["instanceGeneration"];
  if (!isGeneration(generation)) {
    return err(protocolError("A runtime instance generation is invalid.", { field: "instanceGeneration" }));
  }
  const providerId = message["providerId"];
  if (!isProviderId(providerId)) {
    return err(protocolError("A runtime provider id is invalid.", { field: "providerId" }));
  }
  const digest = message["recipeDigest"];
  if (!isDigest(digest)) {
    return err(protocolError("A runtime recipe digest is invalid.", { field: "recipeDigest" }));
  }
  const operation = message["operation"];
  if (!isOperation(operation)) {
    return err(protocolError("A runtime operation is invalid.", { field: "operation" }));
  }
  return ok({
    jobId,
    instanceGeneration: generation,
    providerId,
    recipeDigest: digest,
    operation
  });
}
function parsePayload(kind, payload, operation) {
  if (kind === "loaded") {
    if (!isRecord3(payload))
      return err(payloadInvalid("A loaded payload must be an object.", "payload"));
    const engineVersion = payload["engineVersion"];
    if (typeof engineVersion !== "string" || engineVersion.length === 0 || engineVersion.length > 32) {
      return err(payloadInvalid("A loaded payload needs an engine version.", "engineVersion"));
    }
    return ok({ engineVersion });
  }
  if (kind === "dispose") {
    if (payload !== void 0 && !isRecord3(payload)) {
      return err(payloadInvalid("The dispose payload must be empty.", "payload"));
    }
    return ok({});
  }
  if (!isRecord3(payload))
    return err(payloadInvalid(`The ${kind} payload must be an object.`, "payload"));
  if (kind === "load") {
    const recipe = payload["recipe"];
    if (!isRecord3(recipe))
      return err(payloadInvalid("A load payload needs a recipe object.", "recipe"));
    if (!withinPayloadLimit(recipe, RECIPE_LIMITS.documentBytes + 8 * 1024)) {
      return err(recipeError(RECIPE_ERROR_CODES.documentTooLarge, "The recipe document is too large."));
    }
    const engineVersion = payload["engineVersion"];
    if (typeof engineVersion !== "string" || engineVersion.length === 0 || engineVersion.length > 32) {
      return err(payloadInvalid("A load payload needs an engine version.", "engineVersion"));
    }
    return ok({ recipe, engineVersion });
  }
  if (kind === "run") {
    const params = payload["params"];
    if (!isRecord3(params))
      return err(payloadInvalid("A run payload needs params.", "params"));
    if (!withinPayloadLimit(params, RECIPE_RPC_LIMITS.paramsBytes)) {
      return err(payloadInvalid("Run params are too large.", "params"));
    }
    let contentSelection;
    if (payload["contentSelection"] !== void 0) {
      const parsed = parseContentSelection(payload["contentSelection"]);
      if (parsed === void 0) {
        return err(payloadInvalid("A run content selection is invalid.", "contentSelection"));
      }
      contentSelection = parsed;
    }
    let continuation;
    if (payload["continuation"] !== void 0) {
      const value = payload["continuation"];
      if (typeof value !== "string" || value.length === 0 || value.length > RECIPE_LIMITS.continuationLength || !/^[A-Za-z0-9._~%!*'():-]+$/.test(value)) {
        return err(payloadInvalid("A chapter continuation is invalid.", "continuation"));
      }
      continuation = value;
    }
    return ok({
      params,
      ...contentSelection !== void 0 ? { contentSelection } : {},
      ...continuation !== void 0 ? { continuation } : {}
    });
  }
  if (kind === "request") {
    const request = parseRequestPayload(payload);
    if (!request.ok)
      return request;
    return ok(request.value);
  }
  if (kind === "response") {
    const requestId = payload["requestId"];
    if (!isId(requestId))
      return err(payloadInvalid("A response request id is invalid.", "requestId"));
    const outcome = parseTransportOutcome(payload["outcome"]);
    if (!outcome.ok)
      return outcome;
    return ok({ requestId, outcome: outcome.value });
  }
  if (kind === "result") {
    const outcome = parseRunOutcome(payload["outcome"]);
    if (!outcome.ok)
      return outcome;
    if (outcome.value.ok) {
      const shape = validateResultShape(operation, outcome.value.value);
      if (!shape.ok)
        return shape;
    }
    return ok({ outcome: outcome.value });
  }
  if (kind === "cancel") {
    const reason = payload["reason"];
    if (!isCancelReason(reason))
      return err(payloadInvalid("A cancel reason is invalid.", "reason"));
    return ok({ reason });
  }
  const error = parseSafeError(payload["error"]);
  if (!error.ok)
    return error;
  return ok({ error: error.value });
}
function buildJobMessage(kind, fields, payload) {
  return {
    rpcVersion: RECIPE_RPC_VERSION,
    ...fields,
    kind,
    payload
  };
}
function parseRecipeRpcMessage(input) {
  const size = serializeSize(input);
  if (size === void 0)
    return err(protocolError("A runtime message is not JSON."));
  if (size > RECIPE_RPC_LIMITS.messageBytes)
    return err(tooLargeError());
  if (!isRecord3(input))
    return err(protocolError("A runtime message must be an object."));
  if (input["rpcVersion"] !== RECIPE_RPC_VERSION)
    return err(versionMismatch(input["rpcVersion"]));
  const kind = input["kind"];
  if (typeof kind !== "string" || !RECIPE_RPC_KINDS.includes(kind)) {
    return err(protocolError("A runtime message has an unknown kind.", { kind: String(kind) }));
  }
  if (kind === "hello") {
    const engineVersion = input["engineVersion"];
    const workerBuild = input["workerBuild"];
    if (typeof engineVersion !== "string" || engineVersion.length === 0 || engineVersion.length > 32 || typeof workerBuild !== "string" || workerBuild.length === 0 || workerBuild.length > 64) {
      return err(protocolError("A hello message is malformed."));
    }
    return ok({ rpcVersion: RECIPE_RPC_VERSION, kind: "hello", engineVersion, workerBuild });
  }
  const fields = parseJobFields(input);
  if (!fields.ok)
    return fields;
  const payload = parsePayload(kind, input["payload"], fields.value.operation);
  if (!payload.ok)
    return payload;
  return ok(buildJobMessage(kind, fields.value, payload.value));
}
function createRecipeRpcJobMessage(kind, fields, payload) {
  return buildJobMessage(kind, fields, payload);
}
function recipeRuntimeKey(providerId, recipeDigest) {
  return `${providerId}:${recipeDigest}`;
}

// packages/extensions-sdk/dist/recipe/worker-runtime.js
var RECIPE_WORKER_BUILD = "recipe-worker/1";
var STRUCTURAL_HOST_CODES = /* @__PURE__ */ new Set([
  RECIPE_ERROR_CODES.rpcProtocol,
  RECIPE_ERROR_CODES.rpcPayloadInvalid,
  RECIPE_ERROR_CODES.rpcDigestMismatch,
  RECIPE_ERROR_CODES.rpcRequestDenied,
  RECIPE_ERROR_CODES.rpcRequestLimit,
  RECIPE_ERROR_CODES.rpcMessageTooLarge,
  RECIPE_ERROR_CODES.rpcStale,
  RECIPE_ERROR_CODES.rpcVersionMismatch,
  RECIPE_ERROR_CODES.responseLimit,
  RECIPE_ERROR_CODES.itemLimit,
  RECIPE_ERROR_CODES.grantDenied,
  RECIPE_ERROR_CODES.languageUnsupported,
  RECIPE_ERROR_CODES.continuationInvalid,
  RECIPE_ERROR_CODES.budgetLimit
]);
function cancelledError() {
  return recipeError(RECIPE_ERROR_CODES.rpcCancelled, "The recipe request was cancelled.", {
    retryable: false
  });
}
function requestTimeoutError() {
  return recipeError(RECIPE_ERROR_CODES.rpcTimeout, "The recipe runtime waited too long for a transport reply.", { retryable: true });
}
function createRecipeWorkerRuntime(options) {
  const { port } = options;
  const engineVersion = options.engineVersion ?? String(RECIPE_ENGINE_VERSION);
  const now = options.now ?? Date.now;
  const maxLoaded = options.maxLoaded ?? 4;
  let requestCounter = 0;
  const nextRequestId = () => options.createRequestId?.() ?? `req-${++requestCounter}`;
  const loaded = /* @__PURE__ */ new Map();
  const jobs = /* @__PURE__ */ new Map();
  let disposed = false;
  const send = (message) => {
    if (disposed)
      return;
    port.post(message);
  };
  const sendJob = (kind, fields, payload) => {
    send(createRecipeRpcJobMessage(kind, fields, payload));
  };
  const sendSafeError = (fields, error) => {
    sendJob("error", fields, { error: toRecipeRpcSafeError(error) });
  };
  const clearPending = (job) => {
    for (const pending of job.pending.values())
      clearTimeout(pending.timer);
    job.pending.clear();
  };
  const cancelJob = (job) => {
    job.cancelled = true;
    for (const pending of job.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(cancelledError());
    }
    job.pending.clear();
  };
  const failJob = (fields, error) => {
    const job = jobs.get(fields.jobId);
    if (job !== void 0) {
      clearPending(job);
      jobs.delete(fields.jobId);
    }
    sendSafeError(fields, error);
  };
  const validateTuple = (fields, record2) => {
    if (record2.providerId !== fields.providerId || record2.digest !== fields.recipeDigest || record2.generation !== fields.instanceGeneration) {
      return err(recipeError(RECIPE_ERROR_CODES.rpcProtocol, "The message does not match the loaded installation."));
    }
    return ok(record2);
  };
  const handleLoad = async (message) => {
    const fields = message;
    if (message.payload.engineVersion !== engineVersion) {
      sendSafeError(fields, recipeError(RECIPE_ERROR_CODES.rpcVersionMismatch, "The host and recipe worker run different engine versions.", { expected: engineVersion, received: message.payload.engineVersion }));
      return;
    }
    const parsed = validateRecipeDocument(message.payload.recipe);
    if (!parsed.ok) {
      sendSafeError(fields, parsed.error);
      return;
    }
    const recipe = parsed.value;
    if (recipe.id !== fields.providerId) {
      sendSafeError(fields, recipeError(RECIPE_ERROR_CODES.rpcProtocol, "The recipe id does not match the installation it was loaded for."));
      return;
    }
    const digest = await recipeDocumentDigest(recipe);
    if (digest !== fields.recipeDigest) {
      sendSafeError(fields, recipeError(RECIPE_ERROR_CODES.rpcDigestMismatch, "The recipe document changed after review.", { expected: fields.recipeDigest, actual: digest }));
      return;
    }
    const key = recipeRuntimeKey(fields.providerId, digest);
    while (loaded.size >= maxLoaded && !loaded.has(key)) {
      const oldest = loaded.keys().next();
      if (oldest.done === true)
        break;
      loaded.delete(oldest.value);
    }
    loaded.set(key, {
      recipe,
      digest,
      providerId: fields.providerId,
      generation: fields.instanceGeneration
    });
    sendJob("loaded", fields, { engineVersion });
  };
  const handleRun = async (message) => {
    const fields = message;
    const record2 = loaded.get(recipeRuntimeKey(fields.providerId, fields.recipeDigest));
    if (record2 === void 0) {
      failJob(fields, recipeError(RECIPE_ERROR_CODES.rpcProtocol, "No recipe is loaded for this job."));
      return;
    }
    const tuple = validateTuple(fields, record2);
    if (!tuple.ok) {
      failJob(fields, tuple.error);
      return;
    }
    if (jobs.has(fields.jobId)) {
      failJob(fields, recipeError(RECIPE_ERROR_CODES.rpcProtocol, "That job id is already running."));
      return;
    }
    const job = { fields, pending: /* @__PURE__ */ new Map(), cancelled: false };
    jobs.set(fields.jobId, job);
    const operation = fields.operation;
    const request = (input) => new Promise((resolve, reject) => {
      if (job.cancelled) {
        resolve(err(cancelledError()));
        return;
      }
      const method = (input.method ?? "GET").toUpperCase();
      if (!RECIPE_REQUEST_METHODS.includes(method)) {
        resolve(err(recipeError(RECIPE_ERROR_CODES.rpcRequestDenied, "The recipe request method is not supported.")));
        return;
      }
      if (input.body !== void 0 && (method !== "POST" || typeof input.body !== "string")) {
        resolve(err(recipeError(RECIPE_ERROR_CODES.rpcRequestDenied, "Only a POST request may carry a string body.")));
        return;
      }
      const requestId = nextRequestId();
      const timeoutMs = Math.min(input.timeoutMs ?? RECIPE_DEFAULT_TIMEOUT_MS, RECIPE_MAX_TIMEOUT_MS);
      const timer = setTimeout(() => {
        if (!job.pending.delete(requestId))
          return;
        reject(requestTimeoutError());
      }, timeoutMs + 5e3);
      job.pending.set(requestId, { resolve, reject, timer });
      sendJob("request", fields, {
        requestId,
        url: input.url,
        method,
        ...input.stepIndex !== void 0 ? { stepIndex: input.stepIndex } : {},
        ...input.headers !== void 0 ? { headers: input.headers } : {},
        ...typeof input.body === "string" ? { body: input.body } : {},
        timeoutMs
      });
    });
    const params = message.payload.continuation === void 0 ? message.payload.params : { ...message.payload.params, continuation: message.payload.continuation };
    const deps = {
      request,
      now,
      continuationBinding: {
        providerId: record2.providerId,
        recipeDigest: record2.digest
      },
      ...message.payload.contentSelection !== void 0 ? { contentSelection: message.payload.contentSelection } : {}
    };
    const paged = record2.recipe.schemaVersion === 2 && operation === "chapters";
    const result = await (paged ? runRecipeOperationPage(record2.recipe, operation, params, deps) : runRecipeOperation(record2.recipe, operation, params, deps)).then((value) => value, (error) => {
      const code = error !== null && typeof error === "object" && "code" in error ? error.code : void 0;
      if (typeof code === "string" && code.startsWith("extensions.recipe.")) {
        return err(fromRecipeRpcSafeError(toRecipeRpcSafeError(error)));
      }
      return err(recipeError(RECIPE_ERROR_CODES.rpcProtocol, "The recipe runtime failed to complete the operation."));
    });
    if (job.cancelled || jobs.get(fields.jobId) !== job) {
      jobs.delete(fields.jobId);
      return;
    }
    clearPending(job);
    jobs.delete(fields.jobId);
    if (result.ok) {
      sendJob("result", fields, { outcome: { ok: true, value: result.value } });
    } else {
      sendJob("result", fields, {
        outcome: { ok: false, error: toRecipeRpcSafeError(result.error) }
      });
    }
  };
  const handleResponse = (message) => {
    const job = jobs.get(message.jobId);
    if (job === void 0)
      return;
    if (message.providerId !== job.fields.providerId || message.recipeDigest !== job.fields.recipeDigest || message.instanceGeneration !== job.fields.instanceGeneration || message.operation !== job.fields.operation) {
      return;
    }
    const pending = job.pending.get(message.payload.requestId);
    if (pending === void 0)
      return;
    job.pending.delete(message.payload.requestId);
    clearTimeout(pending.timer);
    const outcome = message.payload.outcome;
    if (outcome.ok) {
      pending.resolve(ok({ status: outcome.status, headers: {}, bodyText: outcome.bodyText }));
      return;
    }
    const error = fromRecipeRpcSafeError(outcome.error);
    if (STRUCTURAL_HOST_CODES.has(error.code)) {
      pending.reject(error);
      return;
    }
    pending.resolve(err(error));
  };
  const handleCancel = (message) => {
    const job = jobs.get(message.jobId);
    if (job === void 0)
      return;
    cancelJob(job);
  };
  const onMessage = (raw) => {
    const parsed = parseRecipeRpcMessage(raw);
    if (!parsed.ok)
      return;
    const message = parsed.value;
    if (message.kind === "hello")
      return;
    if (message.kind === "load") {
      void handleLoad(message);
      return;
    }
    if (message.kind === "run") {
      void handleRun(message);
      return;
    }
    if (message.kind === "response") {
      handleResponse(message);
      return;
    }
    if (message.kind === "cancel") {
      handleCancel(message);
      return;
    }
    if (message.kind === "dispose") {
      dispose();
      return;
    }
  };
  function dispose() {
    if (disposed)
      return;
    disposed = true;
    for (const job of jobs.values()) {
      job.cancelled = true;
      for (const pending of job.pending.values()) {
        clearTimeout(pending.timer);
        pending.resolve(err(cancelledError()));
      }
    }
    jobs.clear();
    loaded.clear();
    unsubscribe();
    port.close?.();
  }
  const unsubscribe = port.subscribe(onMessage);
  send({
    rpcVersion: RECIPE_RPC_VERSION,
    kind: "hello",
    engineVersion,
    workerBuild: RECIPE_WORKER_BUILD
  });
  return { dispose };
}
export {
  CAPABILITY_TO_PROVIDER_METHOD,
  PROVIDER_OPERATION_NAMES,
  RECIPE_ALLOWED_HEADERS,
  RECIPE_BODY_CONTENT_TYPES,
  RECIPE_BODY_KINDS,
  RECIPE_BROWSE_OPERATIONS,
  RECIPE_CHAPTER_FEED_REASONS,
  RECIPE_CONTEXT_HEADERS,
  RECIPE_DEFAULT_TIMEOUT_MS,
  RECIPE_ENGINE_VERSION,
  RECIPE_ERROR_CODES,
  RECIPE_LANGUAGE_MODES,
  RECIPE_LIMITS,
  RECIPE_MAP_FIELDS,
  RECIPE_MAX_TIMEOUT_MS,
  RECIPE_OPERATIONS,
  RECIPE_PARAM_TYPES,
  RECIPE_REQUEST_CONTENT_TYPES,
  RECIPE_REQUEST_METHODS,
  RECIPE_RESPONSE_FORMATS,
  RECIPE_RPC_KINDS,
  RECIPE_RPC_LIMITS,
  RECIPE_RPC_VERSION,
  RECIPE_SCHEMA_VERSION,
  RECIPE_SCHEMA_VERSION_V1,
  RECIPE_SECTIONS,
  RECIPE_SUPPORTED_SCHEMA_VERSIONS,
  RECIPE_TRANSFORMS,
  RECIPE_TRANSFORMS_V1,
  RECIPE_TRANSFORM_STRING_NAMES_V2,
  RECIPE_WORKER_BUILD,
  assertProviderSupports,
  canonicalDocumentText,
  canonicalTextHash,
  createMockProvider,
  createProviderRequestClient,
  createRecipeRpcJobMessage,
  createRecipeWorkerRuntime,
  createRequestGate,
  defineProvider,
  encodeChapterContinuation,
  fromRecipeRpcSafeError,
  getRequiredMethodsForCapabilities,
  isDeclaredRecipeHost,
  isRecipeBrowseOperation,
  isRecipeDocument,
  isRecipeSearchShapedOperation,
  isSafeRecipeGenreValue,
  matchesRecipePathTemplate,
  normalizeProviderError,
  normalizeRecipeDomain,
  parseBoundedJson,
  parseChapterContinuation,
  parseHtml,
  parseHtmlAttr,
  parseHtmlText,
  parseRecipeDocument,
  parseRecipeIntentUrl,
  parseRecipeRpcMessage,
  parseRetryAfterMs,
  providerMethodGuard,
  querySelectorAllNodes,
  recipeDocumentDigest,
  recipeError,
  recipeOperationSteps,
  recipeQueryGrants,
  recipeRuntimeKey,
  recipeWireCode,
  redactUrlForErrorDetails,
  resolveRecipeLanguagePlan,
  resolveUrl,
  runProviderContractTests,
  runRecipeOperation,
  runRecipeOperationPage,
  toRecipeRpcSafeError,
  validateProviderContract,
  validateRecipeDocument,
  validateRecipeRequestIntent,
  validateRemoteManifestUrlForFetch
};
