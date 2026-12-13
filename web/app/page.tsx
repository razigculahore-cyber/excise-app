import { CalculatorPage } from "./calculator-page";

export default async function Home({ searchParams }: {
  searchParams: Promise<{ estimate?: string | string[]; edit?: string | string[] }>;
}) {
  const { estimate, edit } = await searchParams;
  const estimateId = Array.isArray(estimate) ? estimate[0] : estimate;
  return <CalculatorPage estimateId={estimateId && /^\d+$/.test(estimateId) ? estimateId : undefined} editing={edit === "1"} />;
}
