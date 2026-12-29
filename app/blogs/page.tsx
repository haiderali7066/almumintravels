import { getPublishedBlogsServer } from "@/lib/blogs-server";
import { BlogsView } from "./blogs-view";

export const dynamic = "force-dynamic";

export default async function BlogsPage() {
  const { blogs } = await getPublishedBlogsServer();
  return <BlogsView initialBlogs={blogs} />;
}
