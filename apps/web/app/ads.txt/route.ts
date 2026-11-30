// /ads.txt tells ad buyers which AdSense account may sell ads on this site.
export const dynamic = "force-static";

export function GET() {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim();
  const body = client
    ? `google.com, ${client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`
    : "";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
