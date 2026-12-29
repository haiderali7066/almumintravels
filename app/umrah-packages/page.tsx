import { getActivePackagesServer } from "@/lib/packages-server";
import { UmrahPackagesView } from "./umrah-packages-view";

export const dynamic = "force-dynamic";

export default async function UmrahPackages() {
  const { packages } = await getActivePackagesServer();
  const fiveStar = packages.filter((p) => p.tier === "5-star");
  const fourStar = packages.filter((p) => p.tier === "4-star");
  const threeStar = packages.filter((p) => p.tier === "3-star");

  return (
    <UmrahPackagesView
      fiveStar={fiveStar}
      fourStar={fourStar}
      threeStar={threeStar}
    />
  );
}
