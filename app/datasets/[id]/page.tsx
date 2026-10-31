import { DatasetDetailView } from "@/components/dataset-detail-view";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dataset Details & Visual Samples | SignMate",
  description: "Explore and download Khmer Sign Language dataset samples, images, and archives.",
};

export default async function DatasetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DatasetDetailView datasetId={id} />;
}
