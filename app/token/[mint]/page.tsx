import { notFound } from "next/navigation";
import { TokenReport } from "@/components/token-report";
import { isValidSolanaMint, shortAddr } from "@/lib/utils";

type Props = { params: { mint: string } };

export async function generateMetadata({ params }: Props) {
  if (!isValidSolanaMint(params.mint)) return {};
  const url = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return {
    title: `rugx · ${shortAddr(params.mint)}`,
    openGraph: {
      images: [`${url}/api/og/${params.mint}`],
    },
  };
}

export default function TokenPage({ params }: Props) {
  if (!isValidSolanaMint(params.mint)) notFound();
  return (
    <section className="max-w-5xl mx-auto px-6 py-10">
      <TokenReport mint={params.mint} />
    </section>
  );
}
