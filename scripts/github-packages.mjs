#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const NPM_REGISTRY = 'https://registry.npmjs.org';
const GITHUB_PACKAGES_REGISTRY = 'https://npm.pkg.github.com';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? process.cwd(),
    env: options.env ?? process.env,
    encoding: 'utf8',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const details = [result.stderr, result.stdout].filter(Boolean).join('\n').trim();
    throw new Error(`${command} ${args.join(' ')} failed${details ? `:\n${details}` : ''}`);
  }

  return result.stdout.trim();
}

function readManifest(directory) {
  return JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8'));
}

function publicPackages(root = process.cwd()) {
  const packagesDirectory = path.join(root, 'packages');
  const packages = [];

  for (const entry of readdirSync(packagesDirectory, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }

    const directory = path.join(packagesDirectory, entry.name);
    let manifest;
    try {
      manifest = readManifest(directory);
    } catch (error) {
      if (error.code === 'ENOENT') {
        continue;
      }
      throw error;
    }

    if (manifest.private === true) {
      console.error(`Skipping private package ${manifest.name ?? entry.name}.`);
      continue;
    }

    if (!manifest.name || !manifest.version) {
      throw new Error(`${directory}/package.json must have a name and version.`);
    }
    if (!manifest.name.startsWith('@')) {
      throw new Error(`GitHub Packages requires a scoped package name: ${manifest.name}.`);
    }

    packages.push({
      name: manifest.name,
      version: manifest.version,
      directory: path.relative(root, directory),
    });
  }

  return packages.sort((left, right) => left.name.localeCompare(right.name));
}

function requestedPackages(available) {
  const input = process.env.PACKAGES_JSON?.trim();
  if (!input) {
    return available;
  }

  const requested = JSON.parse(input);
  if (!Array.isArray(requested)) {
    throw new Error('packages_json must be a JSON array of {name, version} objects.');
  }

  const seen = new Set();
  return requested.map((entry) => {
    if (!entry || typeof entry.name !== 'string' || typeof entry.version !== 'string') {
      throw new Error('Every packages_json entry must have string name and version fields.');
    }

    const key = `${entry.name}@${entry.version}`;
    if (seen.has(key)) {
      throw new Error(`Duplicate requested package: ${key}.`);
    }
    seen.add(key);

    const current = available.find((candidate) => candidate.name === entry.name);
    if (!current) {
      throw new Error(`${entry.name} is not a public workspace package.`);
    }

    return { ...current, version: entry.version };
  });
}

function resolveRemoteTag(release) {
  const tag = `${release.name}@${release.version}`;
  const reference = `refs/tags/${tag}`;
  let output;
  try {
    output = run('git', [
      'ls-remote',
      '--exit-code',
      '--tags',
      'origin',
      reference,
      `${reference}^{}`,
    ]);
  } catch {
    throw new Error(`Required remote release tag does not exist: ${tag}.`);
  }

  const refs = output
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [object, ref] = line.split('\t');
      return { object, ref };
    });
  const tagRef = refs.find((entry) => entry.ref === reference);
  const peeledRef = refs.find((entry) => entry.ref === `${reference}^{}`);
  const commit = peeledRef?.object ?? tagRef?.object;
  if (!commit) {
    throw new Error(`Could not resolve remote release tag: ${tag}.`);
  }

  run('git', ['fetch', '--force', '--no-tags', 'origin', `${reference}:${reference}`]);
  const localCommit = run('git', ['rev-parse', `${reference}^{commit}`]);
  if (localCommit !== commit) {
    throw new Error(`Fetched tag ${tag} does not match the remote tag commit.`);
  }

  const taggedManifest = JSON.parse(
    run('git', ['show', `${reference}:${release.directory}/package.json`]),
  );
  if (
    taggedManifest.private === true ||
    taggedManifest.name !== release.name ||
    taggedManifest.version !== release.version
  ) {
    throw new Error(`Tag ${tag} does not contain the requested public package manifest.`);
  }

  return { ...release, tag, commit };
}

function registryVersion(name, version, registry) {
  const result = spawnSync(
    'npm',
    ['view', `${name}@${version}`, 'version', '--json', `--registry=${registry}`],
    { encoding: 'utf8', env: process.env },
  );

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    const details = [result.stderr, result.stdout].filter(Boolean).join('\n');
    if (registry === GITHUB_PACKAGES_REGISTRY && /E404|404 Not Found/.test(details)) {
      return null;
    }
    throw new Error(`Could not query ${name}@${version} from ${registry}:\n${details.trim()}`);
  }

  const remoteVersion = JSON.parse(result.stdout);
  if (remoteVersion !== version) {
    throw new Error(
      `Registry returned ${String(remoteVersion)} for requested version ${name}@${version}.`,
    );
  }
  return remoteVersion;
}

function requireGitHubConfig() {
  if (!process.env.NPM_CONFIG_USERCONFIG) {
    throw new Error('NPM_CONFIG_USERCONFIG must point to the isolated GitHub Packages config.');
  }
}

function setOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
  }
}

function packageArguments() {
  const args = process.argv.slice(3);
  const values = {};
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index];
    const value = args[index + 1];
    if (!['--name', '--version', '--directory'].includes(key) || !value) {
      throw new Error(`Invalid arguments: ${args.join(' ')}`);
    }
    values[key.slice(2)] = value;
  }
  if (!values.name || !values.version) {
    throw new Error('--name and --version are required.');
  }
  return values;
}

function plan() {
  const releases = requestedPackages(publicPackages()).map((release) => {
    const resolved = resolveRemoteTag(release);
    registryVersion(resolved.name, resolved.version, NPM_REGISTRY);
    console.error(`Verified npm and remote tag for ${resolved.tag} at ${resolved.commit}.`);
    return resolved;
  });

  const matrix = { include: releases };
  setOutput('count', String(releases.length));
  setOutput('releases', JSON.stringify(matrix));
  console.log(JSON.stringify(matrix, null, 2));
}

function check() {
  requireGitHubConfig();
  const { name, version } = packageArguments();
  const remoteVersion = registryVersion(name, version, GITHUB_PACKAGES_REGISTRY);
  setOutput('status', remoteVersion ? 'mirrored' : 'missing');
  console.log(
    remoteVersion
      ? `Already mirrored: ${name}@${remoteVersion}.`
      : `Missing from GitHub Packages: ${name}@${version}.`,
  );
}

function publish() {
  requireGitHubConfig();
  const { name, version, directory } = packageArguments();
  if (!directory) {
    throw new Error('--directory is required for publish.');
  }

  const manifest = readManifest(directory);
  if (manifest.private === true || manifest.name !== name || manifest.version !== version) {
    throw new Error(`Refusing to publish an unrequested or private package from ${directory}.`);
  }

  if (registryVersion(name, version, GITHUB_PACKAGES_REGISTRY)) {
    console.log(`Already mirrored: ${name}@${version}; skipping publish.`);
    return;
  }

  run(
    'pnpm',
    ['publish', '--no-git-checks', '--access=public', `--registry=${GITHUB_PACKAGES_REGISTRY}`],
    { cwd: directory },
  );
  registryVersion(name, version, GITHUB_PACKAGES_REGISTRY);
  console.log(`Mirrored and verified ${name}@${version} on GitHub Packages.`);
}

function verify() {
  requireGitHubConfig();
  const { name, version } = packageArguments();
  registryVersion(name, version, GITHUB_PACKAGES_REGISTRY);
  console.log(`Verified GitHub Packages record: ${name}@${version}.`);
}

const commands = { plan, check, publish, verify };
const command = process.argv[2];
if (!commands[command]) {
  throw new Error('Usage: node scripts/github-packages.mjs <plan|check|publish|verify>.');
}
commands[command]();
