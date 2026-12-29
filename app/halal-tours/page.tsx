import { getActivePackagesServer } from "@/lib/packages-server";
import { HalalToursView } from "./halal-tours-view";

export const dynamic = "force-dynamic";

export default async function HalalToursPage() {
  const { packages } = await getActivePackagesServer("halal-tours");

  return <HalalToursView packages={packages} />;
}
