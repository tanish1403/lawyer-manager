import { ComingSoon } from "@/components/ui/coming-soon";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const slug = (await params).slug;
  const pageName = slug.join("/").replace(/-/g, " ");
  const title = `${
    pageName.charAt(0).toUpperCase() + pageName.slice(1)
  } - Coming Soon`;

  return (
    <ComingSoon
      title={title}
      description={`The ${pageName} feature is currently under development and will be available shortly. Thank you for your patience.`}
    />
  );
}
