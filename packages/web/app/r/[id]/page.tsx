import { notFound } from "next/navigation";
import { reportStore } from "@/lib/store";
import { ReportView } from "@/components/ReportView";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const report = await reportStore.get(id);
  if (!report) {
    return {
      title: "Report not found · Sigil",
    };
  }
  const total =
    report.summary.critical +
    report.summary.high +
    report.summary.medium +
    report.summary.low +
    report.summary.info;
  return {
    title: `${report.meta.project} · ${total} finding${total === 1 ? "" : "s"} · Sigil`,
    description: `Audit of ${report.meta.project}: ${report.summary.critical} critical, ${report.summary.high} high, ${report.summary.medium} medium.`,
  };
}

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  const report = await reportStore.get(id);
  if (!report) notFound();
  return <ReportView report={report} />;
}
