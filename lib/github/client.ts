import "server-only";
import { Octokit } from "@octokit/rest";
import { decrypt } from "@/lib/crypto";

export async function buildOctokit(encryptedToken: Uint8Array): Promise<Octokit> {
  const token = await decrypt(encryptedToken);
  return new Octokit({ auth: token });
}
