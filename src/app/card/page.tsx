import type { Metadata } from "next";
import { CardExperience } from "@/components/CardExperience";
import { SITE_URL } from "@/config/links";

export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
};

export default function CardPage() {
  return <CardExperience />;
}
