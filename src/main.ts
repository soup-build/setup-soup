import * as core from "@actions/core";
import * as tc from "@actions/tool-cache";
import { HttpClient } from "@actions/http-client";
import { BearerCredentialHandler } from "@actions/http-client/lib/auth";
import os from "node:os";
import path from "node:path";

interface Asset {
  name: string;
  url: string;
  browser_download_url: string;
}

export interface Release {
  tag_name: string;
  name: string;
  assets: Asset[];
  tarball_url: string;
  zipball_url: string;
}

async function getRelease(version: string, token: string): Promise<Release> {
  const releasesUrl = "https://api.github.com/repos/soup-build/soup/releases";
  const url =
    version === "latest"
      ? `${releasesUrl}/latest`
      : `${releasesUrl}/tags/${encodeURIComponent(version)}`;

  // Anonymous requests share a small per IP rate limit, so authenticate when possible
  const handlers = token ? [new BearerCredentialHandler(token)] : [];
  const httpClient = new HttpClient("setup-soup", handlers, {
    allowRetries: true,
    maxRetries: 3,
  });

  const response = await httpClient.get(url, {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  });
  const statusCode = response.message.statusCode;
  const responseBody = await response.readBody();

  if (statusCode !== 200) {
    let message = `${url} failed: ${statusCode} ${responseBody}`;
    if (response.message.headers["x-ratelimit-remaining"] === "0") {
      message += token
        ? " (GitHub API rate limit exceeded)"
        : " (GitHub API rate limit exceeded for anonymous requests, set the 'token' input to authenticate)";
    }
    throw new Error(message);
  }

  return JSON.parse(responseBody) as Release;
}

export async function run(): Promise<void> {
  try {
    // Load the requested version and attempt to retrieve it from the releases
    const version = core.getInput("version") || "latest";
    const token = core.getInput("token");
    core.info(`Setup Soup Version: ${version}`);
    const activeRelease = await getRelease(version, token);

    core.info(`Using Release: ${activeRelease.name}`);

    let system = "";
    let archiveExtension = "";
    switch (os.platform()) {
      case "win32":
        system = "windows";
        archiveExtension = "zip";
        break;
      case "linux":
        system = "linux";
        archiveExtension = "tar.gz";
        break;
      default:
        throw new Error(`Unknown host operating system: ${os.platform()}`);
    }

    const architecture = os.arch();
    const archiveFileName = `soup-build-${system}-${architecture}.${archiveExtension}`;
    core.info(`Using Archive: ${archiveFileName}`);

    const soupAsset = activeRelease.assets.find((asset) => {
      return asset.name == archiveFileName;
    });
    if (soupAsset === undefined) {
      throw new Error(`Invalid Release: Could not find Soup Build asset`);
    }

    const assetUrl = soupAsset.browser_download_url;
    core.info(`Downloading Tool: ${assetUrl}`);
    const soupArchivePath = await tc.downloadTool(assetUrl);

    core.info(`Extracting Archive: ${soupArchivePath}`);
    let soupPath = "";
    switch (archiveExtension) {
      case "zip": {
        soupPath = await tc.extractZip(soupArchivePath, "soup");
        break;
      }
      case "tar.gz": {
        const targetPath = await tc.extractTar(soupArchivePath, "soup");
        soupPath = path.join(targetPath, "bin");
        break;
      }
      default: {
        throw new Error(`Unknown archive extension: ${archiveExtension}`);
      }
    }

    core.info(`soupPath: ${soupPath}`);
    core.addPath(soupPath);
    core.setOutput("soupPath", soupPath);
  } catch (error) {
    core.setFailed(error instanceof Error ? error : String(error));
  }
}
