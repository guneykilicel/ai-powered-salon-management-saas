import { Vercel } from "@vercel/sdk";

export type DomainVerificationChallenge = {
  type: string;
  domain: string;
  value: string;
  reason: string;
};

export type DnsRecord = {
  type: "A" | "CNAME";
  value: string;
};

export type DomainStatus = {
  // Sahiplik doğrulaması — Vercel'de daha önce başka bir hesapla kullanılmamış
  // domainlerde bu anında true döner, ownershipChallenges boş kalır.
  ownershipVerified: boolean;
  ownershipChallenges: DomainVerificationChallenge[];
  // DNS gerçekten Vercel'e yönlendirilene kadar misconfigured=true kalır —
  // salon admin için asıl önemli olan sinyal bu (site canlı mı).
  misconfigured: boolean;
  dnsRecords: DnsRecord[];
};

function getClient() {
  return new Vercel({ bearerToken: process.env.VERCEL_TOKEN! });
}

// Vercel SDK hataları "API error occurred: Status 409 ... Body: {json}" gibi
// ham metinler fırlatıyor — salon admin'e o metni göstermek yerine gömülü
// JSON'daki insan-okunur mesajı çıkarıyoruz.
function friendlyVercelError(err: unknown): Error {
  const raw = err instanceof Error ? err.message : String(err);
  const jsonStart = raw.indexOf("{");
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart));
      const message = parsed?.error?.message;
      if (typeof message === "string") return new Error(message);
    } catch {
      // JSON parse edilemedi, ham mesaja düş.
    }
  }
  return new Error(raw);
}

const projectIdOrName = () => process.env.VERCEL_PROJECT_ID!;
const teamId = () => process.env.VERCEL_TEAM_ID;

async function getDomainConfig(domain: string) {
  const vercel = getClient();
  return vercel.domains.getDomainConfig({ domain, teamId: teamId() });
}

function extractDnsRecords(config: Awaited<ReturnType<typeof getDomainConfig>> | null): DnsRecord[] {
  if (!config) return [];
  const records: DnsRecord[] = [];
  const bestCname = config.recommendedCNAME?.find((c) => c.rank === 1) ?? config.recommendedCNAME?.[0];
  if (bestCname) records.push({ type: "CNAME", value: bestCname.value });
  const bestIPv4 = config.recommendedIPv4?.find((c) => c.rank === 1) ?? config.recommendedIPv4?.[0];
  if (bestIPv4) {
    for (const ip of bestIPv4.value) records.push({ type: "A", value: ip });
  }
  return records;
}

// Domain'i Vercel projesine ekler. Sahiplik daha önce hiç kullanılmamışsa
// anında "verified" döner — bu, DNS'in gerçekten yönlendirildiği anlamına
// GELMEZ, o yüzden ayrıca misconfigured/dnsRecords de dönüyoruz.
export async function addDomainToProject(domain: string): Promise<DomainStatus> {
  const vercel = getClient();
  const res = await vercel.projects
    .addProjectDomain({
      idOrName: projectIdOrName(),
      teamId: teamId(),
      requestBody: { name: domain },
    })
    .catch((err) => {
      throw friendlyVercelError(err);
    });

  const config = await getDomainConfig(domain).catch(() => null);

  return {
    ownershipVerified: res.verified,
    ownershipChallenges: (res.verification ?? []) as DomainVerificationChallenge[],
    misconfigured: config?.misconfigured ?? true,
    dnsRecords: extractDnsRecords(config),
  };
}

// DNS kayıtları eklendikten sonra salon admin "Doğrulamayı Kontrol Et" dediğinde
// çağrılır — Vercel'e domain'i yeniden doğrulamasını söyler.
export async function verifyDomain(domain: string): Promise<DomainStatus> {
  const vercel = getClient();
  const res = await vercel.projects
    .verifyProjectDomain({
      idOrName: projectIdOrName(),
      domain,
      teamId: teamId(),
    })
    .catch((err) => {
      throw friendlyVercelError(err);
    });

  // verifyProjectDomain sadece verified boolean'ı döner — hâlâ doğrulanmadıysa
  // güncel sahiplik challenge'larını görmek için domain'i ayrıca sorgulamak gerekiyor.
  let ownershipChallenges: DomainVerificationChallenge[] = [];
  if (!res.verified) {
    const domainRes = await vercel.projects.getProjectDomain({
      idOrName: projectIdOrName(),
      domain,
      teamId: teamId(),
    });
    ownershipChallenges = (domainRes.verification ?? []) as DomainVerificationChallenge[];
  }

  const config = await getDomainConfig(domain).catch(() => null);

  return {
    ownershipVerified: res.verified,
    ownershipChallenges,
    misconfigured: config?.misconfigured ?? !res.verified,
    dnsRecords: extractDnsRecords(config),
  };
}

export async function removeDomainFromProject(domain: string): Promise<void> {
  const vercel = getClient();
  await vercel.projects.removeProjectDomain({
    idOrName: projectIdOrName(),
    domain,
    teamId: teamId(),
  });
}
