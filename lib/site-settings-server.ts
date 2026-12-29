import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  DEFAULT_SITE_SETTINGS,
  SITE_SETTINGS_KEY,
  siteSettingsSchema,
  type SiteSettingsDTO,
} from "@/lib/site-settings";
import { SiteSettingModel } from "@/models/SiteSetting";

export async function getSiteSettingsServer(): Promise<{
  settings: SiteSettingsDTO;
  source: "database" | "default";
}> {
  if (!isMongoConfigured()) {
    return { settings: DEFAULT_SITE_SETTINGS, source: "default" };
  }

  try {
    await connectToDatabase();
    const record = await SiteSettingModel.findOne({ key: SITE_SETTINGS_KEY }).lean();
    if (!record?.value) {
      return { settings: DEFAULT_SITE_SETTINGS, source: "database" };
    }

    const parsedJson = JSON.parse(record.value) as Partial<SiteSettingsDTO>;
    const merged = {
      ...DEFAULT_SITE_SETTINGS,
      ...parsedJson,
    };

    const validated = siteSettingsSchema.safeParse(merged);
    if (!validated.success) {
      return { settings: DEFAULT_SITE_SETTINGS, source: "database" };
    }

    return { settings: validated.data, source: "database" };
  } catch {
    return { settings: DEFAULT_SITE_SETTINGS, source: "default" };
  }
}
