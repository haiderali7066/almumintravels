import { getActivePackagesServer } from "@/lib/packages-server";
import { HajjPackagesView } from "./hajj-packages-view";

export const dynamic = "force-dynamic";

export default async function HajjPackages() {
  const { packages } = await getActivePackagesServer("hajj");

  return <HajjPackagesView packages={packages} />;
}
