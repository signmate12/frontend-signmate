import type { Metadata } from "next";
import { DatasetCatalog } from "@/components/dataset-catalog";

export const metadata: Metadata = {
  title: "Public Datasets | SignMate",
  description: "Explore public Khmer Sign Language datasets and request researcher access.",
};

export default function DatasetsPage() {
  return <DatasetCatalog />;
}
